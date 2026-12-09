import request from 'supertest';
import type { App } from 'supertest/types';

export const TEST_PASSWORD = 'correct-horse-1';
// A trusted origin from the default AUTH_TRUSTED_ORIGINS; Better Auth checks it.
export const TEST_ORIGIN = 'http://localhost:5173';

export type SignedInUser = {
  userId: string;
  cookie: string;
};

function sessionCookie(setCookie: string[] | string | undefined): string {
  const cookies = Array.isArray(setCookie) ? setCookie : [setCookie ?? ''];
  return cookies
    .map((cookie) => cookie.split(';')[0])
    .filter(Boolean)
    .join('; ');
}

/** Signs up a synthetic user through the real Better Auth HTTP endpoint. */
export async function signUp(
  server: App,
  email: string,
): Promise<SignedInUser> {
  const response = await request(server)
    .post('/api/auth/sign-up/email')
    .set('Origin', TEST_ORIGIN)
    .send({ email, password: TEST_PASSWORD, name: email.split('@')[0] })
    .expect(200);

  return {
    userId: (response.body as { user: { id: string } }).user.id,
    cookie: sessionCookie(response.headers['set-cookie']),
  };
}

/** Creates a company; Better Auth makes the creator its owner. */
export async function createCompany(
  server: App,
  owner: SignedInUser,
  slug: string,
): Promise<string> {
  const response = await request(server)
    .post('/api/auth/organization/create')
    .set('Origin', TEST_ORIGIN)
    .set('Cookie', owner.cookie)
    .send({ name: slug, slug })
    .expect(200);

  return (response.body as { id: string }).id;
}

export async function setActiveCompany(
  server: App,
  user: SignedInUser,
  organizationId: string,
): Promise<void> {
  await request(server)
    .post('/api/auth/organization/set-active')
    .set('Origin', TEST_ORIGIN)
    .set('Cookie', user.cookie)
    .send({ organizationId })
    .expect(200);
}
