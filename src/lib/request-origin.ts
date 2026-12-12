const localOrigins = ['http://localhost:3000','http://127.0.0.1:3000','http://192.168.0.139:3000'];
export function trustedAppOrigins(baseURL: string) {
  const base = new URL(baseURL);
  if(base.protocol !== 'http:' && base.protocol !== 'https:') throw new Error('Invalid application URL');
  // Public deployments accept only the explicitly configured HTTPS origin. No wildcard or forwarded-header trust.
  return base.protocol === 'https:' ? [base.origin] : [...new Set([base.origin,...localOrigins])];
}
export function isTrustedMutation(request: Request, baseURL = process.env.BETTER_AUTH_URL ?? 'http://localhost:3000') {
  try {
    const origin = request.headers.get('origin');
    if(!origin || !trustedAppOrigins(baseURL).includes(origin)) return false;
    if(new URL(baseURL).protocol === 'https:') return true;
    // In local development, also require a matching HTTP host.
    return new URL(origin).host === request.headers.get('host') && new URL(origin).protocol === new URL(request.url).protocol;
  } catch {return false;}
}
