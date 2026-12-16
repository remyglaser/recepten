import { describe, expect, it } from "vitest";
import { createMarkdown, parseAmountToken } from "./markdown.js";

const render = (source: string) =>
  createMarkdown().render(source, { servings: 4, mediaBase: "/media/" });
const count = (html: string, needle: string) => html.split(needle).length - 1;

describe("checkboxes", () => {
  it("adds one to every ingredient, including those under subheadings", () => {
    const html = render(
      "## Ingrediënten\n\n- {250 g} bloem\n- zout\n\n### Saus\n\n- room\n\n## Tips\n\n- geen ingrediënt\n",
    );
    expect(count(html, '<li class="ingredient">')).toBe(3);
    expect(count(html, 'type="checkbox"')).toBe(3);
    expect(html).toContain('data-waarde="250"');
    expect(html).toContain("<li>geen ingrediënt</li>");
  });

  it("adds one to every numbered step, but not to nested or quoted lists", () => {
    const html = render(
      "## Bereidingswijze\n\n1. Spoel\n   - detail\n2. Kook\n\n> 1. citaat\n",
    );
    expect(count(html, '<li class="step">')).toBe(2);
    expect(count(html, 'type="checkbox"')).toBe(2);
    expect(html).toContain('aria-label="Stap 2 ');
  });
});

describe("parseAmountToken", () => {
  it.each([
    ["{1½ tl}", "1½", "tl"],
    ["{1 ½ tl}", "1½", "tl"],
    ["{½ el}", "½", "el"],
    ["{250 g}", "250", "g"],
    ["{1,5 tl}", "1,5", "tl"],
    ["{.5 tl}", ".5", "tl"],
    ["{3/5}", "3/5", ""],
    ["{2 blikken}", "2", "blikken"],
  ])("splits %s into value and unit", (token, value, unit) => {
    expect(parseAmountToken(token)).toEqual({ value, unit });
  });
});
