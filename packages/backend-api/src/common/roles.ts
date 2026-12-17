export const ROLES_KEY = 'roles';
export type AdminRoleName = 'MAIN_ADMIN' | 'OFFICIAL' | 'AGENCY' | 'COIN_SELLER';

export interface JwtUserPayload {
  sub: string;
  kind: 'user' | 'admin';
  role?: AdminRoleName;
}
