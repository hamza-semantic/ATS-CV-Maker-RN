import type { AuthUser } from './authUser';

export type AuthSession = {
  accessToken: string;
  user: AuthUser;
};
