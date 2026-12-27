import { Info, LinkGroup, ProviderContext } from "../types";

// Metadata for one item. Order:
//  1. Direct video file link  -> playable as-is.
//  2. JSON API: GET {base}/api/meta?link=.. returning an Info-shaped object
//     (the bundled farhan_local_server.py does this, including series).
//  3. Any HTML page: title / poster / description from its meta tags, and
//     every video file linked on the page becomes a playable entry.

const DEFAULT_BASE = "https://example.com";
const MEDIA_RE = /\.(mp4|mkv|webm|mov|m4v|avi|ts|m3u8)(\?|#|$)/i;

async function getBase(providerContext: ProviderContext): Promise<string> {
  let base = "";
  try {
    base = (await providerContext.kvStore.get<string>("baseUrl")) || "";
  } catch (e) {
    base = "";
  }
  base = (base || DEFAULT_BASE).trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(base)) base = "http://" + base;
  return base;
}

function abs(base: string, url: string): string {
  if (!url) return "";
  if (/^https?:\/\//i.test(url) || url.startsWith("series:")) return url;
  if (url.startsWith("//")) return "http:" + url;
  return base + (url.startsWith("/") ? url : "/" + url);
}

function titleFromUrl(url: string): string {
  let name = decodeURIComponent(url.split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() || url);
  name = name.replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[._-]+/g, " ").trim();
  return name || url;
}

function qualityFromUrl(url: string): string {
  const m = url.match(/(2160|1080|720|480|360)p?\b/i);
  return m ? m[1] + "p" : "";
}

function normalizeLinkList(base: string, list: any[]): LinkGroup[] {
  const out: LinkGroup[] = [];
  for (const group of list || []) {
    if (!group) continue;
    const entry: LinkGroup = { title: String(group.title || "Watch") };
    if (group.quality) entry.quality = String(group.quality);
    if (group.episodesLink) entry.episodesLink = abs(base, String(group.episodesLink));
    if (Array.isArray(group.directLinks)) {
      entry.directLinks = group.directLinks
        .filter((d: any) => d && d.link)
        .map((d: any) => ({
          title: String(d.title || titleFromUrl(String(d.link))),
          link: abs(base, String(d.link)),
          type: d.type === "series" ? "series" : "movie",
        }));
    }
    if (entry.episodesLink || (entry.directLinks && entry.directLinks.length)) out.push(entry);
  }
  return out;
}

export const getMeta = async function ({
  link,
  providerContext,
}: {
  link: string;
  providerContext: ProviderContext;
}): Promise<Info> {
  const base = await getBase(providerContext);
  const fullLink = abs(base, link);

  if (MEDIA_RE.test(fullLink)) {
    return {
      title: titleFromUrl(fullLink),
      image: fullLink.replace(MEDIA_RE, ".jpg"),
      synopsis: "From your local server.",
      imdbId: "",
      type: "movie",
      linkList: [
        {
          title: "Movie",
          quality: qualityFromUrl(fullLink),
          directLinks: [{ title: titleFromUrl(fullLink), link: fullLink, type: "movie" }],
        },
      ],
    };
  }

  try {
    const res = await providerContext.axios.get(
      `${base}/api/meta?link=${encodeURIComponent(link)}`,
      { headers: providerContext.commonHeaders, timeout: 15000 }
    );
    const data = res.data;
    if (data && typeof data === "object" && data.title) {
      return {
        title: String(data.title),
        image: abs(base, String(data.image || data.poster || "")),
        synopsis: String(data.synopsis || data.description || ""),
        imdbId: String(data.imdbId || ""),
        type: data.type === "series" ? "series" : "movie",
        linkList: normalizeLinkList(base, data.linkList || []),
      };
    }
  } catch (e) {
    // No JSON API: read the page itself below.
  }

  const res = await providerContext.axios.get(fullLink, {
    headers: providerContext.commonHeaders,
    timeout: 15000,
  });
  const html = typeof res.data === "string" ? res.data : "";
  const $ = providerContext.cheerio.load(html);
  const meta = (selector: string): string => String($(selector).attr("content") || "").trim();
  const title =
    meta("meta[property='og:title']") ||
    String($("h1").first().text() || "").trim() ||
    String($("title").first().text() || "").trim() ||
    titleFromUrl(fullLink);
  const image = abs(base, meta("meta[property='og:image']"));
  const synopsis = meta("meta[property='og:description']") || meta("meta[name='description']");
  const imdb = html.match(/tt\d{7,}/);

  const direct: { title: string; link: string; type: "movie" | "series" }[] = [];
  const seen = new Set<string>();
  const addMedia = (href: string, text: string) => {
    const mediaUrl = abs(base, href);
    if (!MEDIA_RE.test(mediaUrl) || seen.has(mediaUrl)) return;
    seen.add(mediaUrl);
    direct.push({ title: text || titleFromUrl(mediaUrl), link: mediaUrl, type: "movie" });
  };
  $("a[href]").each((_i: number, el: any) => {
    addMedia(String($(el).attr("href") || ""), String($(el).text() || "").trim());
  });
  $("video[src]").each((_i: number, el: any) => addMedia(String($(el).attr("src") || ""), ""));
  $("source[src]").each((_i: number, el: any) => addMedia(String($(el).attr("src") || ""), ""));

  const isSeries = direct.length > 1;
  if (isSeries) direct.forEach((d) => (d.type = "series"));
  return {
    title,
    image,
    synopsis,
    imdbId: imdb ? imdb[0] : "",
    type: isSeries ? "series" : "movie",
    linkList: direct.length
      ? [{ title: isSeries ? "Episodes" : "Movie", directLinks: direct }]
      : [{ title: "Watch", directLinks: [{ title, link: fullLink, type: "movie" }] }],
  };
};
