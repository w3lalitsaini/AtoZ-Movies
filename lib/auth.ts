import { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/db";
import User from "@/models/User";

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        if (
          typeof credentials?.email !== "string" ||
          typeof credentials?.password !== "string" ||
          !credentials.email.trim() ||
          !credentials.password
        ) {
          return null;
        }

        await connectDB();

        const email = credentials.email.trim().toLowerCase();
        const user = await User.findOne({ email }).select("+password");

        if (!user || !user.password) {
          throw new Error("Invalid email or password");
        }

        // Verify password before checking account flags to prevent user enumeration
        const isPasswordValid = await bcrypt.compare(
          credentials.password,
          user.password
        );
        if (!isPasswordValid) {
          throw new Error("Invalid email or password");
        }

        if (user.isBanned) {
          throw new Error("Account is suspended");
        }

        if (!user.isVerified) {
          throw new Error("Please verify your email before logging in");
        }

        return {
          id: user._id.toString(),
          email: user.email,
          name: user.name,
          image: user.avatar,
          role: user.role,
          tokenVersion: user.tokenVersion ?? 0,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.tokenVersion = user.tokenVersion ?? 0;
        token.invalidated = false;
        return token;
      }

      if (trigger === "update" && session?.name && typeof session.name === "string") {
        token.name = session.name;
      }

      // Periodically/actively verify user status & tokenVersion so bans, role changes,
      // and password resets take effect immediately.
      if (token.id) {
        try {
          await connectDB();
          const dbUser = await User.findById(token.id)
            .select("role isBanned isVerified tokenVersion name")
            .lean();

          if (
            !dbUser ||
            dbUser.isBanned ||
            !dbUser.isVerified ||
            (dbUser.tokenVersion ?? 0) !== (token.tokenVersion ?? 0)
          ) {
            token.invalidated = true;
            token.role = undefined;
          } else {
            token.invalidated = false;
            token.role = dbUser.role;
            token.name = dbUser.name;
          }
        } catch {
          // Keep existing token state only if DB is transiently unreachable
        }
      }

      return token;
    },
    async session({ session, token }) {
      if (token?.invalidated || !token?.id) {
        session.user = { id: "", name: null, email: null, image: null, role: undefined };
        return session;
      }

      session.user.id = token.id;
      session.user.role = token.role;
      if (token.name) {
        session.user.name = token.name;
      }
      return session;
    },
  },
  pages: {
    signIn: "/auth/login",
    error: "/auth/login",
  },
  session: {
    strategy: "jwt",
    maxAge: 7 * 24 * 60 * 60, // 7 days
  },
  secret: process.env.NEXTAUTH_SECRET,
};
