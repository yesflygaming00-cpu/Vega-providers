import { Post, ProviderContext } from "../types";

// NASA Image and Video Library (images-api.nasa.gov): public JSON API,
// no account or key needed.

const BASE = "https://images-api.nasa.gov";

function encodeUrl(url: string): string {
  return String(url || "")
    .replace(/^http:\/\//i, "https://")
    .replace(/ /g, "%20");
}

async function fetchPosts(
  providerContext: ProviderContext,
  query: string,
  page: number,
  signal?: AbortSignal
): Promise<Post[]> {
  const url =
    BASE +
    "/search?q=" +
    encodeURIComponent(query) +
    "&media_type=video&page_size=24&page=" +
    (page || 1);
  const res = await providerContext.axios.get(url, {
    headers: providerContext.commonHeaders,
    signal,
    timeout: 20000,
  });
  const items =
    (res.data && res.data.collection && res.data.collection.items) || [];
  const posts: Post[] = [];
  for (const item of items) {
    const data = item && item.data && item.data[0];
    if (!data || !data.nasa_id) continue;
    const links = item.links || [];
    const preview =
      links.find((l: any) => l.rel === "preview") ||
      links.find((l: any) => l.render === "image") ||
      {};
    posts.push({
      title: String(data.title || data.nasa_id),
      link: "nasa:" + data.nasa_id,
      image: encodeUrl(preview.href || ""),
      tag: data.date_created ? String(data.date_created).slice(0, 4) : undefined,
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
  return fetchPosts(providerContext, filter || "apollo", page, signal);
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
  return fetchPosts(providerContext, searchQuery, page, signal);
};
