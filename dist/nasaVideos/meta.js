// @vega-provider nasaVideos
// @vega-version 1.0
"use strict";
const BASE = "https://images-api.nasa.gov";

function nasaIdOf(link        )         {
  return link.startsWith("nasa:") ? link.slice("nasa:".length) : link;
}

function encodeUrl(url        )         {
  return String(url || "")
    .replace(/^http:\/\//i, "https://")
    .replace(/ /g, "%20");
}

const getMeta = async function ({
  link,
  providerContext,
}   
               
                                   
 )                {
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
    links.find((l     ) => l.rel === "preview") ||
    links.find((l     ) => l.render === "image") ||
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
exports.getMeta = getMeta;
