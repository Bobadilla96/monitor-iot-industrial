export type UserRole = 'admin' | 'operador';

export interface User {
  id: number;
  name: string;
  email: string;
  password: string;
  role: UserRole;
}

export type PublicUser = Omit<User, 'password'>;

