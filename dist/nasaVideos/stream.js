// @vega-provider nasaVideos
// @vega-version 1.0
"use strict";
const BASE = "https://images-api.nasa.gov";

// NASA rendition names, best first for a phone on home Wi-Fi. The original
// can be huge, so "large" is offered first and original stays available.
const RANK                         = {
  large: 60,
  orig: 50,
  medium: 40,
  small: 30,
  mobile: 20,
  preview: 10,
};
const QUALITY                         = {
  orig: "1080",
  large: "720",
  medium: "480",
  small: "360",
  mobile: "360",
  preview: "240",
};

function encodeUrl(url        )         {
  return String(url || "")
    .replace(/^http:\/\//i, "https://")
    .replace(/ /g, "%20");
}

const getStream = async function ({
  link,
  signal,
  providerContext,
  isDownload,
}   
               
               
                       
                                   
                       
 )                    {
  const nasaId = link.startsWith("nasa:") ? link.slice("nasa:".length) : link;
  const res = await providerContext.axios.get(
    BASE + "/asset/" + encodeURIComponent(nasaId),
    { headers: providerContext.commonHeaders, signal, timeout: 20000 }
  );
  const items =
    (res.data && res.data.collection && res.data.collection.items) || [];
  const hrefs = items.map((i     ) => String(i.href || "")).filter(Boolean);
  const subtitles = hrefs
    .filter((href        ) => /\.(srt|vtt)$/i.test(href))
    .map((href        ) => ({
      title: "Captions",
      language: "en",
      type: /\.vtt$/i.test(href) ? "text/vtt" : "application/x-subrip",
      uri: encodeUrl(href),
    }));
  const streams = hrefs
    .filter((href        ) => /\.(mp4|mov|webm)$/i.test(href))
    .map((href        ) => {
      const match = href.match(/~(\w+)\.(mp4|mov|webm)$/i);
      const rendition = match ? match[1].toLowerCase() : "orig";
      return {
        server: "NASA · " + rendition,
        link: encodeUrl(href),
        type: (href.split(".").pop() || "mp4").toLowerCase(),
        quality: QUALITY[rendition] || "",
        rank: (RANK[rendition] || 0) + (isDownload && rendition === "orig" ? 100 : 0),
      };
    })
    .sort((a     , b     ) => b.rank - a.rank)
    .map((s     ) => ({
      server: s.server,
      link: s.link,
      type: s.type,
      quality: s.quality,
      subtitles: subtitles.length ? subtitles : undefined,
    }));
  return streams;
};
exports.getStream = getStream;
