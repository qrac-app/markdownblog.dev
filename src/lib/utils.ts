import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export async function convertImageToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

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
