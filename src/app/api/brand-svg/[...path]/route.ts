import { readFile } from "node:fs/promises";
import path from "node:path";
import brandSvgPaths from "@/lib/brand-svg-paths.json";
import { getBrandPrimary } from "@/lib/brand-colors-server";

const allowed = new Set(brandSvgPaths);

export async function GET(_request: Request, context: { params: Promise<{ path: string[] }> }) {
  const pathname = `/${(await context.params).path.join("/")}`;
  if (!allowed.has(pathname)) return new Response(null, { status: 404 });
  try {
    const [svg, primary] = await Promise.all([
      readFile(path.join(process.cwd(), "public", pathname.slice(1)), "utf8"),
      getBrandPrimary(),
    ]);
    return new Response(svg.replace(/#ff3c00/gi, primary), {
      headers: { "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": "public, max-age=0, must-revalidate", "X-Content-Type-Options": "nosniff" },
    });
  } catch {
    return new Response(null, { status: 404 });
  }
}
