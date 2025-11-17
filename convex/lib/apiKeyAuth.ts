import { internal } from "../_generated/api";
import { authComponent, createAuth } from "../auth";
import { HttpError } from "./error";

export async function verifyApiKeyForRequest(
  ctx: any,
  req: Request,
  requiredPermissions: { posts: ("read" | "write")[] },
  options?: { auditPath?: string; auditOperation?: "read" | "write" }
) {
  const apiKey = req.headers.get("x-api-key");
  if (!apiKey) {
    if (options?.auditPath) {
      await ctx.runMutation(internal.authAudit.recordEvent, {
        userId: undefined,
        eventType: "api_key_request",
        path: options.auditPath,
        status: "failure",
        details: "missing_api_key_header",
      });
    }
    throw new HttpError("Missing x-api-key header", 401);
  }

  const { auth } = await authComponent.getAuth(createAuth, ctx);
  const verify = await auth.api.verifyApiKey({
    body: { key: apiKey, permissions: requiredPermissions },
  });

  if (!verify.valid || !verify.key) {
    if (options?.auditPath) {
      await ctx.runMutation(internal.authAudit.recordEvent, {
        userId: undefined,
        eventType: "api_key_request",
        path: options.auditPath,
        status: "failure",
        details: "invalid_or_unauthorized_key",
      });
    }
    throw new HttpError(verify.error?.message ?? "Invalid API key", 401);
  }

  if (options?.auditPath) {
    await ctx.runMutation(internal.authAudit.recordEvent, {
      userId: verify.key.userId,
      eventType: "api_key_request",
      path: options.auditPath,
      status: "success",
      details: options.auditOperation ?? "authorized",
    });
  }

  return verify.key;
}
