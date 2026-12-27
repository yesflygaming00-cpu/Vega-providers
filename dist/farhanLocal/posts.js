// @vega-provider farhanLocal
// @vega-version 1.0
"use strict";
// Farhan Local Server provider.
// Works with two kinds of server, in this order:
//  1. A JSON API:  GET {base}/api/posts?filter=..&page=..  and
//                  GET {base}/api/search?q=..&page=..
//     returning an array (or { posts: [...] }) of { title, link, image }.
//     The bundled farhan_local_server.py speaks exactly this.
//  2. A plain folder listing page (e.g. `python -m http.server`): video
//     files and sub-folders on the page become posts.
// The base URL is changeable in the provider settings inside Vega.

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
  if (/^https?:\/\//i.test(url) || url.startsWith("series:")) return url;
  if (url.startsWith("//")) return "http:" + url;
  return base + (url.startsWith("/") ? url : "/" + url);
}

function titleFromUrl(url        )         {
  let name = decodeURIComponent(url.split(/[?#]/)[0].replace(/\/+$/, "").split("/").pop() || url);
  name = name.replace(/\.[a-z0-9]{2,4}$/i, "").replace(/[._-]+/g, " ").trim();
  return name || url;
}

function normalizePosts(base        , items       )         {
  const out         = [];
  for (const item of items || []) {
    if (!item || !(item.link || item.url)) continue;
    const link = abs(base, String(item.link || item.url));
    out.push({
      title: String(item.title || item.name || titleFromUrl(link)),
      link,
      image: abs(base, String(item.image || item.poster || "")),
      tag: item.tag ? String(item.tag) : undefined,
    });
  }
  return out;
}

async function fetchJson(providerContext                 , url        , signal              )               {
  const res = await providerContext.axios.get(url, {
    headers: providerContext.commonHeaders,
    signal,
    timeout: 15000,
  });
  return res.data;
}

async function listFromHtml(
  providerContext                 ,
  base        ,
  pageUrl        ,
  signal              
)                  {
  const res = await providerContext.axios.get(pageUrl, {
    headers: providerContext.commonHeaders,
    signal,
    timeout: 15000,
  });
  const html = typeof res.data === "string" ? res.data : "";
  if (!html) return [];
  const $ = providerContext.cheerio.load(html);
  const posts         = [];
  const seen = new Set        ();
  $("a[href]").each((_i        , el     ) => {
    const href = String($(el).attr("href") || "");
    if (!href || href.startsWith("#") || href.startsWith("?") || href === "../") return;
    const link = abs(base, href.startsWith("/") || /^https?:/i.test(href) ? href : pageUrl.replace(/\/?$/, "/") + href);
    if (seen.has(link)) return;
    const isFolder = href.endsWith("/");
    if (!isFolder && !MEDIA_RE.test(href)) return;
    seen.add(link);
    const text = String($(el).text() || "").trim();
    posts.push({
      title: text && text.length > 1 ? text.replace(/\/$/, "") : titleFromUrl(link),
      link,
      image: isFolder ? link + "poster.jpg" : link.replace(MEDIA_RE, ".jpg"),
      tag: isFolder ? "Folder" : undefined,
    });
  });
  return posts;
}

const getPosts = async function ({
  filter,
  page,
  signal,
  providerContext,
}   
                 
               
                        
                      
                                   
 )                  {
  const base = await getBase(providerContext);
  try {
    const data = await fetchJson(
      providerContext,
      `${base}/api/posts?filter=${encodeURIComponent(filter || "all")}&page=${page || 1}`,
      signal
    );
    const items = Array.isArray(data) ? data : data && data.posts;
    if (Array.isArray(items)) return normalizePosts(base, items);
  } catch (e) {
    // No JSON API on this server: fall through to the folder listing.
  }
  if ((page || 1) > 1) return []; // a listing page has no page 2
  const path = filter && filter.startsWith("/") ? filter : "/";
  return listFromHtml(providerContext, base, base + path, signal);
};

const getSearchPosts = async function ({
  searchQuery,
  page,
  signal,
  providerContext,
}   
                      
               
                        
                      
                                   
 )                  {
  const base = await getBase(providerContext);
  try {
    const data = await fetchJson(
      providerContext,
      `${base}/api/search?q=${encodeURIComponent(searchQuery)}&page=${page || 1}`,
      signal
    );
    const items = Array.isArray(data) ? data : data && data.posts;
    if (Array.isArray(items)) return normalizePosts(base, items);
  } catch (e) {
    // Fall through to searching the root listing.
  }
  if ((page || 1) > 1) return [];
  const all = await listFromHtml(providerContext, base, base + "/", signal);
  const q = searchQuery.toLowerCase();
  return all.filter((p) => p.title.toLowerCase().includes(q));
};
exports.getPosts = getPosts;
exports.getSearchPosts = getSearchPosts;
