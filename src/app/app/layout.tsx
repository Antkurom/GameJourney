import type { Metadata } from "next";
import Link from "@/components/workspace/fresh-link";
import type { ReactNode } from "react";
import { requireUser } from "@/lib/workspace";
import prisma from "@/lib/prisma";
import Navigation from "@/components/workspace/navigation";
import LogoutButton from "@/components/auth/logout-button";
import "./workspace.css";
import WorkspaceTour from "@/components/workspace/workspace-tour";
import MutationFeedback from "@/components/workspace/mutation-feedback";
import SessionClock from "@/components/workspace/session-clock";
import { timerTotals } from "@/lib/session-time";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: { default: "Overview | GameJourney", template: "%s | GameJourney" },
  robots: { index: false, follow: false },
};

export default async function WorkspaceLayout({ children }: { children: ReactNode }) {
  const user = await requireUser();
  const [steam, session] = await Promise.all([
    prisma.steamSource.findUnique({ where: { userId: user.id }, select: { lastSuccessAt: true } }),
    prisma.gamingSession.findFirst({ where: { userId: user.id, state: { in: ["RUNNING", "PAUSED", "FINISH_PENDING"] } }, include: { userGame: { include: { game: true } }, breaks: true } }),
  ]);
  const now=new Date();
  const totals=session?.startedAt?timerTotals(session.startedAt,session.endedAt??now,session.breaks):null;
  return <div className="gj-shell">
    <a className="gj-skip" href="#workspace-main">Skip to content</a>
    <aside className="gj-sidebar">
      <Link href="/app" className="gj-brand"><span className="gj-brand-icon" aria-hidden="true">G</span><span>gamejourney<span className="gj-accent">.</span></span></Link>
      <p className="gj-nav-label">YOUR WORKSPACE</p>
      <Navigation />
      <div className="gj-sidebar-footer"><p>Play intentionally.<br />Finish meaningfully.</p></div>
    </aside>
    <div className="gj-content">
      <header className="gj-topbar"><div className="gj-topbar-status"><span className="gj-status-dot" data-connected={!!steam?.lastSuccessAt} />{steam?.lastSuccessAt ? "Steam library imported" : "Steam not synchronized"}</div><div className="gj-account"><span className="gj-avatar" aria-hidden="true">{user.name.slice(0, 1).toUpperCase()}</span><span className="gj-account-name">{user.name}</span><LogoutButton /></div></header>
      <main className="gj-main" id="workspace-main"><WorkspaceTour/>{children}</main><MutationFeedback />
    </div>
    <footer className="gj-session-bar"><div className="gj-session-icon" aria-hidden="true">◷</div><div className="gj-session-copy"><strong>{session ? session.userGame.game.title : "No active gaming session"}</strong><small>{session&&totals?<SessionClock key={`${session.id}-${session.version}`} active={totals.activeSeconds} elapsed={totals.elapsedSeconds} breakTime={totals.breakSeconds} state={session.state} serverNow={now.getTime()} compact/>:"Track your next gaming session."}</small></div><Link className="gj-button gj-button-outline" href="/app/activity">{session?"Open timer":"Start session"}</Link></footer>
  </div>;
}
