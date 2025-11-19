import { HttpError } from "./error";

export function isValidConvexId(id: string): boolean {
  if (typeof id !== "string" || id.length < 10) return false;
  const parts = id.split(":");
  if (parts.length !== 2) return false;
  const [table, record] = parts;
  return (
    /^[a-z][a-z0-9_]*$/i.test(table) &&
    /^[a-z0-9]+$/i.test(record) &&
    record.length >= 16
  );
}

export function assertValidConvexId(id: string, fieldName: string): string {
  if (!isValidConvexId(id)) {
    throw new HttpError(`Invalid ${fieldName} format`, 400);
  }
  return id;
}
