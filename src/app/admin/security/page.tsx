import { redirect } from "next/navigation";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { SecurityClient } from "./security-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Security | Codesign Forge Admin",
  robots: { index: false, follow: false },
};

export default async function SecurityPage() {
  if (!(await isAdminSessionValid())) redirect("/admin");
  return <SecurityClient />;
}
