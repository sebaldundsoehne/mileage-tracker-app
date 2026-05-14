import { cookies } from 'next/headers';

const COOKIE_NAME = 'km_auth';

export function isAuthenticated(): boolean {
  const cookieStore = cookies();
  const token = cookieStore.get(COOKIE_NAME)?.value;
  return token === process.env.APP_PASSWORD;
}

export function getAuthCookieName(): string {
  return COOKIE_NAME;
}
