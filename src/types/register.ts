import type { LoginPayload } from './login';

export type RegisterPayload = LoginPayload & {
  name: string;
};
