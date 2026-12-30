use std::sync::Arc;

use axum::extract::FromRef;
use sqlx::MySqlPool;

use crate::{
    config::AppConfig,
    services::{
        email::{EmailSender, LogEmailSender},
        rate_limit::RateLimiter,
    },
};

#[derive(Clone)]
pub struct AppState {
    pub pool: MySqlPool,
    pub config: Arc<AppConfig>,
    pub email_sender: Arc<dyn EmailSender>,
    pub reset_rate_limiter: Arc<RateLimiter>,
}

impl AppState {
    pub fn new(pool: MySqlPool, config: AppConfig) -> Self {
        let reset_rate_limiter = Arc::new(RateLimiter::new(
            config.password_reset_rate_limit_max,
            config.password_reset_rate_limit_window_secs,
        ));
        Self {
            pool,
            config: Arc::new(config),
            email_sender: Arc::new(LogEmailSender),
            reset_rate_limiter,
        }
    }
}

impl FromRef<AppState> for MySqlPool {
    fn from_ref(state: &AppState) -> Self {
        state.pool.clone()
    }
}

impl FromRef<AppState> for Arc<AppConfig> {
    fn from_ref(state: &AppState) -> Self {
        state.config.clone()
    }
}
