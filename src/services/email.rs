use async_trait::async_trait;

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

/// Default email sender that logs delivery metadata without ever logging
/// raw reset tokens, links, or sensitive credentials.
pub struct LogEmailSender;

#[async_trait]
impl EmailSender for LogEmailSender {
    async fn send_password_reset(&self, email: PasswordResetEmail) -> Result<(), String> {
        tracing::info!(
            recipient_domain = email.to.split('@').nth(1).unwrap_or("unknown"),
            expires_in_minutes = email.expires_in_minutes,
            "Password reset email queued for delivery (configure SMTP to enable live delivery)"
        );
        Ok(())
    }
}
