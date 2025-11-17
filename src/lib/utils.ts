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

export function getInitials(input: { name?: string; email?: string }): string {
  const fromName = (): string => {
    const name = (input.name ?? "").trim()
    if (!name) return ""
    const parts = name.split(/\s+/).filter(Boolean)
    if (!parts.length) return ""
    const first = parts[0]
    const last = parts.length > 1 ? parts[parts.length - 1] : ""
    const fi = first.match(/[A-Za-z]/)?.[0] ?? ""
    const li = last ? last.match(/[A-Za-z]/)?.[0] ?? "" : ""
    const initials = `${fi}${li}`.slice(0, 2)
    return initials.toUpperCase()
  }

  const fromEmail = (): string => {
    const local = (input.email ?? "").split("@")[0]
    if (!local) return ""
    const segments = local.split(/[._-]+/).filter(Boolean)
    if (!segments.length) return ""
    const first = segments[0]
    let second = ""
    if (segments.length > 1) {
      const lastSeg = segments[segments.length - 1]
      second = lastSeg[0] ?? ""
      if (segments.length === 2 && first.length === 1 && lastSeg.length > 1 && lastSeg[0] === first[0]) {
        second = lastSeg[1] ?? lastSeg[0]
      }
    } else {
      second = first[1] ?? ""
    }
    const initials = `${first[0] ?? ""}${second}`.slice(0, 2)
    return initials.toUpperCase()
  }

  const byName = fromName()
  if (byName) return byName
  const byEmail = fromEmail()
  if (byEmail) return byEmail
  return ""
}
