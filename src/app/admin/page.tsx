import { redirect } from "next/navigation";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { getWebsiteContent } from "@/lib/website-content";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { privacyMarkdownToHtml } from "@/lib/privacy-policy";
import { AdminEditor } from "./admin-editor";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  if (!(await isAdminSessionValid())) return <LoginForm />;
  const [content, markdown] = await Promise.all([
    getWebsiteContent(),
    readFile(join(process.cwd(), "src/content/privacy-policy.md"), "utf8"),
  ]);
  const initialContent = {
    ...content,
    privacyPolicy: (content as typeof content & { privacyPolicy?: string }).privacyPolicy ?? privacyMarkdownToHtml(markdown),
    privacyPolicyBackground: (content as typeof content & { privacyPolicyBackground?: string }).privacyPolicyBackground ?? "",
  };
  return <AdminEditor initialContent={initialContent} />;
}
