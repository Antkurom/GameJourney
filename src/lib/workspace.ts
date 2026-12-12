import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import prisma from "@/lib/prisma";

// Request-scoped memoization, not a shared or persistent session cache.
export const requireUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  return session.user;
});

export const getPreferences = cache(async (userId: string) => {
  return prisma.userSettings.findUnique({ where: { userId } });
});

export function duration(seconds: number) {
  const minutes = Math.floor(Math.max(0, seconds) / 60);
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function label(value: string) {
  return value.toLowerCase().replaceAll("_", " ").replace(/^./, c => c.toUpperCase());
}

export function currentMonth(timezone: string) {
  const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit" }).formatToParts(new Date());
  const year = Number(parts.find(p => p.type === "year")?.value);
  const month = Number(parts.find(p => p.type === "month")?.value);
  return new Date(Date.UTC(year, month - 1, 1));
}

export const moods = [
  { key: "VERY_NEGATIVE", emoji: "😣", name: "Very frustrating" },
  { key: "NEGATIVE", emoji: "😕", name: "Frustrating" },
  { key: "NEUTRAL", emoji: "😐", name: "Neutral" },
  { key: "POSITIVE", emoji: "🙂", name: "Enjoyable" },
  { key: "VERY_POSITIVE", emoji: "😄", name: "Very enjoyable" },
] as const;
