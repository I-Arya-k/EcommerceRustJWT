use async_trait::async_trait;
use lettre::{
    message::Mailbox,
    transport::smtp::{
        authentication::Credentials,
        client::{Tls, TlsParameters},
    },
    AsyncSmtpTransport, AsyncTransport, Message, Tokio1Executor,
};

use crate::config::AppConfig;

#[derive(Debug, Clone)]
pub struct PasswordResetEmail {
    pub to: String,
    pub subject: String,
    pub body: String,
    pub reset_link: String,
    pub expires_in_minutes: i64,
}

#[async_trait]
pub trait EmailSender: Send + Sync {
    async fn send_password_reset(&self, email: PasswordResetEmail) -> Result<(), String>;
}

/// Builds a standardized password reset email containing a clear message,
/// the secure reset link, expiration details, and an ignore notice.
pub fn build_password_reset_email(
    to: &str,
    reset_link: &str,
    expires_in_minutes: i64,
) -> PasswordResetEmail {
    let subject = "Password Reset Request".to_string();
    let body = format!(
        "Hello,\n\n\
         We received a request to reset your password.\n\n\
         Click the link below to reset your password:\n\
         {reset_link}\n\n\
         This link will expire in {expires_in_minutes} minutes and can only be used once.\n\n\
         If you did not request a password reset, you can safely ignore this email. \
         Your password will remain unchanged.\n"
    );

    PasswordResetEmail {
        to: to.to_string(),
        subject,
        body,
        reset_link: reset_link.to_string(),
        expires_in_minutes,
    }
}

/// Gmail SMTP email sender using implicit TLS (SSL) on port 465.
/// Never logs SMTP credentials, raw reset tokens, or reset links.
pub struct SmtpEmailSender {
    mailer: AsyncSmtpTransport<Tokio1Executor>,
    from: Mailbox,
}

impl SmtpEmailSender {
    pub fn from_config(config: &AppConfig) -> Result<Self, String> {
        let from_addr = config
            .smtp_from_email
            .parse()
            .map_err(|e| format!("Invalid SMTP_FROM_EMAIL: {e}"))?;
        let from = Mailbox::new(
            if config.smtp_from_name.is_empty() {
                None
            } else {
                Some(config.smtp_from_name.clone())
            },
            from_addr,
        );

        let credentials = Credentials::new(
            config.smtp_username.clone(),
            config.smtp_password.clone(),
        );

        let tls_parameters = TlsParameters::new(config.smtp_host.clone())
            .map_err(|e| format!("Failed to initialize SMTP TLS parameters: {e}"))?;

        let builder = match config.smtp_security.as_str() {
            "SSL" | "TLS" | "SMTPS" => {
                AsyncSmtpTransport::<Tokio1Executor>::builder_dangerous(&config.smtp_host)
                    .port(config.smtp_port)
                    .tls(Tls::Wrapper(tls_parameters))
            }
            "STARTTLS" => {
                AsyncSmtpTransport::<Tokio1Executor>::builder_dangerous(&config.smtp_host)
                    .port(config.smtp_port)
                    .tls(Tls::Required(tls_parameters))
            }
            other => {
                return Err(format!(
                    "Unsupported SMTP_SECURITY '{other}'. Use SSL (port 465) or STARTTLS (port 587)."
                ));
            }
        };

        let mailer = builder.credentials(credentials).build();

        Ok(Self { mailer, from })
    }
}

#[async_trait]
impl EmailSender for SmtpEmailSender {
    async fn send_password_reset(&self, email: PasswordResetEmail) -> Result<(), String> {
        let to_addr = email
            .to
            .parse()
            .map_err(|e| format!("Invalid recipient email address: {e}"))?;
        let to = Mailbox::new(None, to_addr);

        let message = Message::builder()
            .from(self.from.clone())
            .to(to)
            .subject(email.subject)
            .body(email.body)
            .map_err(|e| format!("Failed to build password reset email: {e}"))?;

        let recipient_domain = email.to.split('@').nth(1).unwrap_or("unknown").to_string();

        self.mailer
            .send(message)
            .await
            .map_err(|e| {
                tracing::error!(
                    recipient_domain = %recipient_domain,
                    "SMTP delivery failed for password reset email"
                );
                format!("SMTP delivery failed: {e}")
            })?;

        tracing::info!(
            recipient_domain = %recipient_domain,
            expires_in_minutes = email.expires_in_minutes,
            "Password reset email accepted by SMTP server"
        );

        Ok(())
    }
}
