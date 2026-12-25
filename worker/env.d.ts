declare namespace Cloudflare {
  interface Env {
    LIMIT_GENERAL: RateLimit;
    LIMIT_WRITE: RateLimit;
    LIMIT_AI: RateLimit;
    LIMIT_PAYMENTS_CREATE: RateLimit;
    LIMIT_PAYMENTS: RateLimit;
  }
}
