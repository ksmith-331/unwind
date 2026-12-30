import { describe, expect, it, vi } from 'vitest';

import {
  createAccountDeleteHandler,
  DeletionWorkflowError,
  type AccountDeleteHandlerDependencies,
} from '../../supabase/functions/account-delete/handler';

type TestHarness = {
  deps: AccountDeleteHandlerDependencies;
  state: {
    passwordValid: boolean;
    proofValid: boolean;
    issuedProofs: number;
    recoveredFinalization: boolean;
  };
};

function createHarness(): TestHarness {
  const state = {
    passwordValid: true,
    proofValid: true,
    issuedProofs: 0,
    recoveredFinalization: false,
  };

  const deps: AccountDeleteHandlerDependencies = {
    parseDeleteRequest: async (request) => {
      const body = await request.json();
      if (body.step === 'verify-password') {
        return { step: 'verify-password', password: body.password };
      }
      if (body.step === 'confirm-deletion') {
        return { step: 'confirm-deletion', proof: body.proof };
      }
      return null;
    },
    getVerifiedCaller: async (request) => {
      if (request.headers.get('Authorization') !== 'Bearer valid') {
        return {
          ok: false,
          response: new Response(JSON.stringify({ error: 'Session is not valid.' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json' },
          }),
        };
      }

      return {
        ok: true,
        caller: {
          userId: '00000000-0000-0000-0000-000000000001',
          email: 'account-delete@example.invalid',
        },
      };
    },
    verifyPasswordForUser: async () => state.passwordValid,
    issueSingleUseProof: async () => {
      state.issuedProofs += 1;
      return {
        proof: `00000000-0000-0000-0000-00000000000${state.issuedProofs}.proof-secret`,
        expiresAt: new Date(Date.now() + 60_000).toISOString(),
      };
    },
    consumeSingleUseProof: async () => state.proofValid,
    executeDeletionWorkflow: async () => undefined,
    recoverFinalization: async () => state.recoveredFinalization,
    logger: {
      warn: vi.fn(),
      error: vi.fn(),
    },
  };

  return { deps, state };
}

async function parseResponse(response: Response) {
  return {
    status: response.status,
    json: (await response.json()) as Record<string, unknown>,
  };
}

describe('account-delete handler orchestration', () => {
  it('rejects invalid JWTs', async () => {
    const { deps } = createHarness();
    const handler = createAccountDeleteHandler(deps);
    const response = await handler(
      new Request('http://localhost/account-delete', {
        method: 'POST',
        headers: { Authorization: 'Bearer invalid' },
        body: JSON.stringify({ step: 'verify-password', password: 'secret' }),
      }),
    );

    const parsed = await parseResponse(response);
    expect(parsed.status).toBe(401);
  });

  it('rejects incorrect passwords', async () => {
    const { deps, state } = createHarness();
    state.passwordValid = false;
    const handler = createAccountDeleteHandler(deps);
    const response = await handler(
      new Request('http://localhost/account-delete', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid' },
        body: JSON.stringify({ step: 'verify-password', password: 'wrong-password' }),
      }),
    );

    const parsed = await parseResponse(response);
    expect(parsed.status).toBe(401);
    expect(parsed.json.error).toBe('The current password is incorrect.');
  });

  it('rejects expired or reused proofs', async () => {
    const { deps, state } = createHarness();
    state.proofValid = false;
    const handler = createAccountDeleteHandler(deps);
    const response = await handler(
      new Request('http://localhost/account-delete', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid' },
        body: JSON.stringify({
          step: 'confirm-deletion',
          proof: '00000000-0000-0000-0000-000000000001.proof-secret',
        }),
      }),
    );

    const parsed = await parseResponse(response);
    expect(parsed.status).toBe(401);
    expect(parsed.json.error).toBe('The deletion confirmation proof is invalid or expired.');
  });

  it('returns retry proof after storage cleanup failure', async () => {
    const { deps, state } = createHarness();
    deps.executeDeletionWorkflow = async () => {
      throw new DeletionWorkflowError({
        phase: 'storage',
        authDeleted: false,
        retryable: true,
        errorCode: 'storage_cleanup_failed',
        message: 'storage remove failed',
      });
    };
    const handler = createAccountDeleteHandler(deps);
    const response = await handler(
      new Request('http://localhost/account-delete', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid' },
        body: JSON.stringify({
          step: 'confirm-deletion',
          proof: '00000000-0000-0000-0000-000000000001.proof-secret',
        }),
      }),
    );

    const parsed = await parseResponse(response);
    expect(parsed.status).toBe(503);
    expect(parsed.json.error).toBe(
      'Account deletion could not be completed. Retry with a new confirmation proof.',
    );
    expect((parsed.json.retry as Record<string, unknown>).proof).toBeDefined();
    expect(state.issuedProofs).toBe(1);
  });

  it('returns retry proof after database failure', async () => {
    const { deps, state } = createHarness();
    deps.executeDeletionWorkflow = async () => {
      throw new DeletionWorkflowError({
        phase: 'db',
        authDeleted: false,
        retryable: true,
        errorCode: 'db_workflow_failed',
        message: 'db failed',
      });
    };
    const handler = createAccountDeleteHandler(deps);
    const response = await handler(
      new Request('http://localhost/account-delete', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid' },
        body: JSON.stringify({
          step: 'confirm-deletion',
          proof: '00000000-0000-0000-0000-000000000001.proof-secret',
        }),
      }),
    );

    const parsed = await parseResponse(response);
    expect(parsed.status).toBe(503);
    expect(state.issuedProofs).toBe(1);
  });

  it('returns retry proof after auth deletion failure', async () => {
    const { deps, state } = createHarness();
    deps.executeDeletionWorkflow = async () => {
      throw new DeletionWorkflowError({
        phase: 'auth',
        authDeleted: false,
        retryable: true,
        errorCode: 'auth_delete_failed',
        message: 'auth delete failed',
      });
    };
    const handler = createAccountDeleteHandler(deps);
    const response = await handler(
      new Request('http://localhost/account-delete', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid' },
        body: JSON.stringify({
          step: 'confirm-deletion',
          proof: '00000000-0000-0000-0000-000000000001.proof-secret',
        }),
      }),
    );

    const parsed = await parseResponse(response);
    expect(parsed.status).toBe(503);
    expect(state.issuedProofs).toBe(1);
  });

  it('recovers finalization failure server-side before returning success', async () => {
    const { deps, state } = createHarness();
    state.recoveredFinalization = true;
    deps.executeDeletionWorkflow = async () => {
      throw new DeletionWorkflowError({
        phase: 'finalize',
        authDeleted: true,
        retryable: false,
        errorCode: 'finalize_failed_after_auth_delete',
        message: 'finalize failed',
      });
    };
    const handler = createAccountDeleteHandler(deps);
    const response = await handler(
      new Request('http://localhost/account-delete', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid' },
        body: JSON.stringify({
          step: 'confirm-deletion',
          proof: '00000000-0000-0000-0000-000000000001.proof-secret',
        }),
      }),
    );

    const parsed = await parseResponse(response);
    expect(parsed.status).toBe(200);
    expect(parsed.json.deleted).toBe(true);
  });

  it('returns non-success when finalization cannot be recovered', async () => {
    const { deps, state } = createHarness();
    state.recoveredFinalization = false;
    deps.executeDeletionWorkflow = async () => {
      throw new DeletionWorkflowError({
        phase: 'finalize',
        authDeleted: true,
        retryable: false,
        errorCode: 'finalize_failed_after_auth_delete',
        message: 'finalize failed',
      });
    };
    const handler = createAccountDeleteHandler(deps);
    const response = await handler(
      new Request('http://localhost/account-delete', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid' },
        body: JSON.stringify({
          step: 'confirm-deletion',
          proof: '00000000-0000-0000-0000-000000000001.proof-secret',
        }),
      }),
    );

    const parsed = await parseResponse(response);
    expect(parsed.status).toBe(500);
    expect(parsed.json.error).toBe(
      'Account deletion is still finalizing. Please contact support if this persists.',
    );
  });

  it('supports duplicate request retry by issuing a new proof', async () => {
    const { deps, state } = createHarness();
    let firstAttempt = true;
    deps.executeDeletionWorkflow = async () => {
      if (firstAttempt) {
        firstAttempt = false;
        throw new DeletionWorkflowError({
          phase: 'storage',
          authDeleted: false,
          retryable: true,
          errorCode: 'storage_cleanup_failed',
          message: 'temporary storage issue',
        });
      }
    };
    const handler = createAccountDeleteHandler(deps);

    const first = await handler(
      new Request('http://localhost/account-delete', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid' },
        body: JSON.stringify({
          step: 'confirm-deletion',
          proof: '00000000-0000-0000-0000-000000000001.proof-secret',
        }),
      }),
    );
    const parsedFirst = await parseResponse(first);
    expect(parsedFirst.status).toBe(503);

    state.proofValid = true;
    const second = await handler(
      new Request('http://localhost/account-delete', {
        method: 'POST',
        headers: { Authorization: 'Bearer valid' },
        body: JSON.stringify({
          step: 'confirm-deletion',
          proof: '00000000-0000-0000-0000-000000000002.proof-secret',
        }),
      }),
    );
    const parsedSecond = await parseResponse(second);
    expect(parsedSecond.status).toBe(200);
    expect(parsedSecond.json.deleted).toBe(true);
  });
});
