const PROOF_PREFIX = 'account-delete-proof-v1';

function toBase64Url(bytes: Uint8Array): string {
  const binary = String.fromCharCode(...bytes);
  return btoa(binary).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
}

function fromBase64Url(input: string): Uint8Array | null {
  const normalized = input.replaceAll('-', '+').replaceAll('_', '/');
  const padding = normalized.length % 4;
  const padded = padding === 0 ? normalized : normalized + '='.repeat(4 - padding);
  try {
    const binary = atob(padded);
    return Uint8Array.from(binary, (char) => char.charCodeAt(0));
  } catch {
    return null;
  }
}

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');
}

export async function buildProofHash(proofId: string, secret: string): Promise<string> {
  return await sha256Hex(`${PROOF_PREFIX}:${proofId}:${secret}`);
}

export function createProofSecret(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  return toBase64Url(bytes);
}

export function serializeProofToken(proofId: string, secret: string): string {
  return `${proofId}.${secret}`;
}

export function parseProofToken(token: string): { proofId: string; secret: string } | null {
  const normalizedToken = token.trim();
  const delimiterIndex = normalizedToken.indexOf('.');
  if (delimiterIndex <= 0 || delimiterIndex === normalizedToken.length - 1) {
    return null;
  }

  const proofId = normalizedToken.slice(0, delimiterIndex);
  const secret = normalizedToken.slice(delimiterIndex + 1);
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(proofId)) {
    return null;
  }
  const secretBytes = fromBase64Url(secret);
  if (!secretBytes || secretBytes.length === 0) {
    return null;
  }

  return { proofId, secret };
}
