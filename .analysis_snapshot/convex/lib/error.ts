export function getErrorMessage(err: unknown): string {
  if (!err) return "Unknown error";
  if (typeof err === "string") return err;
  if (err instanceof Error) return err.message || "Unknown error";
  try {
    if (typeof err === "object" && err !== null) {
      const allowedKeys = ["code", "type", "statusCode"] as const;
      const safe: Record<string, unknown> = {};
      for (const key of allowedKeys) {
        if (Object.prototype.hasOwnProperty.call(err, key)) {
          const value = Reflect.get(err, key);
          if (value !== undefined) {
            safe[key] = value;
          }
        }
      }
      return JSON.stringify(safe);
    }
    return "An unexpected error occurred";
  } catch {
    return "Unknown error";
  }
}

export class HttpError extends Error {
  constructor(message: string, public status: number) {
    super(message)
  }
}

export function getHttpStatus(err: unknown): number {
  if (err instanceof HttpError) return err.status
  if (typeof err === "object" && err !== null) {
    const statusValue = Reflect.get(err, "status")
    if (typeof statusValue === "number") return statusValue
    const statusCodeValue = Reflect.get(err, "statusCode")
    if (typeof statusCodeValue === "number") return statusCodeValue
    const errType = Reflect.get(err, "type")
    if (errType === "AuthenticationError") return 401
    if (errType === "AuthorizationError") return 403
  }
  // Default to internal server error for unknown errors.
  // For reliable status mapping, callers should throw HttpError.
  return 500
}
