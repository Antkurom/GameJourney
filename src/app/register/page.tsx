
import type { Metadata } from "next";
import AuthForm from "@/components/auth/auth-form";

export const metadata: Metadata = {
  title: "Create an account | GameJourney",
  description: "Start managing your gaming backlog.",
};

export default function RegisterPage() {
  return <AuthForm mode="register" />;
}
