// @vega-provider commonsVideos
// @vega-version 1.0
"use strict";
// Filters are Wikimedia Commons category names. Commons media is freely
// licensed (public domain or Creative Commons); each item page shows its
// license and author.
const catalog = [
  { title: "All Videos", filter: "Videos" },
  { title: "Animals", filter: "Videos of animals" },
  { title: "Nature", filter: "Videos of nature" },
  { title: "Cities", filter: "Videos of cities" },
  { title: "Trains", filter: "Videos of trains" },
  { title: "Underwater", filter: "Underwater videos" },
];

const genres = [
  { title: "Animals", filter: "Videos of animals" },
  { title: "Nature", filter: "Videos of nature" },
  { title: "Cities", filter: "Videos of cities" },
  { title: "Trains", filter: "Videos of trains" },
  { title: "Underwater", filter: "Underwater videos" },
];
exports.catalog = catalog;
exports.genres = genres;
