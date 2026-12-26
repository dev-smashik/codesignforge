import { redirect } from "next/navigation";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";
import { AdminProfile } from "./profile";

export const dynamic = "force-dynamic";
export const metadata = { title: "My profile | Codesign Forge", robots: { index: false, follow: false } };
export default async function ProfilePage() {
  if (!(await isAdminSessionValid())) redirect("/admin");
  const p = await prisma.teamOwnerProfile.findUnique({ where: { id: "owner" }, select: { name: true, bio: true, jobTitle: true, avatar: true } });
  return <AdminProfile initial={{ name: p?.name || "Main Admin", bio: p?.bio || "", jobTitle: p?.jobTitle || "", avatar: p?.avatar || "" }} />;
}
