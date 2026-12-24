import { caseStudies } from "@/content/projects";
import { countText } from "./count";

describe("countText", () => {
  it("keeps the format of the final number", () => {
    expect(countText("3,000+", 0.5)).toBe("1,500+");
    expect(countText("0.67 s", 0)).toBe("0.00 s");
    expect(countText("364", 0.5)).toBe("182");
  });

  it("leaves zero and plain text alone", () => {
    expect(countText("0", 0.5)).toBeNull();
    expect(countText("n/a", 0.5)).toBeNull();
  });

  it("always ends on the exact figure from the content", () => {
    for (const { stats, highlight } of caseStudies) {
      for (const { value } of [...stats, highlight]) expect(countText(value, 1) ?? value).toBe(value);
    }
  });
});
