import { emailAddress } from "../notifications.ts";
import type { MailMessage, MailMode } from "../notifications.ts";

export type MailEnvironment = {
  MAIL_MODE?: string;
  MAIL_TENANT_ID?: string;
  MAIL_CLIENT_ID?: string;
  MAIL_CLIENT_SECRET?: string;
  MAIL_SENDER?: string;
  APP_BASE_URL?: string;
};
export function mailConfiguration(
  env: MailEnvironment,
  demo: boolean,
  requestOrigin: string,
) {
  if (demo)
    return {
      mode: "preview" as MailMode,
      reason:
        "Demonstration only. Email previews use fictional recipients and no messages leave the application.",
      sender: null,
      origin: requestOrigin,
    };
  const disabled = (reason: string) => ({
    mode: "disabled" as MailMode,
    reason,
    sender: null,
    origin: requestOrigin,
  });
  if (env.MAIL_MODE !== "microsoft365")
    return disabled(
      "Email delivery is disabled. Ask ICT to configure the approved Microsoft 365 sender.",
    );
  const guid =
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (
    !guid.test(env.MAIL_TENANT_ID || "") ||
    !guid.test(env.MAIL_CLIENT_ID || "") ||
    !env.MAIL_CLIENT_SECRET ||
    !emailAddress(env.MAIL_SENDER || "")
  )
    return disabled(
      "Microsoft 365 configuration is incomplete. Ask ICT to check the tenant, application credentials and approved sender.",
    );
  try {
    const url = new URL(env.APP_BASE_URL || "");
    if (
      url.protocol !== "https:" ||
      url.username ||
      url.password ||
      url.pathname !== "/" ||
      url.search ||
      url.hash
    )
      throw new Error();
    return {
      mode: "microsoft365" as MailMode,
      reason:
        "Messages are submitted individually through the configured Microsoft 365 mailbox.",
      sender: env.MAIL_SENDER!,
      origin: url.origin,
    };
  } catch {
    return disabled(
      "APP_BASE_URL must be the approved HTTPS application origin, without a path or query.",
    );
  }
}
export type DispatchResult = {
  status: "accepted" | "failed" | "uncertain";
  detail: string;
};
/** The transport is injectable for tests. Provider response bodies and credentials are never logged. */
export async function dispatchMail(
  env: MailEnvironment,
  message: MailMessage,
  transport: typeof fetch = fetch,
): Promise<DispatchResult> {
  if (mailConfiguration(env, false, "").mode !== "microsoft365")
    return { status: "failed", detail: "Email delivery is not configured." };
  let token: string;
  try {
    const response = await transport(
      `https://login.microsoftonline.com/${env.MAIL_TENANT_ID}/oauth2/v2.0/token`,
      {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(10000),
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: env.MAIL_CLIENT_ID!,
          client_secret: env.MAIL_CLIENT_SECRET!,
          scope: "https://graph.microsoft.com/.default",
          grant_type: "client_credentials",
        }),
      },
    );
    if (!response.ok)
      return {
        status: "failed",
        detail: `Microsoft 365 authentication failed (HTTP ${response.status}). Ask ICT to check the sender configuration.`,
      };
    const body = (await response.json()) as { access_token?: unknown };
    if (typeof body.access_token !== "string" || !body.access_token)
      throw new Error();
    token = body.access_token;
  } catch {
    return {
      status: "failed",
      detail:
        "Microsoft 365 authentication could not be completed. No message was submitted.",
    };
  }
  try {
    const response = await transport(
      `https://graph.microsoft.com/v1.0/users/${encodeURIComponent(env.MAIL_SENDER!)}/sendMail`,
      {
        method: "POST",
        redirect: "error",
        signal: AbortSignal.timeout(15000),
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: {
            subject: message.subject,
            body: { contentType: "Text", content: message.body },
            toRecipients: [{ emailAddress: { address: message.recipient } }],
          },
          saveToSentItems: true,
        }),
      },
    );
    if (response.status === 202)
      return {
        status: "accepted",
        detail:
          "Accepted by Microsoft 365. Delivery to the recipient has not been verified.",
      };
    if (response.status >= 400 && response.status < 500)
      return {
        status: "failed",
        detail: `Microsoft 365 rejected the request (HTTP ${response.status}). Ask ICT to review permissions, recipient details or service limits before a new notice.`,
      };
    return {
      status: "uncertain",
      detail: `Microsoft 365 returned HTTP ${response.status}. Check the sender mailbox or message trace before sending again.`,
    };
  } catch {
    return {
      status: "uncertain",
      detail:
        "The connection ended without a delivery-service response. Check the sender mailbox or message trace before sending again.",
    };
  }
}
