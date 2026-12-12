const transitionalPublicRoutes = new Set([
  '/auth/callback',
  '/new-password',
  '/verify-email',
  '/new-user-setup',
]);

export function isTransitionalPublicRoute(pathname: string) {
  return transitionalPublicRoutes.has(pathname);
}
