const transitionalPublicRoutes = new Set([
  '/auth/callback',
  '/verify-email',
  '/new-user-setup',
]);

export function isTransitionalPublicRoute(pathname: string) {
  return transitionalPublicRoutes.has(pathname);
}
