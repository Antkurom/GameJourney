import { redirect } from "next/navigation";

// Existing sign-in and registration forms can keep their /dashboard redirect.
export default function DashboardRedirect() {
  redirect("/app");
}
