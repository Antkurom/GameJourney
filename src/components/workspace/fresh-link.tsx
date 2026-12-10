import type { ComponentPropsWithoutRef } from "react";

// Deliberate document navigation for user-specific, mutable workspace data.
// This bypasses the App Router client cache while preserving ordinary link semantics.
export default function FreshLink({ href, ...props }: ComponentPropsWithoutRef<"a"> & { href: string }) {
  return <a href={href} {...props} />;
}
