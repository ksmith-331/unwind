const CONNECTION_ERROR_MESSAGE =
  'Connection error. Please check your internet connection and try again.';

const AUTHORIZATION_ERROR_PATTERNS = [
  /authentication/i,
  /\bsession\b/i,
  /permission/i,
  /forbidden/i,
  /unauthorized/i,
  /invalid/i,
  /required/i,
  /not match/i,
  /not found/i,
  /missing/i,
];

const CONNECTION_ERROR_PATTERNS = [
  /network/i,
  /fetch failed/i,
  /failed to fetch/i,
  /connection/i,
  /timed out/i,
  /supabase\.co/i,
];

export function getUserFacingErrorMessage(error: unknown, fallbackMessage: string): string {
  if (!(error instanceof Error)) {
    return fallbackMessage;
  }

  const message = error.message.trim();
  if (message.length === 0) {
    return fallbackMessage;
  }

  if (AUTHORIZATION_ERROR_PATTERNS.some((pattern) => pattern.test(message))) {
    return message;
  }

  if (CONNECTION_ERROR_PATTERNS.some((pattern) => pattern.test(message))) {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn('Sanitized connection error for UI:', message);
    }

    return CONNECTION_ERROR_MESSAGE;
  }

  return message;
}
