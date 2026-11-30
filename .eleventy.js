// @ts-check

import fs from "fs";
import path from "path";
import syntaxHighlight from "@11ty/eleventy-plugin-syntaxhighlight";
import pluginRss from "@11ty/eleventy-plugin-rss";
import { asciiImage } from "./asciiImage.js";

/** @param {import("@11ty/eleventy").UserConfig} eleventyConfig */
export default function (eleventyConfig) {
  /** The 404 page is the "404" poem itself, served verbatim at /404.html.
      Eleventy gives a page one permalink, so copy the built poem into place. */
  eleventyConfig.on("eleventy.after", async ({ dir }) => {
    const poem = path.join(dir.output, "poems", "404", "index.html");
    if (fs.existsSync(poem)) {
      fs.copyFileSync(poem, path.join(dir.output, "404.html"));
    }
  });

  eleventyConfig.addPassthroughCopy("./src/favicon.svg");
  eleventyConfig.addPassthroughCopy("./src/files");
  eleventyConfig.addPassthroughCopy("./src/robots.txt");
  eleventyConfig.addPassthroughCopy({ "node_modules/md.css/src": "css/md" });
  eleventyConfig.addPassthroughCopy("./src/css/site.css");

  eleventyConfig.addShortcode("asciiImage", asciiImage);

  eleventyConfig.addShortcode("year", () => `${new Date().getFullYear()}`);

  /** 2026-02-17 — for <time datetime> */
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));

  /** 2026.02.17 — the index reads as a revision history, so dates are fixed-width. */
  eleventyConfig.addFilter("revDate", (d) =>
    new Date(d).toISOString().slice(0, 10).replace(/-/g, ".")
  );

  /** Reading time, derived from the rendered post body. */
  eleventyConfig.addFilter("readingTime", (content) => {
    const words = String(content).replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
    return `${Math.max(1, Math.round(words / 220))} min read`;
  });

  /** Posts and poems, interleaved by date, for the homepage's single timeline. */
  eleventyConfig.addCollection("writing", (collectionApi) =>
    [...collectionApi.getFilteredByTag("posts"), ...collectionApi.getFilteredByTag("poems")].sort(
      (a, b) => a.date - b.date
    )
  );

  eleventyConfig.addPlugin(syntaxHighlight);
  eleventyConfig.addPlugin(pluginRss);

  eleventyConfig.setDataDeepMerge(true);

  return {
    passthroughFileCopy: true,
    markdownTemplateEngine: "njk",
    dir: {
      input: "src",
    },
  };
};