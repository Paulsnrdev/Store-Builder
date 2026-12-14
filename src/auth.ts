import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import { PrismaAdapter } from "@auth/prisma-adapter";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { authConfig } from "@/auth.config";
import { checkRateLimit } from "@/lib/rate-limit";

export const { handlers, signIn, signOut, auth } = NextAuth({
  ...authConfig,
  adapter: PrismaAdapter(prisma),
  session: { strategy: "jwt" },
  events: {
    async linkAccount({ user, account, profile }) {
      if (account.provider !== "google" || !user.id) return;
      const existing = await prisma.user.findUnique({ where: { id: user.id }, select: { email: true, emailVerified: true } });
      // Only when Google vouches for this account's own address, not when a signed-in
      // user links a Google account with a different email.
      if (!existing?.email || existing.emailVerified || existing.email.toLowerCase() !== profile.email?.toLowerCase()) return;

      // Google just proved ownership of an address nobody had verified. If a password
      // was set on it, whoever chose that password never proved they own the inbox:
      // someone could have registered the address first to wait for its owner to link
      // Google (account pre-hijacking). Dropping the password locks them out; the real
      // owner can set a new one through "Forgot password".
      await prisma.user.update({ where: { id: user.id }, data: { emailVerified: new Date(), password: null } });
    },
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID,
      clientSecret: process.env.AUTH_GOOGLE_SECRET,
      // Google verifies email ownership before allowing sign-in, so it's safe to trust
      // that email and link straight to any existing account with the same address,
      // otherwise a seller who registered with a password first (or has a second Google
      // account sharing an email) gets a hard "OAuthAccountNotLinked" error with no way
      // to self-recover, since there's no account-merge UI.
      allowDangerousEmailAccountLinking: true,
    }),
    Credentials({
      credentials: { email: {}, password: {} },
      authorize: async (credentials) => {
        const email = credentials?.email;
        const password = credentials?.password;
        if (typeof email !== "string" || typeof password !== "string") return null;

        if (!(await checkRateLimit("login", email.toLowerCase()))) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.password) return null;

        const valid = await bcrypt.compare(password, user.password);
        if (!valid) return null;

        return { id: user.id, email: user.email, name: user.name, image: user.image, role: user.role };
      },
    }),
  ],
});
