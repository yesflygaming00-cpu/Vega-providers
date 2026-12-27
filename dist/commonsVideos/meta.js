// @vega-provider commonsVideos
// @vega-version 1.0
"use strict";
const API = "https://commons.wikimedia.org/w/api.php";

function titleOf(link        )         {
  return link.startsWith("commons:") ? link.slice("commons:".length) : link;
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
  const fileTitle = titleOf(link);
  const params                         = {
    action: "query",
    format: "json",
    formatversion: "2",
    titles: fileTitle,
    prop: "imageinfo",
    iiprop: "url|size|mime|extmetadata",
    iiurlwidth: "800",
    origin: "*",
  };
  const url =
    API +
    "?" +
    Object.keys(params)
      .map((key) => encodeURIComponent(key) + "=" + encodeURIComponent(params[key]))
      .join("&");
  const res = await providerContext.axios.get(url, {
    headers: {
      ...providerContext.commonHeaders,
      "User-Agent": "FarhanVegaProviders/1.0 (personal Vega provider)",
    },
    timeout: 20000,
  });
  const pages = (res.data && res.data.query && res.data.query.pages) || [];
  const page = pages[0] || {};
  const info = (page.imageinfo && page.imageinfo[0]) || {};
  const ext = info.extmetadata || {};
  const title = fileTitle
    .replace(/^File:/, "")
    .replace(/\.(webm|ogv|mp4|mov)$/i, "")
    .replace(/_/g, " ")
    .trim();
  const description = stripHtml(
    (ext.ImageDescription && ext.ImageDescription.value) || ""
  );
  const license = stripHtml((ext.LicenseShortName && ext.LicenseShortName.value) || "");
  const artist = stripHtml((ext.Artist && ext.Artist.value) || "");
  const credit = [license, artist].filter(Boolean).join(" · ");
  return {
    title,
    image: String(info.thumburl || ""),
    synopsis: [description, credit ? "License: " + credit : ""]
      .filter(Boolean)
      .join("\n\n") || "Freely licensed video from Wikimedia Commons.",
    imdbId: "",
    type: "movie",
    linkList: [
      {
        title: "Video",
        directLinks: [{ title, link: "commons:" + fileTitle, type: "movie" }],
      },
    ],
  };
};
exports.getMeta = getMeta;
