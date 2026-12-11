const transitionalPublicRoutes = new Set([
  '/verify-email',
  '/new-user-setup',
]);

export function isTransitionalPublicRoute(pathname: string) {
  return transitionalPublicRoutes.has(pathname);
}
