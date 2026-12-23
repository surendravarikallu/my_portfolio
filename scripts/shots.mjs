// Converts screenshots/<project>/* into web-ready images and writes content/shots.json.
import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const projects = ["skillnox", "skillnox-ai", "kitaghire"];
const manifest = {};

for (const project of projects) {
  const source = path.join("screenshots", project);
  const target = path.join("public", "work", project);
  const files = (await readdir(source).catch(() => []))
    .filter((file) => /\.(png|jpe?g|webp)$/i.test(file))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));

  await rm(target, { recursive: true, force: true });
  await mkdir(target, { recursive: true });
  manifest[project] = [];

  for (const [index, file] of files.entries()) {
    const name = `${String(index + 1).padStart(2, "0")}.webp`;
    // Re-encoding also strips metadata such as location.
    const info = await sharp(path.join(source, file))
      .rotate()
      .resize({ width: 1920, withoutEnlargement: true })
      .webp({ quality: 84 })
      .toFile(path.join(target, name));
    const words = path.parse(file).name.replace(/^\d+[\s_-]*/, "").replace(/[_-]+/g, " ").trim();
    manifest[project].push({
      src: `/work/${project}/${name}`,
      width: info.width,
      height: info.height,
      caption: words ? words[0].toUpperCase() + words.slice(1) : "",
    });
  }
  console.log(`${project}: ${files.length} screenshot(s)`);
}

await writeFile(path.join("content", "shots.json"), JSON.stringify(manifest, null, 2) + "\n");
