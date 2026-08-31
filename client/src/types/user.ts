export interface User {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'agent';
  createdAt: string;
  updatedAt: string;
  emailVerified: boolean;
  image: string | null;
}