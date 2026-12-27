import { Post, ProviderContext } from "../types";

// Wikimedia Commons freely licensed videos, via the MediaWiki API.
// No account or key needed.

const API = "https://commons.wikimedia.org/w/api.php";
const VIDEO_RE = /\.(webm|ogv|mp4|mov)$/i;
const PAGE_SIZE = 24;

function apiUrl(params: Record<string, string>): string {
  const parts = Object.keys(params).map(
    (key) => encodeURIComponent(key) + "=" + encodeURIComponent(params[key])
  );
  return API + "?" + parts.join("&");
}

function cleanTitle(title: string): string {
  return title
    .replace(/^File:/, "")
    .replace(/\.(webm|ogv|mp4|mov)$/i, "")
    .replace(/_/g, " ")
    .trim();
}

function pagesToPosts(pages: any[]): Post[] {
  const posts: Post[] = [];
  for (const page of pages || []) {
    const info = page && page.imageinfo && page.imageinfo[0];
    if (!info || !info.url || !VIDEO_RE.test(info.url.split("?")[0])) continue;
    posts.push({
      title: cleanTitle(String(page.title || "")),
      link: "commons:" + page.title,
      image: String(info.thumburl || ""),
    });
  }
  return posts;
}

export const getPosts = async function ({
  filter,
  page,
  signal,
  providerContext,
}: {
  filter: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  // Category paging uses continuation tokens; fetching page*PAGE_SIZE and
  // slicing keeps this stateless for the first few pages.
  const wanted = Math.min((page || 1) * PAGE_SIZE, 200);
  const url = apiUrl({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "categorymembers",
    gcmtitle: "Category:" + (filter || "Videos"),
    gcmtype: "file",
    gcmlimit: String(wanted),
    prop: "imageinfo",
    iiprop: "url|mime|size",
    iiurlwidth: "400",
    origin: "*",
  });
  const res = await providerContext.axios.get(url, {
    headers: {
      ...providerContext.commonHeaders,
      "User-Agent": "FarhanVegaProviders/1.0 (personal Vega provider)",
    },
    signal,
    timeout: 20000,
  });
  const pages = (res.data && res.data.query && res.data.query.pages) || [];
  const posts = pagesToPosts(pages);
  return posts.slice(((page || 1) - 1) * PAGE_SIZE, (page || 1) * PAGE_SIZE);
};

export const getSearchPosts = async function ({
  searchQuery,
  page,
  signal,
  providerContext,
}: {
  searchQuery: string;
  page: number;
  providerValue: string;
  signal: AbortSignal;
  providerContext: ProviderContext;
}): Promise<Post[]> {
  const url = apiUrl({
    action: "query",
    format: "json",
    formatversion: "2",
    generator: "search",
    gsrnamespace: "6",
    gsrlimit: String(PAGE_SIZE),
    gsroffset: String(((page || 1) - 1) * PAGE_SIZE),
    gsrsearch: "filetype:video " + searchQuery,
    prop: "imageinfo",
    iiprop: "url|mime|size",
    iiurlwidth: "400",
    origin: "*",
  });
  const res = await providerContext.axios.get(url, {
    headers: {
      ...providerContext.commonHeaders,
      "User-Agent": "FarhanVegaProviders/1.0 (personal Vega provider)",
    },
    signal,
    timeout: 20000,
  });
  if (res.data && res.data.error) return []; // Commons search can be busy
  const pages = (res.data && res.data.query && res.data.query.pages) || [];
  return pagesToPosts(pages);
};
