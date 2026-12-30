export type AccountDeletionProofPayload = {
  proof: string;
  expiresAt: string;
};

type AccountDeleteFunctionResult =
  | {
      kind: 'response';
      status: number;
      payload: Record<string, unknown> | null;
    }
  | {
      kind: 'network-error';
      error: unknown;
    };

export type AccountDeletionVerificationInterpretation =
  | { success: true; proof: AccountDeletionProofPayload }
  | {
      success: false;
      category: 'invalid-credentials' | 'not-authenticated' | 'network' | 'unexpected';
      diagnosticsCode?: string;
      diagnosticsStatus?: number;
      diagnosticsPayloadKeys?: string[];
    };

export function parseAccountDeletionProof(
  payload: unknown,
  nestedKey?: 'proof',
): AccountDeletionProofPayload | null {
  const resolvedPayload = nestedKey &&
      typeof payload === 'object' &&
      payload !== null &&
      nestedKey in payload
    ? payload[nestedKey]
    : payload;

  if (
    typeof resolvedPayload !== 'object' ||
    resolvedPayload === null ||
    !('proof' in resolvedPayload) ||
    typeof resolvedPayload.proof !== 'string' ||
    !('expiresAt' in resolvedPayload) ||
    typeof resolvedPayload.expiresAt !== 'string'
  ) {
    return null;
  }

  if (!resolvedPayload.proof.trim() || !resolvedPayload.expiresAt.trim()) {
    return null;
  }

  return {
    proof: resolvedPayload.proof,
    expiresAt: resolvedPayload.expiresAt,
  };
}

export function interpretAccountDeletionVerificationResponse(
  result: AccountDeleteFunctionResult,
): AccountDeletionVerificationInterpretation {
  if (result.kind === 'network-error') {
    return {
      success: false,
      category: 'network',
      diagnosticsCode: 'account_delete_verify_network_error',
    };
  }

  if (result.status === 200) {
    const proofPayload = parseAccountDeletionProof(result.payload, 'proof');
    if (proofPayload) {
      return {
        success: true,
        proof: proofPayload,
      };
    }

    return {
      success: false,
      category: 'unexpected',
      diagnosticsCode: 'account_delete_verify_malformed_success_response',
      diagnosticsStatus: result.status,
      diagnosticsPayloadKeys: getObjectKeys(result.payload),
    };
  }

  if (
    result.status === 401 &&
    typeof result.payload?.error === 'string' &&
    result.payload.error.includes('current password is incorrect')
  ) {
    return { success: false, category: 'invalid-credentials' };
  }

  if (
    result.status === 401 &&
    typeof result.payload?.error === 'string' &&
    isDeletionAuthSessionMessage(result.payload.error)
  ) {
    return { success: false, category: 'not-authenticated' };
  }

  if (result.status >= 500) {
    return {
      success: false,
      category: 'network',
      diagnosticsCode: 'account_delete_verify_server_error',
      diagnosticsStatus: result.status,
      diagnosticsPayloadKeys: getObjectKeys(result.payload),
    };
  }

  return {
    success: false,
    category: 'unexpected',
    diagnosticsCode: 'account_delete_verify_unexpected_response',
    diagnosticsStatus: result.status,
    diagnosticsPayloadKeys: getObjectKeys(result.payload),
  };
}

function isDeletionAuthSessionMessage(message: string) {
  return message.includes('Session is not valid') ||
    message.includes('Authorization is required') ||
    message.includes('Missing authorization');
}

function getObjectKeys(value: unknown): string[] {
  return typeof value === 'object' && value !== null
    ? Object.keys(value)
    : [];
}
