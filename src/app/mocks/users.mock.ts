import { User } from '../core/models/user.model';

export const MOCK_USERS: User[] = [
  { id: 1, name: 'Ana Ruiz', email: 'admin@demo.com', password: 'admin123', role: 'admin' },
  { id: 2, name: 'Luis Pereira', email: 'operador@demo.com', password: 'operador123', role: 'operador' }
];

