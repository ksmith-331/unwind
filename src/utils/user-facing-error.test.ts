import { getUserFacingErrorMessage } from '@/utils/user-facing-error';

describe('getUserFacingErrorMessage', () => {
  it('sanitizes connection errors that include Supabase host details', () => {
    const message = getUserFacingErrorMessage(
      new Error('Failed to load history: failed to fetch https://jueltgrljnftxpgdhgoj.supabase.co/rest/v1/history_items'),
      'Unable to load history.',
    );

    expect(message).toBe(
      'Connection error. Please check your internet connection and try again.',
    );
  });

  it('preserves authentication and permission errors', () => {
    const message = getUserFacingErrorMessage(
      new Error('Authentication is required'),
      'Unable to load history.',
    );

    expect(message).toBe('Authentication is required');
  });

  it('sanitizes DNS resolution failures from auth checks', () => {
    const message = getUserFacingErrorMessage(
      new Error(
        'Failed to resolve authenticated user: fetch failed: java.net.UnknownHostException: Unable to resolve host jueltgrljnftxpgdhgoj.supabase.co',
      ),
      'Unable to load history.',
    );

    expect(message).toBe(
      'Connection error. Please check your internet connection and try again.',
    );
  });

  it('sanitizes timeout failures', () => {
    const message = getUserFacingErrorMessage(
      new Error('Network request timed out while contacting auth service'),
      'Unable to load history.',
    );

    expect(message).toBe(
      'Connection error. Please check your internet connection and try again.',
    );
  });

  it('preserves expired session messages', () => {
    const message = getUserFacingErrorMessage(
      new Error('Session expired. Please sign in again.'),
      'Unable to load history.',
    );

    expect(message).toBe('Session expired. Please sign in again.');
  });
});
