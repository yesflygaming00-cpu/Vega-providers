// @vega-provider nasaVideos
// @vega-version 1.0
"use strict";
// Filters are search terms for NASA's public Image and Video Library API.
// NASA media is generally not copyrighted, so it is free to watch and share.
const catalog = [
  { title: "Apollo Missions", filter: "apollo" },
  { title: "Mars", filter: "mars rover" },
  { title: "Earth From Space", filter: "earth from space" },
  { title: "Space Station", filter: "international space station" },
  { title: "Moon Landing", filter: "moon landing" },
  { title: "Rocket Launches", filter: "rocket launch" },
];

const genres = [
  { title: "Astronauts", filter: "astronaut" },
  { title: "Telescope", filter: "telescope" },
  { title: "Solar System", filter: "solar system" },
  { title: "Spacewalk", filter: "spacewalk" },
  { title: "Artemis", filter: "artemis" },
  { title: "Black Holes", filter: "black hole" },
];
exports.catalog = catalog;
exports.genres = genres;
