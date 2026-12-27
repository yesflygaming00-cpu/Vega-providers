// @vega-provider farhanLocal
// @vega-version 1.0
"use strict";
const getSettingsSchema = async function ({
  providerContext,
}   
                                   
 )                           {
  return [
    {
      key: "baseUrl",
      type: "text",
      label: "Local Server Base URL",
      description:
        "Address of your own server, e.g. http://192.168.1.20:8000. " +
        "example.com is only a placeholder and has no media on it.",
      placeholder: "http://192.168.1.20:8000",
      defaultValue: "https://example.com",
    },
    {
      key: "preferredQuality",
      type: "select",
      label: "Preferred Quality",
      description: "Shown first when your server offers more than one quality",
      options: [
        { label: "Auto (best available)", value: "auto" },
        { label: "1080p", value: "1080" },
        { label: "720p", value: "720" },
        { label: "480p", value: "480" },
      ],
      defaultValue: "auto",
    },
  ];
};
exports.getSettingsSchema = getSettingsSchema;
