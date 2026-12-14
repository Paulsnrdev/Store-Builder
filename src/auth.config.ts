import type { NextAuthConfig } from "next-auth";
import type { JWT } from "next-auth/jwt";

export const authConfig = {
  pages: { signIn: "/login" },
  providers: [],
  callbacks: {
    // Google sign-ins are treated as proof of email ownership (account linking
    // and verification below rely on it), so only accept addresses Google has verified.
    async signIn({ account, profile }) {
      if (account?.provider === "google") return profile?.email_verified === true;
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role?: JWT["role"] }).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user && token.id) session.user.id = token.id;
      if (session.user && token.role) session.user.role = token.role;
      return session;
    },
  },
} satisfies NextAuthConfig;
