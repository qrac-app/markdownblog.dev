// TODO: make sure we don't expose anything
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
