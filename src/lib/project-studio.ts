export type StudioImage = { src: string; alt: string };
export type StudioBlock = {
  id: string;
  type: "image" | "grid" | "text" | "video" | "section";
  images?: StudioImage[];
  heading?: string;
  body?: string;
  url?: string;
  sectionId?: string;
};

export function studioVideoEmbed(url: string): string {
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return "";
    const host = parsed.hostname.toLowerCase();
    let id = "";
    if (host === "youtu.be") id = parsed.pathname.split("/")[1] || "";
    if (["youtube.com", "www.youtube.com", "www.youtube-nocookie.com"].includes(host)) {
      id = parsed.searchParams.get("v") || parsed.pathname.match(/^\/(?:embed|shorts)\/([^/]+)/)?.[1] || "";
    }
    if (id && /^[a-zA-Z0-9_-]{11}$/.test(id)) return `https://www.youtube-nocookie.com/embed/${id}`;
    if (["vimeo.com", "www.vimeo.com", "player.vimeo.com"].includes(host)) {
      const video = parsed.pathname.match(/^\/(?:video\/)?(\d+)\/?$/)?.[1];
      if (video) return `https://player.vimeo.com/video/${video}`;
    }
  } catch { /* An incomplete URL is expected while editing. */ }
  return "";
}
