
"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { authClient } from "@/lib/auth-client";

type AuthFormProps = {
  mode: "login" | "register";
};

export default function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const isRegister = mode === "register";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const result = isRegister
        ? await authClient.signUp.email({
            name,
            email,
            password,
          })
        : await authClient.signIn.email({
            email,
            password,
          });

      if (result.error) {
        setError(
          result.error.message || "Authentication failed."
        );
        return;
      }

      router.replace("/dashboard");
      router.refresh();
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  const inputStyle =
    "w-full rounded-lg border border-[#39414A] " +
    "bg-[#14171B] px-4 py-3 text-white " +
    "outline-none focus:border-[#B6D8A5]";

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#14171B] px-4 py-10 text-[#EBEDE9]">
      <div className="w-full max-w-md">
        <header className="mb-8 text-center">
          <h1 className="text-4xl font-bold tracking-tight text-[#B6D8A5]">
            gamejourney.
          </h1>

          <p className="mt-2 text-sm text-gray-400">
            Play intentionally. Finish meaningfully.
          </p>
        </header>

        <section className="rounded-2xl border border-[#30353C] bg-[#20252C] p-6 sm:p-8">
          <h2 className="text-2xl font-semibold">
            {isRegister ? "Start your journey" : "Welcome back"}
          </h2>

          <p className="mt-2 mb-6 text-sm text-gray-400">
            {isRegister
              ? "Create your personal gaming workspace."
              : "Continue your gaming journey."}
          </p>

          <form onSubmit={handleSubmit} className="space-y-5">
            {isRegister && (
              <div>
                <label htmlFor="name" className="mb-2 block text-sm">
                  Name
                </label>

                <input
                  id="name"
                  className={inputStyle}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoComplete="name"
                  required
                />
              </div>
            )}

            <div>
              <label htmlFor="email" className="mb-2 block text-sm">
                Email
              </label>

              <input
                id="email"
                type="email"
                className={inputStyle}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
                required
              />
            </div>

            <div>
              <label htmlFor="password" className="mb-2 block text-sm">
                Password
              </label>

              <input
                id="password"
                type="password"
                className={inputStyle}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete={
                  isRegister ? "new-password" : "current-password"
                }
                minLength={isRegister ? 12 : undefined}
                required
              />

              {isRegister && (
                <p className="mt-2 text-xs text-gray-400">
                  At least 12 characters.
                </p>
              )}
            </div>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-950/40 p-3 text-sm text-red-300"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-lg bg-[#B6D8A5] px-4 py-3 font-semibold text-[#14171B] transition hover:bg-[#C8E4BB] disabled:opacity-50"
            >
              {loading
                ? "Please wait..."
                : isRegister
                  ? "Create account"
                  : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-400">
            {isRegister
              ? "Already have an account? "
              : "New to GameJourney? "}

            <Link
              href={isRegister ? "/login" : "/register"}
              className="font-medium text-[#B6D8A5] hover:underline"
            >
              {isRegister ? "Sign in" : "Create an account"}
            </Link>
          </p>
        </section>
      </div>
    </main>
  );
}
