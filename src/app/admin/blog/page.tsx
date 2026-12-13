import { redirect } from "next/navigation";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { BlogAdminClient } from "./blog-admin-client";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Blog Admin | Codesign Forge",
  robots: { index: false, follow: false },
};

export default async function BlogAdminPage() {
  if (!(await isAdminSessionValid())) redirect("/admin");
  return <BlogAdminClient />;
}
