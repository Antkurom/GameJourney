import type { Metadata } from "next";
import prisma from "@/lib/prisma";
import { requireUser, getPreferences, label } from "@/lib/workspace";
import { PageHeading, Panel } from "@/components/workspace/ui";
export const metadata: Metadata = { title: "Settings" };
export default async function SettingsPage() {
  const user = await requireUser();
  const [prefs, steam] = await Promise.all([getPreferences(user.id), prisma.steamSource.findUnique({ where: { userId: user.id } })]);
  return <><PageHeading title="Settings" description="Your gaming workspace, your rules." /><Panel title="Account"><dl className="gj-settings-list"><div><dt>Name</dt><dd>{user.name}</dd></div><div><dt>Email</dt><dd>{user.email}</dd></div></dl></Panel><Panel title="Gaming preferences"><dl className="gj-settings-list"><div><dt>Active game limit</dt><dd>{prefs?.rotationLimit ?? 4}</dd></div><div><dt>Spontaneous gaming reserve</dt><dd>{prefs?.reservePercent ?? 25}%</dd></div><div><dt>Timezone</dt><dd>{prefs?.timezone ?? "Europe/Riga"}</dd></div><div><dt>Steam review reminders</dt><dd>{(prefs?.reviewRemindersEnabled ?? true) ? "Enabled" : "Disabled"}</dd></div></dl><p className="gj-muted gj-small">These are your stored preferences, or the specification defaults when no settings record exists. Editing will be added in the relevant feature stage.</p></Panel><Panel title="Steam integration"><dl className="gj-settings-list"><div><dt>Steam ID</dt><dd>{steam?.steamId64 ?? "Not linked"}</dd></div><div><dt>Synchronization</dt><dd>{steam ? label(steam.syncStatus) : "Not started"}</dd></div></dl><p className="gj-muted">Library import will be implemented next. GameJourney will never ask for your Steam password.</p></Panel></>;
}
