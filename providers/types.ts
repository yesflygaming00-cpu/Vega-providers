// Minimal local copies of the shapes the Vega sandbox passes in and expects
// back, so this package type-checks on its own. Only the fields this
// provider uses are declared.
export interface Post {
  title: string;
  link: string;
  image: string;
  provider?: string;
  tag?: string;
}

export interface Stream {
  server: string;
  link: string;
  type: string;
  quality?: string;
  subtitles?: { title: string; language: string; type: string; uri: string }[];
}

export interface EpisodeLink {
  title: string;
  link: string;
  image?: string;
}

export interface LinkGroup {
  title: string;
  quality?: string;
  episodesLink?: string;
  directLinks?: { title: string; link: string; type?: "movie" | "series" }[];
}

export interface Info {
  title: string;
  image: string;
  synopsis: string;
  imdbId: string;
  type: string;
  linkList: LinkGroup[];
}

export interface SettingsField {
  key: string;
  type: "text" | "toggle" | "select" | "multiselect" | "number";
  label: string;
  description?: string;
  placeholder?: string;
  options?: { label: string; value: string }[];
  defaultValue?: string | boolean | number | string[];
  min?: number;
  max?: number;
}

export interface ProviderContext {
  axios: {
    get: (url: string, config?: any) => Promise<{ data: any; headers?: any }>;
  };
  cheerio: any;
  commonHeaders: Record<string, string>;
  kvStore: {
    get: <T = unknown>(key: string) => Promise<T | undefined>;
    set: (key: string, value: unknown) => Promise<void>;
  };
}
