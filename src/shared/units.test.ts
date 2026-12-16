import { describe, expect, it } from "vitest";
import { formatAmount, parseAmount, scaleAmount, toMetric } from "./units.js";

describe("parseAmount", () => {
  it.each([
    ["250", 250],
    [".5", 0.5],
    ["1,5", 1.5],
    ["3/5", 0.6],
    ["½", 0.5],
    ["⅓", 1 / 3],
    ["1½", 1.5],
  ])("%s -> %d", (raw, expected) => {
    expect(parseAmount(raw)).toBeCloseTo(expected);
  });

  it("returns NaN for text", () => {
    expect(parseAmount("wat")).toBeNaN();
  });
});

describe("toMetric", () => {
  it("converts volumes to litres", () => {
    expect(toMetric(250, "ml").value).toBeCloseTo(0.25);
    expect(toMetric(2, "el").value).toBeCloseTo(0.03);
    expect(toMetric(1, "cups").value).toBeCloseTo(0.2366);
  });

  it("multiplies glass/cup units instead of overwriting (bug in recept.js)", () => {
    expect(toMetric(2, "kopje")).toEqual({ value: 0.3, unit: "l" });
    expect(toMetric(2, "snufje").value).toBeCloseTo(0.7);
  });

  it("converts weights to grams", () => {
    expect(toMetric(1.5, "kg")).toEqual({ value: 1500, unit: "g" });
    expect(toMetric(8, "ounces").value).toBeCloseTo(226.8);
  });

  it("leaves unknown units alone", () => {
    expect(toMetric(2, "blikken")).toEqual({ value: 2, unit: "blikken" });
  });
});

describe("formatAmount", () => {
  it.each([
    [0.005 / 8, "⅛ theelepel"],
    [(0.005 / 8) * 3, "⅜ theelepel"],
    [0.005 / 4, "¼ theelepel"],
    [0.005 / 2, "½ theelepel"],
    [0.005, "1 theelepel"],
    [0.01, "2 theelepels"],
    [0.015, "1 eetlepel"],
    [0.045, "3 eetlepels"],
    [0.25, "250ml"],
    [0.946, "950ml"],
    [1.5, "1,5l"],
  ])("litres %d -> %s", (value, expected) => {
    expect(formatAmount(value, "l")).toBe(expected);
  });

  it.each([
    [2.3, "2,5g"],
    [42.4, "42g"],
    [392, "390g"],
    [1250, "1,5kg"],
  ])("grams %d -> %s", (value, expected) => {
    expect(formatAmount(value, "g")).toBe(expected);
  });

  it.each([
    [0.5, "½"],
    [1 / 3, "⅓"],
    [0.6, "⅔"],
    [1.33, "1⅓"],
    [1.25, "1¼"],
    [1.45, "1½"],
    [1.7, "1⅔"],
    [1.76, "1¾"],
    [1.9, "2"],
    [1.05, "1"],
    [0.1, "¼"],
    [3.4, "3,5"],
    [12, "12"],
  ])("counts %d -> %s", (value, expected) => {
    expect(formatAmount(value)).toBe(expected);
  });

  it("puts a space before word units", () => {
    expect(formatAmount(2, "blikken")).toBe("2 blikken");
  });
});

describe("scaleAmount", () => {
  it("scales by servings", () => {
    expect(scaleAmount("390", "g", 6, 4)).toBe("260g");
    expect(scaleAmount("1", "el", 2, 4)).toBe("2 eetlepels");
    expect(scaleAmount("4", "cups", 2, 2)).toBe("950ml");
    expect(scaleAmount("3", "", 2, 1)).toBe("1½");
    expect(scaleAmount("5", "", 2, 1)).toBe("2,5");
  });

  it("returns unparseable values unchanged", () => {
    expect(scaleAmount("wat", "g", 2, 4)).toBe("wat g");
  });
});
