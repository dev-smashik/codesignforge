import { NextResponse } from "next/server";
import { isAdminSessionValid } from "@/lib/admin-auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  if (!(await isAdminSessionValid())) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  const profile = await prisma.teamOwnerProfile.findUnique({ where: { id: "owner" }, select: { name: true, bio: true, jobTitle: true, avatar: true } });
  return NextResponse.json({ name: profile?.name || "Main Admin", bio: profile?.bio || "", jobTitle: profile?.jobTitle || "", avatar: profile?.avatar || "" }, { headers: { "Cache-Control": "no-store" } });
}
