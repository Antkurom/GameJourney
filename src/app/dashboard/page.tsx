
export const dynamic = "force-dynamic";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import LogoutButton from "@/components/auth/logout-button";

export const metadata: Metadata = {
  title: "Overview | GameJourney",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function ProtectedDashboard() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) {
    redirect("/login");
  }

  return (
    <main className="min-h-screen bg-[#14171B] p-8 text-[#EBEDE9]">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="text-2xl font-bold text-[#B6D8A5]">
            gamejourney.
          </h1>

          <LogoutButton />
        </header>

        <section className="mt-10 rounded-2xl border border-[#30353C] bg-[#20252C] p-6">
          <h2 className="text-3xl font-semibold">
            Welcome, {session.user.name}
          </h2>

          <p className="mt-3 text-gray-400">
            Your gaming journey starts here.
          </p>

          <p className="mt-4 text-sm text-[#B6D8A5]">
            Authentication is working successfully.
          </p>
        </section>
      </div>
    </main>
  );
}


