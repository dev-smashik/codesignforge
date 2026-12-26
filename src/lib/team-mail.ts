import "server-only";
import { getSmtpSettingsForDelivery, sendSmtpMail } from "@/lib/smtp-settings";
import { SITE_URL } from "@/lib/seo";

export async function sendTeamLink(email: string, token: string, purpose: "activate" | "reset") {
  const smtp = await getSmtpSettingsForDelivery();
  if (!smtp) throw new Error("Configure SMTP before sending email.");
  const base = process.env.TEAM_PUBLIC_URL || SITE_URL;
  const url = new URL("/workspace", base);
  url.searchParams.set("mode", purpose);
  url.searchParams.set("token", token);
  await sendSmtpMail(smtp, {
    to: email,
    subject: purpose === "activate" ? "Your Codesign Forge workspace invitation" : "Reset your Codesign Forge password",
    text: `${purpose === "activate" ? "You have been invited to the Codesign Forge workspace." : "A password reset was requested for your workspace account."}\n\n${url.toString()}\n\nThis link expires ${purpose === "activate" ? "in 24 hours" : "in 30 minutes"}. If you did not expect this email, you can ignore it.`,
  });
}
