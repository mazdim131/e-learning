export function toYouTubeEmbedUrl(input: string): string | null {
  try {
    const raw = input.trim();
    if (!raw) return null;
    // dukung input ID saja? (opsional) - sebaiknya tidak, agar eksplisit
    const u = new URL(raw.startsWith("http") ? raw : `https://${raw}`);
    const host = u.hostname.replace(/^www\./, "").replace(/^m\./, "");
    let id: string | null = null;

    if (host === "youtu.be")
      id = u.pathname.split("/").filter(Boolean)[0] ?? null;
    else if (host === "youtube.com" || host === "youtube-nocookie.com") {
      if (u.pathname === "/watch") id = u.searchParams.get("v");
      else if (u.pathname.startsWith("/embed/"))
        id = u.pathname.split("/")[2] ?? null;
      else if (u.pathname.startsWith("/shorts/"))
        id = u.pathname.split("/")[2] ?? null;
    }

    if (!id || !/^[A-Za-z0-9_-]{11}$/.test(id)) return null;
    return `https://www.youtube.com/embed/${id}`;
  } catch {
    return null;
  }
}
