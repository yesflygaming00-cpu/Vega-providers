import { Info, ProviderContext } from "../types";

const BASE = "https://images-api.nasa.gov";

function nasaIdOf(link: string): string {
  return link.startsWith("nasa:") ? link.slice("nasa:".length) : link;
}

function encodeUrl(url: string): string {
  return String(url || "")
    .replace(/^http:\/\//i, "https://")
    .replace(/ /g, "%20");
}

export const getMeta = async function ({
  link,
  providerContext,
}: {
  link: string;
  providerContext: ProviderContext;
}): Promise<Info> {
  const nasaId = nasaIdOf(link);
  const url =
    BASE + "/search?nasa_id=" + encodeURIComponent(nasaId) + "&media_type=video";
  const res = await providerContext.axios.get(url, {
    headers: providerContext.commonHeaders,
    timeout: 20000,
  });
  const items =
    (res.data && res.data.collection && res.data.collection.items) || [];
  const item = items[0] || {};
  const data = (item.data && item.data[0]) || {};
  const links = item.links || [];
  const preview =
    links.find((l: any) => l.rel === "preview") ||
    links.find((l: any) => l.render === "image") ||
    {};
  const title = String(data.title || nasaId);
  return {
    title,
    image: encodeUrl(preview.href || ""),
    synopsis: String(data.description || "Video from NASA's Image and Video Library."),
    imdbId: "",
    type: "movie",
    linkList: [
      {
        title: "Video",
        directLinks: [{ title, link: "nasa:" + nasaId, type: "movie" }],
      },
    ],
  };
};
