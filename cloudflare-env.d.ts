declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    MAIL_MODE?: "disabled" | "microsoft365";
    MAIL_TENANT_ID?: string;
    MAIL_CLIENT_ID?: string;
    MAIL_CLIENT_SECRET?: string;
    MAIL_SENDER?: string;
    APP_BASE_URL?: string;
    CONTACT_POINT_MODE?: "demo" | "department";
  }
}
