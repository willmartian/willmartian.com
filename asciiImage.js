// @ts-check

import fs from "fs/promises";
import path from "path";
import sharp from "sharp";

/** Light to dense. A dense character is ink: dark on the light theme,
    bright on the dark one, so each theme gets its own rendering. */
const RAMP = " .:-=+*#%@";

/** A grid cell is 1ch wide (0.6em in IBM Plex Mono) and one row tall
    (1.5em), so it's 2.5 times taller than it is wide. */
const CELL_ASPECT = 1.5 / 0.6;

/** Widths to render, in columns. The content column is at most 80ch, and
    site.css shows the widest that fits; its container queries list the
    same widths, so keep the two in step. */
const WIDTHS = [80, 70, 60, 50, 40, 30, 20];

/**
 * An image laid over an ASCII rendering of itself, which shows until the
 * image loads. The rendering is at the page's own type size, so every
 * character sits on the text grid; it comes in several widths so one fits
 * the column at any screen size. The image is cropped to fill whichever
 * shows.
 *
 * @param {string} src Site-relative path, e.g. /files/photo.jpeg
 * @param {string} alt
 */
export async function asciiImage(src, alt) {
  const file = await fs.readFile(path.join("src", src));
  const { width = 1, height = 1 } = await sharp(file).metadata();

  const sizes = await Promise.all(
    WIDTHS.map(async (columns) => {
      const rows = Math.max(1, Math.round((columns * height) / width / CELL_ASPECT));
      const { data } = await sharp(file)
        .resize(columns, rows, { fit: "fill" })
        .greyscale()
        .normalise()
        .raw()
        .toBuffer({ resolveWithObject: true });
      return { columns, rows, data };
    })
  );

  /* The characters are coloured from a tiny copy of the image, one pixel
     per character at the widest size. site.css stretches it behind each
     rendering and clips it to the text, so one copy fits every width. */
  const colors = await sharp(file)
    .resize(sizes[0].columns, sizes[0].rows, { fit: "fill" })
    .png()
    .toBuffer();

  /** @param {(luminance: number) => number} ink 0 (none) to 1 (dense) */
  const render = (ink) =>
    sizes
      .map(({ columns, rows, data }) => {
        const lines = [];
        for (let y = 0; y < rows; y++) {
          let line = "";
          for (let x = 0; x < columns; x++) {
            line += RAMP[Math.round(ink(data[y * columns + x] / 255) * (RAMP.length - 1))];
          }
          lines.push(line.trimEnd());
        }
        return `<pre data-columns="${columns}" style="--columns: ${columns}; --rows: ${rows}">${lines.join("\n")}</pre>`;
      })
      .join("\n");

  return `<div class="ascii-image">
<div class="ascii-image-frame" style="--ascii-colors: url(data:image/png;base64,${colors.toString("base64")})">
<div aria-hidden="true" data-theme-only="light">
${render((l) => 1 - l)}
</div>
<div aria-hidden="true" data-theme-only="dark">
${render((l) => l)}
</div>
<img src="${src}" alt="${alt.replace(/"/g, "&quot;")}" width="${width}" height="${height}" loading="lazy">
</div>
</div>`;
}
