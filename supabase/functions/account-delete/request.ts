export type DeleteRequest =
  | { step: 'verify-password'; password: string }
  | { step: 'confirm-deletion'; proof: string };

export async function parseDeleteRequest(request: Request): Promise<DeleteRequest | null> {
  try {
    const body = await request.json();
    if (!body || typeof body !== 'object') {
      return null;
    }

    if (body.step === 'verify-password' && typeof body.password === 'string') {
      return {
        step: 'verify-password',
        password: body.password,
      };
    }

    if (body.step === 'confirm-deletion' && typeof body.proof === 'string') {
      return {
        step: 'confirm-deletion',
        proof: body.proof,
      };
    }

    return null;
  } catch {
    return null;
  }
}
