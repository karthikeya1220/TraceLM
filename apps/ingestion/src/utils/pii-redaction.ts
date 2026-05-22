const EMAIL_REGEX = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;

// Matches most phone formats: +1-555-555-5555, (555) 555-5555, 5555555555, +91 99999 99999
const PHONE_REGEX = /(?:\+?\d{1,4}[-.\s]?)?\(?\d{3,4}\)?[-.\s]?\d{3}[-.\s]?\d{4}\b/g;

// Matches 13 to 16 digit numbers that look like credit cards (e.g. 4111-1111-1111-1111)
const CREDIT_CARD_REGEX = /\b(?:\d[ -]*?){13,16}\b/g;

// Matches API keys, secrets, and authorization strings (e.g., bearer, sk-, anthropic keys)
const SECRET_KEY_REGEX = /\b(?:sk-[a-zA-Z0-9]{20,}|bearer\s+[a-zA-Z0-9\-._~+/]+=*|(?:"|')?(?:api[_-]?key|password|secret|private[_-]?key)(?:"|')?\s*[:=]\s*(?:"|')?[a-zA-Z0-9\-._~+/]{8,}(?:"|')?)\b/gi;

/**
 * Scan a text string and redact any sensitive PII information.
 */
export function redactPII(text: string): string {
  if (!text) return text;

  let redacted = text;

  // Redact credit cards (check before standard numbers to avoid conflicts)
  redacted = redacted.replace(CREDIT_CARD_REGEX, "[REDACTED_CREDIT_CARD]");

  // Redact emails
  redacted = redacted.replace(EMAIL_REGEX, "[REDACTED_EMAIL]");

  // Redact phone numbers
  redacted = redacted.replace(PHONE_REGEX, "[REDACTED_PHONE]");

  // Redact API keys / Secrets
  redacted = redacted.replace(SECRET_KEY_REGEX, (match) => {
    // Keep the prefix (like "api_key: ") and replace the actual value
    const separatorIndex = match.indexOf(":");
    const equalsIndex = match.indexOf("=");
    const splitIndex = separatorIndex !== -1 ? separatorIndex : equalsIndex;
    
    if (splitIndex !== -1) {
      const prefix = match.slice(0, splitIndex + 1);
      return `${prefix} [REDACTED_SECRET]`;
    }
    return "[REDACTED_SECRET]";
  });

  return redacted;
}
