import type { Metadata } from "next";
import Link from "next/link";
import "./landing.css";
import {publicSiteUrl} from "@/lib/site-url";

export const metadata: Metadata = {
  alternates:{canonical:publicSiteUrl()+"/"},
  openGraph:{title:"GameJourney — Make time for the games you love",description:"Organize your games, track sessions and discover your next adventure at your own pace.",url:publicSiteUrl()+"/",siteName:"GameJourney",type:"website"},
  title: "GameJourney — Make time for the games you love",
  description: "Organize your gaming backlog, focus on unfinished adventures, and build a flexible gaming roadmap around your own habits.",
};

export default function Home() {
  return <main className="gj-landing">
    <header className="gj-landing-header"><Link className="gj-landing-brand" href="/">gamejourney<span>.</span></Link><nav aria-label="Account navigation"><Link href="/login">Sign in</Link><Link className="gj-landing-button" href="/register">Get started</Link></nav></header>
    <section className="gj-landing-hero"><div className="gj-landing-copy"><p className="gj-landing-eyebrow">YOUR GAMES. YOUR PACE.</p><h1>Make time for the games you <em>love.</em></h1><p>Turn an overwhelming gaming backlog into a personal collection of adventures. Focus on the games you already own and enjoy them on your own terms.</p><div className="gj-landing-actions"><Link className="gj-landing-button" href="/register">Start your journey →</Link><Link className="gj-landing-secondary" href="/login">I have an account</Link></div></div><div className="gj-landing-preview" aria-label="Illustration of the GameJourney approach"><div className="gj-landing-preview-top"><span>YOUR ADVENTURES</span><span>At your own pace</span></div><div className="gj-landing-preview-feature"><p>01 / CONTINUE</p><h2>Pick up where you left off.</h2><p>One adventure at a time.</p></div><div className="gj-landing-preview-slots">{[1,2,3,4].map(n=><div key={n}><span>{String(n).padStart(2,"0")}</span><small>Game slot</small></div>)}</div><div className="gj-landing-preview-bottom"><span>Make room for free choice</span><div><i /></div><small>Illustrative plan · no fixed appointments</small></div></div></section>
    <section className="gj-landing-principles"><h2>Play intentionally. Finish meaningfully.</h2><div>{[{n:"01",title:"Understand your habits",body:"Use actual gaming activity instead of unrealistic expectations."},{n:"02",title:"Keep your priorities clear",body:"Make space for unfinished adventures without losing your freedom."},{n:"03",title:"Plan around your life",body:"Build a flexible roadmap, with room for spontaneous gaming."}].map(item=><article key={item.n}><span>{item.n}</span><h3>{item.title}</h3><p>{item.body}</p></article>)}</div></section>
    <footer className="gj-landing-footer"><span>GameJourney</span><span>Independent university project · In development</span></footer>
  </main>;
}
