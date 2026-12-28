export function isAuthCallbackRoute(pathname: string) {
  const normalizedPath = pathname.trim().toLowerCase();
  return (
    normalizedPath === '/auth/callback' ||
    normalizedPath.endsWith('/auth/callback')
  );
}

type AuthCallbackIntent = 'signup' | 'recovery' | 'email_change' | 'unknown';

type AuthCallbackParameters = {
  type: string | null;
  tokenHash: string | null;
  accessToken: string | null;
  refreshToken: string | null;
};

const consumedCallbackSignatures = new Set<string>();

function getAuthCallbackParameters(url: string): AuthCallbackParameters {
  const hashIndex = url.indexOf('#');
  const beforeHash = hashIndex < 0 ? url : url.slice(0, hashIndex);
  const queryIndex = beforeHash.indexOf('?');
  const sources = [
    hashIndex < 0 ? '' : url.slice(hashIndex + 1),
    queryIndex < 0 ? '' : beforeHash.slice(queryIndex + 1),
  ];

  const getParameter = (name: string) => {
    for (const source of sources) {
      for (const pair of source.split('&')) {
        const equals = pair.indexOf('=');
        if (equals < 0 || pair.slice(0, equals) !== name) {
          continue;
        }
        try {
          return decodeURIComponent(pair.slice(equals + 1).replace(/\+/g, ' '));
        } catch {
          return null;
        }
      }
    }

    return null;
  };

  return {
    type: getParameter('type'),
    tokenHash: getParameter('token_hash'),
    accessToken: getParameter('access_token'),
    refreshToken: getParameter('refresh_token'),
  };
}

function classifyAuthCallbackIntent(
  parameters: AuthCallbackParameters,
): AuthCallbackIntent {
  const type = parameters.type?.trim().toLowerCase();
  return type === 'signup' || type === 'recovery' || type === 'email_change'
    ? type
    : 'unknown';
}

function getStableDigest(value: string) {
  let hash = 5381;
  for (let index = 0; index < value.length; index += 1) {
    hash = ((hash << 5) + hash) ^ value.charCodeAt(index);
  }
  return (hash >>> 0).toString(36);
}

function getAuthCallbackSignature(url: string | null) {
  if (!url) {
    return null;
  }

  const parameters = getAuthCallbackParameters(url);
  const intent = classifyAuthCallbackIntent(parameters);
  if (intent === 'unknown') {
    return null;
  }

  const tokenSource =
    parameters.tokenHash ??
    (parameters.accessToken && parameters.refreshToken
      ? `${parameters.accessToken}:${parameters.refreshToken}`
      : parameters.accessToken ?? parameters.refreshToken);

  if (!tokenSource) {
    return null;
  }

  return `${intent}:${getStableDigest(tokenSource)}`;
}

export function hasPendingAuthCallbackLink(url: string | null) {
  const signature = getAuthCallbackSignature(url);
  return signature !== null && !consumedCallbackSignatures.has(signature);
}

export function markAuthCallbackLinkConsumed(url: string | null) {
  const signature = getAuthCallbackSignature(url);
  if (!signature) {
    return;
  }

  consumedCallbackSignatures.add(signature);
}

export function resetConsumedAuthCallbackLinksForTests() {
  consumedCallbackSignatures.clear();
}
