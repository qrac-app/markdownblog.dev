import { HttpError } from "./error";

export function isValidConvexId(id: string): boolean {
  return typeof id === "string" && /^[a-z0-9]+$/i.test(id) && id.length >= 10;
}

export function assertValidConvexId(id: string, fieldName: string): string {
  if (!isValidConvexId(id)) {
    throw new HttpError(`Invalid ${fieldName} format`, 400);
  }
  return id;
}
