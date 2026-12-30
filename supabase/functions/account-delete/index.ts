import { createClient } from 'npm:@supabase/supabase-js@2.120.0';

import {
  createAccountDeleteHandler,
  DeletionWorkflowError,
} from './handler.ts';
import {
  buildProofHash,
  createProofSecret,
  parseProofToken,
  serializeProofToken,
} from './proof.ts';
import { parseDeleteRequest } from './request.ts';

type DatabaseDeleteResult = {
  profile_avatar_path: string | null;
  inventory_image_paths: string[] | null;
  already_applied: boolean;
};

const PROOF_TTL_MS = 5 * 60 * 1000;

const supabaseUrl = Deno.env.get('SUPABASE_URL');
const anonKey = Deno.env.get('SUPABASE_ANON_KEY');
const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
const profileAvatarBucket =
  Deno.env.get('SUPABASE_PROFILE_AVATAR_BUCKET')?.trim() || 'profile-avatars';
const inventoryImagesBucket =
  Deno.env.get('SUPABASE_INVENTORY_IMAGES_BUCKET')?.trim() || 'inventory-images';

if (!supabaseUrl || !anonKey || !serviceRoleKey) {
  throw new Error(
    'SUPABASE_URL, SUPABASE_ANON_KEY, and SUPABASE_SERVICE_ROLE_KEY are required.',
  );
}

const serviceClient = createClient(supabaseUrl, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const anonymousClient = createClient(supabaseUrl, anonKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

function jsonResponse(status: number, body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      'Cache-Control': 'no-store',
    },
  });
}

async function getVerifiedCaller(request: Request) {
  const authorizationHeader = request.headers.get('Authorization') ?? '';
  const tokenMatch = authorizationHeader.match(/^Bearer\s+(.+)$/i);
  if (!tokenMatch) {
    return { ok: false as const, response: jsonResponse(401, { error: 'Authorization is required.' }) };
  }

  const jwt = tokenMatch[1]?.trim();
  if (!jwt) {
    return { ok: false as const, response: jsonResponse(401, { error: 'Authorization is required.' }) };
  }

  const scopedClient = createClient(supabaseUrl, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${jwt}` } },
  });
  const {
    data: { user },
    error,
  } = await scopedClient.auth.getUser();

  if (error || !user?.id || !user.email) {
    return { ok: false as const, response: jsonResponse(401, { error: 'Session is not valid.' }) };
  }

  return { ok: true as const, caller: { userId: user.id, email: user.email } };
}

async function verifyPasswordForUser(email: string, password: string) {
  const normalizedEmail = email.trim().toLowerCase();
  const normalizedPassword = password.trim();
  if (!normalizedEmail || normalizedPassword.length === 0) {
    return false;
  }

  const { error } = await anonymousClient.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  return !error;
}

async function issueSingleUseProof(userId: string) {
  const proofId = crypto.randomUUID();
  const proofSecret = createProofSecret();
  const expiresAt = new Date(Date.now() + PROOF_TTL_MS);
  const proofHash = await buildProofHash(proofId, proofSecret);
  const { data: issuedProofId, error } = await serviceClient.rpc('issue_account_deletion_proof', {
    proof_id: proofId,
    verified_user_id: userId,
    next_proof_hash: proofHash,
    next_expires_at: expiresAt.toISOString(),
  });

  if (error || typeof issuedProofId !== 'string' || issuedProofId.length === 0) {
    throw new Error('proof_issue_failed');
  }

  return {
    proof: serializeProofToken(issuedProofId, proofSecret),
    expiresAt: expiresAt.toISOString(),
  };
}

async function consumeSingleUseProof(userId: string, proofToken: string) {
  const parsedToken = parseProofToken(proofToken);
  if (!parsedToken) {
    return false;
  }

  const proofHash = await buildProofHash(parsedToken.proofId, parsedToken.secret);
  const { data, error } = await serviceClient.rpc('consume_account_deletion_proof', {
    verified_user_id: userId,
    proof_id: parsedToken.proofId,
    expected_proof_hash: proofHash,
  });

  if (error) {
    throw new Error('proof_consume_failed');
  }

  return data === true;
}

async function removeStorageObjects(bucketName: string, paths: readonly string[]) {
  const normalizedPaths = paths
    .map((path) => path.trim())
    .filter((path) => path.length > 0);

  if (normalizedPaths.length === 0) {
    return;
  }

  const { error } = await serviceClient.storage.from(bucketName).remove([...normalizedPaths]);
  if (error) {
    throw new DeletionWorkflowError({
      phase: 'storage',
      authDeleted: false,
      retryable: true,
      errorCode: 'storage_cleanup_failed',
      message: error.message,
    });
  }
}

async function executeDeletionWorkflow(userId: string, operationNonce: string) {
  const { data, error } = await serviceClient.rpc('perform_account_deletion_db', {
    verified_user_id: userId,
    operation_nonce: operationNonce,
  });

  if (error) {
    throw new DeletionWorkflowError({
      phase: 'db',
      authDeleted: false,
      retryable: true,
      errorCode: 'db_workflow_failed',
      message: error.message,
    });
  }

  const deletionResult = Array.isArray(data) ? (data[0] as DatabaseDeleteResult | undefined) : null;
  if (!deletionResult) {
    throw new DeletionWorkflowError({
      phase: 'db',
      authDeleted: false,
      retryable: true,
      errorCode: 'db_workflow_empty',
      message: 'No deletion result row returned.',
    });
  }

  await removeStorageObjects(
    profileAvatarBucket,
    deletionResult.profile_avatar_path ? [deletionResult.profile_avatar_path] : [],
  );
  await removeStorageObjects(inventoryImagesBucket, deletionResult.inventory_image_paths ?? []);

  const { error: deleteAuthError } = await serviceClient.auth.admin.deleteUser(userId, false);
  if (deleteAuthError) {
    throw new DeletionWorkflowError({
      phase: 'auth',
      authDeleted: false,
      retryable: true,
      errorCode: 'auth_delete_failed',
      message: deleteAuthError.message,
    });
  }

  const { error: finalizeError } = await serviceClient.rpc('finalize_account_deletion', {
    verified_user_id: userId,
  });
  if (finalizeError) {
    throw new DeletionWorkflowError({
      phase: 'finalize',
      authDeleted: true,
      retryable: false,
      errorCode: 'finalize_failed_after_auth_delete',
      message: finalizeError.message,
    });
  }
}

async function recoverFinalization(userId: string) {
  const { data, error } = await serviceClient.rpc(
    'recover_account_deletion_finalization_for_user',
    {
      verified_user_id: userId,
    },
  );

  if (error) {
    return false;
  }

  return data === true;
}

const handleAccountDeleteRequest = createAccountDeleteHandler({
  parseDeleteRequest,
  getVerifiedCaller,
  verifyPasswordForUser,
  issueSingleUseProof,
  consumeSingleUseProof,
  executeDeletionWorkflow,
  recoverFinalization,
  logger: {
    warn: (message, metadata) => {
      console.warn(message, metadata);
    },
    error: (message, metadata) => {
      console.error(message, metadata);
    },
  },
});

Deno.serve(handleAccountDeleteRequest);
