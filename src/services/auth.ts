import { api } from '../api/client';
import { endpoints } from '../api/endpoints';
import { setAccessToken } from '../api/token';
import type { AuthSession } from '../types/authSession';
import type { AuthUser } from '../types/authUser';
import type { LoginPayload } from '../types/login';
import type { RegisterPayload } from '../types/register';

export async function login(payload: LoginPayload) {
  const session = await api.post<AuthSession>(endpoints.auth.login, payload, {
    auth: false,
  });
  await setAccessToken(session.accessToken);
  return session;
}

export async function register(payload: RegisterPayload) {
  const session = await api.post<AuthSession>(endpoints.auth.register, payload, {
    auth: false,
  });
  await setAccessToken(session.accessToken);
  return session;
}

export async function logout() {
  try {
    await api.post<void>(endpoints.auth.logout);
  } catch {
    // Local session still ends if the server call fails.
  }
  await setAccessToken(null);
}

export function getCurrentUser() {
  return api.get<AuthUser>(endpoints.auth.me);
}
