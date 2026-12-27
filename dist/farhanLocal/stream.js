// @vega-provider farhanLocal
// @vega-version 1.0
"use strict";
// Playable sources for one item. Order:
//  1. Direct video file link -> itself (mp4/mkv/webm/m3u8/...).
//  2. JSON API: GET {base}/api/stream?link=.. returning an array
//     (or { streams: [...] }) of { server, link, type, quality }.
//  3. Any HTML page: video files linked or embedded on the page, plus
//     .vtt/.srt subtitles found next to them.

const DEFAULT_BASE = "https://example.com";
const MEDIA_RE = /\.(mp4|mkv|webm|mov|m4v|avi|ts|m3u8)(\?|#|$)/i;

async function getBase(providerContext                 )                  {
  let base = "";
  try {
    base = (await providerContext.kvStore.get        ("baseUrl")) || "";
  } catch (e) {
    base = "";
  }
  base = (base || DEFAULT_BASE).trim().replace(/\/+$/, "");
  if (!/^https?:\/\//i.test(base)) base = "http://" + base;
  return base;
}

function abs(base        , url        )         {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith("//")) return "http:" + url;
  return base + (url.startsWith("/") ? url : "/" + url);
}

function streamType(url        )         {
  if (/\.m3u8(\?|#|$)/i.test(url)) return "m3u8";
  if (/\.mp4(\?|#|$)/i.test(url)) return "mp4";
  if (/\.mkv(\?|#|$)/i.test(url)) return "mkv";
  if (/\.webm(\?|#|$)/i.test(url)) return "webm";
  return "mp4";
}

function qualityFromUrl(url        )         {
  const m = url.match(/(2160|1080|720|480|360)p?\b/i);
  return m ? m[1] : "";
}

function sortStreams(streams          , preferred        , isDownload          )           {
  const score = (s        )         => {
    let n = parseInt(String(s.quality || "0"), 10) || 0;
    if (preferred && preferred !== "auto" && String(s.quality) === preferred) n += 10000;
    if (isDownload && s.type === "mp4") n += 5000; // direct file downloads cleanly
    if (!isDownload && s.type === "m3u8") n += 5000; // HLS streams smoothest
    return n;
  };
  return streams.sort((a, b) => score(b) - score(a));
}

const getStream = async function ({
  link,
  signal,
  providerContext,
  isDownload,
}   
               
               
                       
                                   
                       
 )                    {
  const base = await getBase(providerContext);
  const fullLink = abs(base, link);
  let preferred = "auto";
  try {
    preferred = (await providerContext.kvStore.get        ("preferredQuality")) || "auto";
  } catch (e) {
    preferred = "auto";
  }

  if (MEDIA_RE.test(fullLink)) {
    return [
      {
        server: "Local Server",
        link: fullLink,
        type: streamType(fullLink),
        quality: qualityFromUrl(fullLink),
      },
    ];
  }

  try {
    const res = await providerContext.axios.get(
      `${base}/api/stream?link=${encodeURIComponent(link)}`,
      { headers: providerContext.commonHeaders, signal, timeout: 15000 }
    );
    const items = Array.isArray(res.data) ? res.data : res.data && res.data.streams;
    if (Array.isArray(items) && items.length) {
      const streams           = items
        .filter((s     ) => s && (s.link || s.url))
        .map((s     ) => {
          const url = abs(base, String(s.link || s.url));
          return {
            server: String(s.server || "Local Server"),
            link: url,
            type: String(s.type || streamType(url)),
            quality: String(s.quality || qualityFromUrl(url)),
            subtitles: Array.isArray(s.subtitles) ? s.subtitles : undefined,
          };
        });
      if (streams.length) return sortStreams(streams, preferred, isDownload);
    }
  } catch (e) {
    // No JSON API: read the page itself below.
  }

  const res = await providerContext.axios.get(fullLink, {
    headers: providerContext.commonHeaders,
    signal,
    timeout: 15000,
  });
  const html = typeof res.data === "string" ? res.data : "";
  const urls = new Set        ();
  const subtitles                                                                   = [];
  const urlRe = /https?:\/\/[^\s"'<>\\]+|\/[^\s"'<>\\]+/g;
  let m                        ;
  while ((m = urlRe.exec(html)) !== null) {
    const candidate = abs(base, m[0].replace(/&amp;/g, "&"));
    if (MEDIA_RE.test(candidate)) urls.add(candidate);
    if (/\.(vtt|srt)(\?|#|$)/i.test(candidate)) {
      subtitles.push({
        title: candidate.split("/").pop() || "Subtitles",
        language: "en",
        type: /\.vtt/i.test(candidate) ? "text/vtt" : "application/x-subrip",
        uri: candidate,
      });
    }
  }
  const streams           = Array.from(urls).map((url) => ({
    server: "Local Server",
    link: url,
    type: streamType(url),
    quality: qualityFromUrl(url),
    subtitles: subtitles.length ? subtitles : undefined,
  }));
  return sortStreams(streams, preferred, isDownload);
};
exports.getStream = getStream;
