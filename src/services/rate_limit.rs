use std::{
    collections::HashMap,
    sync::Mutex,
    time::{Duration, Instant},
};

/// In-memory sliding-window rate limiter keyed by an identifier (e.g. normalized email).
pub struct RateLimiter {
    max_requests: usize,
    window: Duration,
    entries: Mutex<HashMap<String, Vec<Instant>>>,
}

impl RateLimiter {
    pub fn new(max_requests: usize, window_secs: u64) -> Self {
        Self {
            max_requests,
            window: Duration::from_secs(window_secs),
            entries: Mutex::new(HashMap::new()),
        }
    }

    /// Returns `true` if the request is allowed, or `false` if the rate limit is exceeded.
    pub fn check(&self, key: &str) -> bool {
        let now = Instant::now();
        let cutoff = now.checked_sub(self.window).unwrap_or(now);

        let mut map = self.entries.lock().unwrap_or_else(|e| e.into_inner());
        let timestamps = map.entry(key.to_string()).or_default();
        timestamps.retain(|&ts| ts > cutoff);

        if timestamps.len() >= self.max_requests {
            return false;
        }

        timestamps.push(now);
        true
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn allows_up_to_limit_then_blocks() {
        let limiter = RateLimiter::new(2, 60);
        assert!(limiter.check("user@example.com"));
        assert!(limiter.check("user@example.com"));
        assert!(!limiter.check("user@example.com"));
        // Different key has its own bucket
        assert!(limiter.check("other@example.com"));
    }

    #[test]
    fn resets_after_window_expires() {
        let limiter = RateLimiter::new(1, 0);
        assert!(limiter.check("user@example.com"));
        std::thread::sleep(Duration::from_millis(5));
        assert!(limiter.check("user@example.com"));
    }
}
