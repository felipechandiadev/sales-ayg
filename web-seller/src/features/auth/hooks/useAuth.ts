'use client';

import { useSession } from 'next-auth/react';

export function useAuth() {
  const { data: session, status } = useSession();

  const token = session?.user?.accessToken;
  const user = session?.user;
  const isAuthenticated = status === 'authenticated';

  return {
    token,
    user,
    isAuthenticated,
    status,
  };
}
