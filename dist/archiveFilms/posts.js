// @vega-provider archiveFilms
// @vega-version 1.0
"use strict";
// Internet Archive public-domain films, via its public Advanced Search API.
// No account or key needed. Only public-domain-marked items are requested.

const BASE = "https://archive.org";

function searchUrl(query        , page        )         {
  const parts           = [];
  const add = (key        , value        ) =>
    parts.push(encodeURIComponent(key) + "=" + encodeURIComponent(value));
  add("q", query + " AND mediatype:(movies)");
  for (const field of ["identifier", "title", "year", "downloads"]) add("fl[]", field);
  add("sort[]", "downloads desc");
  add("rows", "24");
  add("page", String(page || 1));
  add("output", "json");
  return BASE + "/advancedsearch.php?" + parts.join("&");
}

async function fetchPosts(
  providerContext                 ,
  query        ,
  page        ,
  signal              
)                  {
  const res = await providerContext.axios.get(searchUrl(query, page), {
    headers: providerContext.commonHeaders,
    signal,
    timeout: 20000,
  });
  const docs = (res.data && res.data.response && res.data.response.docs) || [];
  return docs
    .filter((doc     ) => doc && doc.identifier)
    .map((doc     ) => ({
      title: String(doc.title || doc.identifier),
      link: "archive:" + doc.identifier,
      image: BASE + "/services/img/" + encodeURIComponent(doc.identifier),
      tag: doc.year ? String(doc.year) : undefined,
    }));
}

const getPosts = async function ({
  filter,
  page,
  signal,
  providerContext,
}   
                 
               
                        
                      
                                   
 )                  {
  const query = filter || "collection:(feature_films) AND licenseurl:*publicdomain*";
  return fetchPosts(providerContext, query, page, signal);
};

const getSearchPosts = async function ({
  searchQuery,
  page,
  signal,
  providerContext,
}   
                      
               
                        
                      
                                   
 )                  {
  const clean = searchQuery.replace(/["()]/g, " ").trim();
  const query = `title:(${clean}) AND licenseurl:*publicdomain*`;
  return fetchPosts(providerContext, query, page, signal);
};
exports.getPosts = getPosts;
exports.getSearchPosts = getSearchPosts;
