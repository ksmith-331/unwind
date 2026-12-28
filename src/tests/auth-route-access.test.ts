import {
  hasPendingAuthCallbackLink,
  isAuthCallbackRoute,
  markAuthCallbackLinkConsumed,
  resetConsumedAuthCallbackLinksForTests,
} from '@/utils/auth-route-access';

describe('auth-route-access', () => {
  beforeEach(() => {
    resetConsumedAuthCallbackLinksForTests();
  });

  it('detects callback route path variants', () => {
    expect(isAuthCallbackRoute('/auth/callback')).toBe(true);
    expect(isAuthCallbackRoute('/--/auth/callback')).toBe(true);
    expect(isAuthCallbackRoute('/landing')).toBe(false);
    expect(isAuthCallbackRoute('/auth/callbacks')).toBe(false);
  });

  it('detects pending callback links and ignores consumed links', () => {
    const url = 'unwind://auth/callback#type=recovery&access_token=abc&refresh_token=xyz';

    expect(hasPendingAuthCallbackLink(url)).toBe(true);
    markAuthCallbackLinkConsumed(url);
    expect(hasPendingAuthCallbackLink(url)).toBe(false);
  });

  it('treats a new recovery link as pending after a previous reset', () => {
    const first = 'unwind://auth/callback#type=recovery&access_token=first&refresh_token=one';
    const second = 'unwind://auth/callback#type=recovery&access_token=second&refresh_token=two';

    markAuthCallbackLinkConsumed(first);
    expect(hasPendingAuthCallbackLink(first)).toBe(false);
    expect(hasPendingAuthCallbackLink(second)).toBe(true);
  });
});
