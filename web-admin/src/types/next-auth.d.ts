import "next-auth";

declare module "next-auth" {
  interface User {
    id: string;
    role: string;
    accessToken: string;
    refreshToken?: string;
  }

  interface Session {
    /** `RefreshAccessTokenError`: no se pudo renovar la sesión; hay que volver a iniciar sesión. */
    error?: string;
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      role: string;
      accessToken: string;
      userName?: string;
      firstName?: string;
      lastName?: string;
    };
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id: string;
    role: string;
    accessToken?: string;
    refreshToken?: string;
    accessTokenExpires?: number;
    error?: string;
  }
}
