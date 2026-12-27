// @vega-provider archiveFilms
// @vega-version 1.0
"use strict";
// Filters are Internet Archive search queries. Every row is restricted to
// items the Archive marks public domain (licenseurl:*publicdomain*), so
// this provider only surfaces freely licensed films.
const catalog = [
  { title: "Popular Feature Films", filter: "collection:(feature_films) AND licenseurl:*publicdomain*" },
  { title: "Prelinger Archives", filter: "collection:(prelinger) AND licenseurl:*publicdomain*" },
  { title: "Classic Cartoons", filter: "collection:(classic_cartoons) AND licenseurl:*publicdomain*" },
  { title: "Silent Films", filter: "collection:(silent_films) AND licenseurl:*publicdomain*" },
  { title: "Film Noir", filter: "subject:(film noir) AND licenseurl:*publicdomain*" },
  { title: "Charlie Chaplin", filter: "title:(chaplin) AND licenseurl:*publicdomain*" },
];

const genres = [
  { title: "Comedy", filter: "subject:(comedy) AND collection:(feature_films) AND licenseurl:*publicdomain*" },
  { title: "Horror", filter: "subject:(horror) AND collection:(feature_films) AND licenseurl:*publicdomain*" },
  { title: "Western", filter: "subject:(western) AND collection:(feature_films) AND licenseurl:*publicdomain*" },
  { title: "Sci-Fi", filter: "subject:(science fiction) AND collection:(feature_films) AND licenseurl:*publicdomain*" },
  { title: "Drama", filter: "subject:(drama) AND collection:(feature_films) AND licenseurl:*publicdomain*" },
  { title: "Animation", filter: "subject:(animation) AND licenseurl:*publicdomain*" },
];
exports.catalog = catalog;
exports.genres = genres;
