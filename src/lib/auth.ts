import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from 'better-auth/api';
import { prismaAdapter } from "@better-auth/prisma-adapter";
import prisma from "./prisma";
import { trustedAppOrigins } from "./request-origin";
import {verificationConfigured,sendVerification} from './email-delivery';

const baseURL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";
const emailReady=verificationConfigured();
const requireVerified=process.env.AUTH_REQUIRE_VERIFIED_EMAIL==='true';
if(requireVerified&&!emailReady)throw new Error('Configure verified email delivery before enforcing verification.');
export const auth = betterAuth({
  baseURL,
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  trustedOrigins: trustedAppOrigins(baseURL),
  emailAndPassword: { enabled: true, minPasswordLength: 8, requireEmailVerification:requireVerified },
  ...(emailReady?{emailVerification:{sendOnSignUp:true,sendOnSignIn:requireVerified,autoSignInAfterVerification:false,sendVerificationEmail:async({user,url}:{user:{email:string};url:string})=>{sendVerification(user.email,url);}}}:{}),
  user:{deleteUser:{enabled:true}},
  session:{freshAge:300},
  hooks:{before:createAuthMiddleware(async ctx=>{
   // Credential accounts must re-enter their current password, even with a fresh session.
   if(ctx.path==='/delete-user'&&(typeof ctx.body?.password!=='string'||!ctx.body.password))throw new APIError('BAD_REQUEST',{message:'Current password is required.'});
  })},
});
