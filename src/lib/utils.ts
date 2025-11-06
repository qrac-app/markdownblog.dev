import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
export { getErrorMessage } from "convex/lib/error";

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

export function formatCountNoun(
  count: number,
  forms: Partial<Record<Intl.LDMLPluralRule, string>>,
  locale?: string,
): string {
  const pr = new Intl.PluralRules(locale)
  const rule = pr.select(count)
  const noun = forms[rule] ?? forms.other ?? forms.one ?? ""
  const num = new Intl.NumberFormat(locale).format(count)
  return `${num} ${noun}`
}
