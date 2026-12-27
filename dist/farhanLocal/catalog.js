// @vega-provider farhanLocal
// @vega-version 1.0
"use strict";
const catalog = [
  { title: "All Media", filter: "all" },
  { title: "Movies", filter: "movie" },
  { title: "TV Shows", filter: "series" },
  { title: "Latest Added", filter: "latest" },
];

// Genre rows: the filter is sent to your server as-is. The bundled local
// server matches it against the top folder name (e.g. Videos/Action/...),
// so name your genre folders like these, or edit this list to match yours.
const genres = [
  { title: "Action", filter: "genre:Action" },
  { title: "Comedy", filter: "genre:Comedy" },
  { title: "Drama", filter: "genre:Drama" },
  { title: "Anime", filter: "genre:Anime" },
  { title: "Horror", filter: "genre:Horror" },
  { title: "Romance", filter: "genre:Romance" },
];
exports.catalog = catalog;
exports.genres = genres;
