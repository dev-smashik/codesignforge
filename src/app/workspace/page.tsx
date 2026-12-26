import { Workspace } from "./workspace";
import "./workspace.css";

export const metadata = { title: "Team Workspace | Codesign Forge", robots: { index: false, follow: false }, referrer: "no-referrer" };
export const dynamic = "force-dynamic";
export default async function WorkspacePage({ searchParams }: { searchParams: Promise<{ mode?: string; token?: string }> }) {
  const { mode, token } = await searchParams;
  return <Workspace mode={mode === "activate" || mode === "reset" ? mode : undefined} token={token} />;
}
