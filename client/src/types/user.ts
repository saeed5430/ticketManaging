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

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
}

export interface UpdateUserInput {
  name: string;
  email: string;
  // When omitted the current password is kept.
  password?: string;
}