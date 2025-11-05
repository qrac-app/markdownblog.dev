export function normalizeHttpUrl(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
}

export function normalizeDomain(input: string): string | null {
  const raw = input.trim();
  if (!raw) return null;
  try {
    const withScheme = raw.match(/^[a-zA-Z]+:\/\//) ? raw : `http://${raw}`;
    const url = new URL(withScheme);
    const host = url.hostname.toLowerCase();
    if (!host || host.includes(" ")) return null;
    return host;
  } catch {
    return null;
  }
}

export function formatLanguageCode(input: string): string {
  const raw = input.trim();
  if (!raw) return "en";
  return raw.toLowerCase();
}
