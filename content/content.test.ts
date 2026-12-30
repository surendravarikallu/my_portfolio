import { existsSync, readdirSync } from "node:fs";
import path from "node:path";
import { clips } from "./clips";
import { mainCredentials, otherCredentials } from "./credentials";
import { awards, contact } from "./profile";
import { caseStudies, otherProjects } from "./projects";
import shots from "./shots.json";

const inPublic = (file: string) => existsSync(path.join(process.cwd(), "public", file));

describe("case studies", () => {
  it("have unique slugs", () => {
    const slugs = caseStudies.map((project) => project.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
  });

  it.each(caseStudies)("$title has a cover image and complete results", (project) => {
    expect(inPublic(project.cover.src)).toBe(true);
    expect(inPublic(project.phone.src)).toBe(true);
    for (const row of project.results?.rows ?? []) {
      expect(row.values).toHaveLength(project.results!.columns.length);
    }
  });

  it.each(caseStudies)("$title tells its story in the four steps the artwork draws", (project) => {
    expect(project.journey).toHaveLength(4);
  });

  it("only list clips that exist, each with a poster", () => {
    for (const clip of Object.values(clips).flat()) {
      expect(inPublic(`clips/${clip.name}.mp4`)).toBe(true);
      expect(inPublic(`clips/${clip.name}.webp`)).toBe(true);
    }
  });

  // An unlisted recording is still public at its address, so removed clips must not stay behind.
  it("have no clip files that are not listed", () => {
    const listed = Object.values(clips).flat().flatMap(({ name }) => [`${name}.mp4`, `${name}.webp`]);
    expect(readdirSync(path.join(process.cwd(), "public", "clips")).sort()).toEqual(listed.sort());
  });

  it("only list screenshots that exist", () => {
    const slugs: string[] = caseStudies.map((project) => project.slug);
    for (const [slug, images] of Object.entries(shots as Record<string, { src: string }[]>)) {
      expect(slugs).toContain(slug);
      for (const image of images) expect(inPublic(image.src)).toBe(true);
    }
  });
});

describe("links", () => {
  it("are all https", () => {
    const links = [
      ...caseStudies.map((project) => project.url),
      ...otherProjects.flatMap((project) => [project.demo, project.code].filter(Boolean)),
      ...[...mainCredentials, ...otherCredentials, ...awards].flatMap((item) => item.href ?? []),
      contact.github,
      contact.linkedin,
      contact.leetcode,
      contact.x,
    ];
    for (const link of links) expect(new URL(link).protocol).toBe("https:");
  });

  it("include a resume that exists", () => {
    expect(inPublic(contact.resume)).toBe(true);
  });
});
