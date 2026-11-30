declare namespace Cloudflare {
  interface Env {
    DB?: D1Database;
    BUCKET?: R2Bucket;
    CONTACT_POINT_MODE?: "demo" | "department";
  }
}
