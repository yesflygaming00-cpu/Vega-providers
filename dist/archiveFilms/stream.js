// @vega-provider archiveFilms
// @vega-version 1.0
"use strict";
const BASE = "https://archive.org";
const VIDEO_RE = /\.(mp4|webm|ogv|mkv|mov)$/i;

const getStream = async function ({
  link,
  signal,
  providerContext,
  isDownload,
}   
               
               
                       
                                   
                       
 )                    {
  const identifier = link.startsWith("archive:") ? link.slice("archive:".length) : link;
  const res = await providerContext.axios.get(
    BASE + "/metadata/" + encodeURIComponent(identifier),
    { headers: providerContext.commonHeaders, signal, timeout: 20000 }
  );
  const files = (res.data && res.data.files) || [];
  const subtitles = files
    .filter((f     ) => /\.(srt|vtt)$/i.test(f.name || ""))
    .map((f     ) => ({
      title: String(f.name),
      language: "en",
      type: /\.vtt$/i.test(f.name) ? "text/vtt" : "application/x-subrip",
      uri: `${BASE}/download/${encodeURIComponent(identifier)}/${encodeURIComponent(f.name)}`,
    }));
  const streams           = files
    .filter((f     ) => VIDEO_RE.test(f.name || ""))
    .map((f     ) => ({
      server: "Internet Archive" + (f.format ? " · " + f.format : ""),
      link: `${BASE}/download/${encodeURIComponent(identifier)}/${encodeURIComponent(f.name)}`,
      type: (f.name.split(".").pop() || "mp4").toLowerCase(),
      quality: f.height ? String(f.height) : "",
      height: Number(f.height) || 0,
      size: Number(f.size) || 0,
    }))
    .sort((a     , b     ) => {
      // Phones play mp4 best; then highest resolution first.
      const aMp4 = a.type === "mp4" ? 1 : 0;
      const bMp4 = b.type === "mp4" ? 1 : 0;
      if (aMp4 !== bMp4) return bMp4 - aMp4;
      return b.height - a.height || b.size - a.size;
    })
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
