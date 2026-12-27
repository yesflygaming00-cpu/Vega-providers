// @vega-provider commonsVideos
// @vega-version 1.0
"use strict";
const API = "https://commons.wikimedia.org/w/api.php";

const getStream = async function ({
  link,
  signal,
  providerContext,
  isDownload,
}   
               
               
                       
                                   
                       
 )                    {
  const fileTitle = link.startsWith("commons:")
    ? link.slice("commons:".length)
    : link;
  const params                         = {
    action: "query",
    format: "json",
    formatversion: "2",
    titles: fileTitle,
    prop: "imageinfo|videoinfo",
    iiprop: "url|size|mime",
    viprop: "derivatives",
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
    signal,
    timeout: 20000,
  });
  const pages = (res.data && res.data.query && res.data.query.pages) || [];
  const page = pages[0] || {};
  const info = (page.imageinfo && page.imageinfo[0]) || {};
  const videoinfo = (page.videoinfo && page.videoinfo[0]) || {};
  const derivatives = videoinfo.derivatives || [];

  const candidates        = [];
  for (const d of derivatives) {
    if (!d || !d.src) continue;
    const src = String(d.src).startsWith("//") ? "https:" + d.src : String(d.src);
    candidates.push({
      server: "Wikimedia Commons",
      link: src,
      type: (src.split("?")[0].split(".").pop() || "webm").toLowerCase(),
      quality: d.height ? String(d.height) : "",
      height: Number(d.height) || 0,
    });
  }
  if (info.url) {
    const original = String(info.url).split("?")[0];
    if (!candidates.some((c) => c.link.split("?")[0] === original)) {
      candidates.push({
        server: "Wikimedia Commons · original",
        link: original,
        type: (original.split(".").pop() || "webm").toLowerCase(),
        quality: info.height ? String(info.height) : "",
        height: Number(info.height) || 0,
      });
    }
  }
  // MP4 derivatives play on the widest range of phones, then resolution.
  candidates.sort((a, b) => {
    const aMp4 = a.type === "mp4" ? 1 : 0;
    const bMp4 = b.type === "mp4" ? 1 : 0;
    if (aMp4 !== bMp4) return bMp4 - aMp4;
    return b.height - a.height;
  });
  return candidates.map((c) => ({
    server: c.server,
    link: c.link,
    type: c.type,
    quality: c.quality,
  }))            ;
};
exports.getStream = getStream;
