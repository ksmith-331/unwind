import { parseProofToken } from './proof.ts';
import type { DeleteRequest } from './request.ts';

type ProofPayload = {
  proof: string;
  expiresAt: string;
};

type VerifiedCaller = {
  userId: string;
  email: string;
};

type Logger = {
  warn: (message: string, metadata: Record<string, unknown>) => void;
  error: (message: string, metadata: Record<string, unknown>) => void;
};

export class DeletionWorkflowError extends Error {
  readonly phase: 'db' | 'storage' | 'auth' | 'finalize';
  readonly authDeleted: boolean;
  readonly retryable: boolean;
  readonly errorCode: string;

  constructor(options: {
    phase: 'db' | 'storage' | 'auth' | 'finalize';
    authDeleted: boolean;
    retryable: boolean;
    errorCode: string;
    message: string;
  }) {
    super(options.message);
    this.name = 'DeletionWorkflowError';
    this.phase = options.phase;
    this.authDeleted = options.authDeleted;
    this.retryable = options.retryable;
    this.errorCode = options.errorCode;
  }
}

export type AccountDeleteHandlerDependencies = {
  parseDeleteRequest: (request: Request) => Promise<DeleteRequest | null>;
  getVerifiedCaller: (
    request: Request,
  ) => Promise<{ ok: true; caller: VerifiedCaller } | { ok: false; response: Response }>;
  verifyPasswordForUser: (email: string, password: string) => Promise<boolean>;
  issueSingleUseProof: (userId: string) => Promise<ProofPayload>;
  consumeSingleUseProof: (userId: string, proofToken: string) => Promise<boolean>;
  executeDeletionWorkflow: (userId: string, operationNonce: string) => Promise<void>;
  recoverFinalization: (userId: string) => Promise<boolean>;
  logger: Logger;
};

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

export function createAccountDeleteHandler(deps: AccountDeleteHandlerDependencies) {
  return async function handleAccountDeleteRequest(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return jsonResponse(405, { error: 'Only POST is allowed.' });
    }

    const callerResult = await deps.getVerifiedCaller(request);
    if (!callerResult.ok) {
      return callerResult.response;
    }

    const parsedRequest = await deps.parseDeleteRequest(request);
    if (!parsedRequest) {
      return jsonResponse(400, {
        error:
          'Expected body with step "verify-password" and password, or step "confirm-deletion" and proof.',
      });
    }

    try {
      if (parsedRequest.step === 'verify-password') {
        const passwordVerified = await deps.verifyPasswordForUser(
          callerResult.caller.email,
          parsedRequest.password,
        );
        if (!passwordVerified) {
          return jsonResponse(401, { error: 'The current password is incorrect.' });
        }

        const proof = await deps.issueSingleUseProof(callerResult.caller.userId);
        return jsonResponse(200, {
          step: 'verify-password',
          proof,
        });
      }

      const parsedProof = parseProofToken(parsedRequest.proof);
      if (!parsedProof) {
        return jsonResponse(401, { error: 'The deletion confirmation proof is invalid or expired.' });
      }

      const proofConsumed = await deps.consumeSingleUseProof(
        callerResult.caller.userId,
        parsedRequest.proof,
      );
      if (!proofConsumed) {
        return jsonResponse(401, { error: 'The deletion confirmation proof is invalid or expired.' });
      }

      await deps.executeDeletionWorkflow(callerResult.caller.userId, parsedProof.proofId);
      return jsonResponse(200, {
        step: 'confirm-deletion',
        deleted: true,
      });
    } catch (error) {
      if (error instanceof DeletionWorkflowError) {
        deps.logger.error('Account deletion workflow failed.', {
          userId: callerResult.caller.userId,
          phase: error.phase,
          code: error.errorCode,
          authDeleted: error.authDeleted,
        });

        if (error.authDeleted && error.phase === 'finalize') {
          const recovered = await deps.recoverFinalization(callerResult.caller.userId);
          if (recovered) {
            deps.logger.warn('Account deletion finalization recovered.', {
              userId: callerResult.caller.userId,
            });
            return jsonResponse(200, {
              step: 'confirm-deletion',
              deleted: true,
            });
          }

          return jsonResponse(500, {
            error: 'Account deletion is still finalizing. Please contact support if this persists.',
          });
        }

        if (error.retryable) {
          const retryProof = await deps.issueSingleUseProof(callerResult.caller.userId);
          return jsonResponse(503, {
            error: 'Account deletion could not be completed. Retry with a new confirmation proof.',
            retry: {
              proof: retryProof,
            },
          });
        }
      } else {
        deps.logger.error('Unexpected account deletion failure.', {
          userId: callerResult.caller.userId,
        });
      }

      return jsonResponse(500, {
        error: 'Account deletion failed. No successful deletion was recorded.',
      });
    }
  };
}
