import { unified } from "@astrojs/markdown-remark";
import { defineConfig } from "astro/config";
import sitemap from "@astrojs/sitemap";
import starlight from "@astrojs/starlight";

import { sidebar } from "./src/generated/docs-sidebar.mjs";
import { rehypeBaseLinks } from "./src/lib/rehype-base-links.mjs";

const rawBase = process.env.BASE_PATH ?? "/";
const base = rawBase === "/" ? "/" : `/${rawBase.replace(/^\/|\/$/g, "")}`;
const site = (process.env.SITE_URL ?? "https://www.vizier.rs").replace(/\/$/, "");
const origin = new URL(site).origin;
const ogImage = `${origin}${base === "/" ? "" : base}/og.png`;

export default defineConfig({
  site,
  base,
  trailingSlash: "always",
  integrations: [
    starlight({
      title: "Vizier",
      description: "Your own inner circle.",
      favicon: "/favicon.svg",
      components: {
        SiteTitle: "./src/components/site/DocsSiteTitle.astro",
        ThemeSelect: "./src/components/site/ThemeToggle.astro",
      },
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/vizier-lab/vizier",
        },
      ],
      sidebar,
      customCss: ["./src/styles/docs.css"],
      editLink: {
        baseUrl: "https://github.com/vizier-lab/vizier/edit/master/docs/src/",
      },
      lastUpdated: false,
      credits: false,
      disable404Route: true,
      head: [
        {
          tag: "meta",
          attrs: { property: "og:image", content: ogImage },
        },
        {
          tag: "meta",
          attrs: { name: "twitter:card", content: "summary_large_image" },
        },
        {
          tag: "meta",
          attrs: { name: "twitter:image", content: ogImage },
        },
      ],
    }),
    sitemap(),
  ],
  markdown: {
    shikiConfig: { themes: { light: "github-light", dark: "github-dark" } },
    processor: unified({
      rehypePlugins: [[rehypeBaseLinks, { base }]],
    }),
  },
  vite: {
    server: {
      fs: { allow: [".."] },
    },
  },
});
