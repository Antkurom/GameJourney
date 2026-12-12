"use client";
export default function WorkspaceError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <section className="gj-panel" role="alert"><h1>Could not load this page</h1><p className="gj-muted">Check the database connection and try again.</p><button className="gj-button" onClick={reset}>Try again</button></section>;
}
