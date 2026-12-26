import { redirect } from "next/navigation";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { getWebsiteContent } from "@/lib/website-content";
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { privacyMarkdownToHtml } from "@/lib/privacy-policy";
import { AdminEditor } from "./admin-editor";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Admin | Codesign Forge",
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  if (!(await isAdminSessionValid())) return <LoginForm />;
  const [content, privacyMarkdown, termsMarkdown] = await Promise.all([
    getWebsiteContent(),
    readFile(join(process.cwd(), "src/content/privacy-policy.md"), "utf8"),
    readFile(join(process.cwd(), "src/content/terms-and-conditions.md"), "utf8"),
  ]);
  const initialContent = {
    ...content,
    privacyPolicy: (content as typeof content & { privacyPolicy?: string }).privacyPolicy ?? privacyMarkdownToHtml(privacyMarkdown),
    termsConditions: (content as typeof content & { termsConditions?: string }).termsConditions ?? privacyMarkdownToHtml(termsMarkdown),
    privacyPolicyBackground: (content as typeof content & { privacyPolicyBackground?: string }).privacyPolicyBackground ?? "",
  };
  return <><div style={{ padding: "10px 20px", background: "#161616", color: "#fff", textAlign: "right" }}>
    <a href="/workspace" style={{ textDecoration: "underline", textUnderlineOffset: 4 }}>Open team workspace</a>
  </div><AdminEditor initialContent={initialContent} /></>;
}
