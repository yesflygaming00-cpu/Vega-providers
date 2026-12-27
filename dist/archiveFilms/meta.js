// @vega-provider archiveFilms
// @vega-version 1.0
"use strict";
const BASE = "https://archive.org";

function identifierOf(link        )         {
  return link.startsWith("archive:") ? link.slice("archive:".length) : link;
}

function stripHtml(text        )         {
  return String(text || "")
    .replace(/<[^>]*>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

const getMeta = async function ({
  link,
  providerContext,
}   
               
                                   
 )                {
  const identifier = identifierOf(link);
  const res = await providerContext.axios.get(
    BASE + "/metadata/" + encodeURIComponent(identifier),
    { headers: providerContext.commonHeaders, timeout: 20000 }
  );
  const meta = (res.data && res.data.metadata) || {};
  const title = String(meta.title || identifier);
  const year = meta.year || meta.date ? String(meta.year || meta.date).slice(0, 4) : "";
  return {
    title: year ? `${title} (${year})` : title,
    image: BASE + "/services/img/" + encodeURIComponent(identifier),
    synopsis: stripHtml(meta.description || "Public-domain film from the Internet Archive."),
    imdbId: "",
    type: "movie",
    linkList: [
      {
        title: "Movie",
        directLinks: [{ title, link: "archive:" + identifier, type: "movie" }],
      },
    ],
  };
};
exports.getMeta = getMeta;
