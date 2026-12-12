import { betterAuth } from "better-auth";
import { prismaAdapter } from "@better-auth/prisma-adapter";
import prisma from "./prisma";
import { trustedAppOrigins } from "./request-origin";

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
export const auth = betterAuth({
  baseURL,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  trustedOrigins: trustedAppOrigins(baseURL),
  emailAndPassword: { enabled: true, minPasswordLength: 12 },
});
