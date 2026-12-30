import { describe, expect, it } from 'vitest';

import {
  interpretAccountDeletionVerificationResponse,
  parseAccountDeletionProof,
} from '@/providers/account-delete-response';

describe('account-delete verification response contract', () => {
  it('accepts a successful 200 verification response with nested proof payload', () => {
    const result = interpretAccountDeletionVerificationResponse({
      kind: 'response',
      status: 200,
      payload: {
        step: 'verify-password',
        proof: {
          proof: 'proof-token',
          expiresAt: '2027-01-01T00:00:00.000Z',
        },
      },
    });

    expect(result).toEqual({
      success: true,
      proof: {
        proof: 'proof-token',
        expiresAt: '2027-01-01T00:00:00.000Z',
      },
    });
  });

  it('classifies incorrect password as invalid credentials', () => {
    const result = interpretAccountDeletionVerificationResponse({
      kind: 'response',
      status: 401,
      payload: { error: 'The current password is incorrect.' },
    });

    expect(result).toEqual({
      success: false,
      category: 'invalid-credentials',
    });
  });

  it('classifies malformed 200 responses as unexpected failures', () => {
    const result = interpretAccountDeletionVerificationResponse({
      kind: 'response',
      status: 200,
      payload: { step: 'verify-password' },
    });

    expect(result).toEqual({
      success: false,
      category: 'unexpected',
      diagnosticsCode: 'account_delete_verify_malformed_success_response',
      diagnosticsStatus: 200,
      diagnosticsPayloadKeys: ['step'],
    });
  });

  it('classifies network failures when the request throws', () => {
    const result = interpretAccountDeletionVerificationResponse({
      kind: 'network-error',
      error: new Error('fetch failed'),
    });

    expect(result).toEqual({
      success: false,
      category: 'network',
      diagnosticsCode: 'account_delete_verify_network_error',
    });
  });

  it('classifies unexpected 200 response properties as unexpected failures', () => {
    const result = interpretAccountDeletionVerificationResponse({
      kind: 'response',
      status: 200,
      payload: {
        step: 'verify-password',
        proof: {
          token: 'unexpected-property-name',
        },
      },
    });

    expect(result).toEqual({
      success: false,
      category: 'unexpected',
      diagnosticsCode: 'account_delete_verify_malformed_success_response',
      diagnosticsStatus: 200,
      diagnosticsPayloadKeys: ['step', 'proof'],
    });
  });

  it('parses nested retry proof payloads returned by the backend', () => {
    const parsed = parseAccountDeletionProof(
      {
        proof: {
          proof: 'replacement-proof-token',
          expiresAt: '2027-01-01T00:00:00.000Z',
        },
      },
      'proof',
    );

    expect(parsed).toEqual({
      proof: 'replacement-proof-token',
      expiresAt: '2027-01-01T00:00:00.000Z',
    });
  });
});
