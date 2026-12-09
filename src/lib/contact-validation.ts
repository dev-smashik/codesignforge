// Server-side spam heuristics for the contact form.

const BLOCKED_EMAIL_DOMAINS = new Set([
  "example.com",
  "example.org",
  "example.net",
  "domain.com",
  "company.com",
  "email.com",
  "mailinator.com",
  "guerrillamail.com",
  "guerrillamailblock.com",
  "10minutemail.com",
  "10minutemail.net",
  "tempmail.com",
  "temp-mail.com",
  "temp-mail.org",
  "throwaway.email",
  "yopmail.com",
  "trashmail.com",
  "trashmail.net",
  "dispostable.com",
  "fakeinbox.com",
  "maildrop.cc",
  "getnada.com",
  "mintemail.com",
  "mohmal.com",
  "spamgourmet.com",
  "sharklasers.com",
]);

const BLOCKED_LOCAL_PARTS = new Set([
  "test",
  "testing",
  "testuser",
  "xyz",
  "abc",
  "demo",
  "sample",
  "example",
  "foo",
  "bar",
  "user",
  "email",
  "asdf",
  "qwerty",
  "nobody",
  "no-reply",
  "noreply",
]);

const MAX_LINKS = 3;
const LINK_PATTERN = /(https?:\/\/|www\.)/gi;

export function isDisposableOrPlaceholderEmail(email: string): boolean {
  const [localPart, domain] = email.toLowerCase().split("@");
  if (!localPart || !domain) return true;
  if (BLOCKED_LOCAL_PARTS.has(localPart)) return true;
  if (BLOCKED_EMAIL_DOMAINS.has(domain)) return true;
  if (domain.startsWith("tempmail") || domain.startsWith("temp-mail")) return true;
  if (domain.endsWith(".test") || domain.endsWith(".invalid") || domain.endsWith(".localhost")) return true;
  if (domain === "localhost") return true;
  return false;
}

export function countLinks(text: string): number {
  return [...text.matchAll(LINK_PATTERN)].length;
}

export function hasExcessiveLinks(...fields: string[]): boolean {
  return fields.reduce((total, field) => total + countLinks(field), 0) > MAX_LINKS;
}
