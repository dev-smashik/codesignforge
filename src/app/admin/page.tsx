import { redirect } from "next/navigation";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { getWebsiteContent } from "@/lib/website-content";
import { AdminEditor } from "./admin-editor";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdminSessionValid())) return <LoginForm />;
  const content = await getWebsiteContent();
  return <AdminEditor initialContent={content} />;
}
