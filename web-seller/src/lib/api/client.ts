export interface User {
  id: string;
  email: string;
  name: string;
  role: 'seller' | 'admin';
}

export interface Session {
  user: User & {
    accessToken: string;
  };
}
