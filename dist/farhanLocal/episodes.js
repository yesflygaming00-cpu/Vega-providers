// @vega-provider farhanLocal
// @vega-version 1.0
"use strict";
// Episode list for a series/season link. Order:
//  1. JSON API: GET {base}/api/episodes?url=.. returning an array
//     (or { episodes: [...] }) of { title, link, image }.
//  2. Any HTML listing page: every video file linked on it, in page order.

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

function titleFromUrl(url        )         {
  let name = decodeURIComponent(url.split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() || url);
  name = name.replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[._-]+/g, " ").trim();
  return name || url;
}

const getEpisodes = async function ({
  url,
  providerContext,
}   
              
                                   
 )                         {
  const base = await getBase(providerContext);

  try {
    const res = await providerContext.axios.get(
      `${base}/api/episodes?url=${encodeURIComponent(url)}`,
      { headers: providerContext.commonHeaders, timeout: 15000 }
    );
    const items = Array.isArray(res.data) ? res.data : res.data && res.data.episodes;
    if (Array.isArray(items) && items.length) {
      return items
        .filter((e     ) => e && (e.link || e.url))
        .map((e     ) => ({
          title: String(e.title || titleFromUrl(String(e.link || e.url))),
          link: abs(base, String(e.link || e.url)),
          image: e.image ? abs(base, String(e.image)) : undefined,
        }));
    }
  } catch (err) {
    // No JSON API: read the listing page below.
  }

  const pageUrl = abs(base, url);
  const res = await providerContext.axios.get(pageUrl, {
    headers: providerContext.commonHeaders,
    timeout: 15000,
  });
  const html = typeof res.data === "string" ? res.data : "";
  const $ = providerContext.cheerio.load(html);
  const episodes                = [];
  const seen = new Set        ();
  $("a[href]").each((_i        , el     ) => {
    const href = String($(el).attr("href") || "");
    const link = abs(base, href.startsWith("/") || /^https?:/i.test(href) ? href : pageUrl.replace(/\/?$/, "/") + href);
    if (!MEDIA_RE.test(link) || seen.has(link)) return;
    seen.add(link);
    const text = String($(el).text() || "").trim();
    episodes.push({ title: text || titleFromUrl(link), link });
  });
  return episodes;
};
exports.getEpisodes = getEpisodes;
