/**
 * Conversie en opmaak van hoeveelheden. Port van het oorspronkelijke recept.js.
 *
 * Werkwijze: een hoeveelheid wordt eerst naar een basiseenheid omgerekend
 * (liter voor volumes, gram voor gewichten), daarna geschaald naar het
 * gewenste aantal personen en tenslotte weer leesbaar gemaakt
 * (theelepels, eetlepels, ml, kg, ...).
 */

const THEELEPEL = 5e-3; // liter
const EETLEPEL = 15e-3; // liter

/** Unicode-breuken en hun waarde als tekst die `parseAmount` begrijpt. */
const VULGAR_FRACTIONS: Record<string, string> = {
  "¼": ".25",
  "½": ".5",
  "¾": ".75",
  "⅐": "1/7",
  "⅑": "1/9",
  "⅒": ".1",
  "⅓": "1/3",
  "⅔": "2/3",
  "⅕": ".2",
  "⅖": ".4",
  "⅗": ".6",
  "⅘": ".8",
  "⅙": "1/6",
  "⅚": "5/6",
  "⅛": ".125",
  "⅜": ".375",
  "⅝": ".625",
  "⅞": ".875",
};

/**
 * Omrekentabel naar de basiseenheid: `factor` maal de waarde in de oorspronkelijke eenheid.
 * Eenheden die hier niet in staan blijven ongewijzigd.
 */
const TO_METRIC: Record<string, { factor: number; unit: "l" | "g" }> = {
  druppel: { factor: 0.05e-3, unit: "l" },
  druppels: { factor: 0.05e-3, unit: "l" },
  dessertlepel: { factor: 10e-3, unit: "l" },
  dessertlepels: { factor: 10e-3, unit: "l" },
  borrelglas: { factor: 37.5e-3, unit: "l" },
  borrelglazen: { factor: 37.5e-3, unit: "l" },
  sherryglas: { factor: 80e-3, unit: "l" },
  sherryglazen: { factor: 80e-3, unit: "l" },
  wijnglas: { factor: 130e-3, unit: "l" },
  wijnglazen: { factor: 130e-3, unit: "l" },
  kopje: { factor: 150e-3, unit: "l" },
  kopjes: { factor: 150e-3, unit: "l" },
  ml: { factor: 1e-3, unit: "l" },
  cl: { factor: 1e-2, unit: "l" },
  dl: { factor: 1e-1, unit: "l" },
  l: { factor: 1, unit: "l" },
  cup: { factor: 0.236588237, unit: "l" },
  cups: { factor: 0.236588237, unit: "l" },
  eetlepel: { factor: EETLEPEL, unit: "l" },
  eetlepels: { factor: EETLEPEL, unit: "l" },
  el: { factor: EETLEPEL, unit: "l" },
  theelepel: { factor: THEELEPEL, unit: "l" },
  theelepels: { factor: THEELEPEL, unit: "l" },
  tl: { factor: THEELEPEL, unit: "l" },
  mespunt: { factor: 1, unit: "g" },
  mespuntje: { factor: 1, unit: "g" },
  snuf: { factor: 0.35, unit: "g" },
  snufje: { factor: 0.35, unit: "g" },
  g: { factor: 1, unit: "g" },
  gram: { factor: 1, unit: "g" },
  kg: { factor: 1e3, unit: "g" },
  kilo: { factor: 1e3, unit: "g" },
  ounce: { factor: 28.3495231, unit: "g" },
  ounces: { factor: 28.3495231, unit: "g" },
  oz: { factor: 28.3495231, unit: "g" },
};

/** Eenheden die direct achter het getal staan (`250g`), andere krijgen een spatie (`2 blikken`). */
const SYMBOL_UNITS = new Set(["", "g", "kg", "l", "ml"]);

/**
 * Leest een hoeveelheid zoals `250`, `.5`, `1,5`, `3/5`, `½` of `1½`.
 * Geeft `NaN` terug als de tekst geen getal is.
 */
export function parseAmount(raw: string): number {
  let str = raw.trim().replace(",", ".");
  // "1½" -> 1 + .5
  const mixed = /^(\d+)\s*([¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])$/u.exec(str);
  if (mixed?.[1] && mixed[2]) {
    return Number.parseInt(mixed[1], 10) + parseAmount(mixed[2]);
  }
  for (const [char, value] of Object.entries(VULGAR_FRACTIONS)) {
    str = str.replace(char, value);
  }
  if (/^(\d*\.)?\d+$/.test(str)) {
    return Number.parseFloat(str);
  }
  const fraction = /^(\d*\.?\d+)\s*\/\s*(\d*\.?\d+)$/.exec(str);
  if (fraction?.[1] && fraction[2]) {
    return Number.parseFloat(fraction[1]) / Number.parseFloat(fraction[2]);
  }
  return Number.NaN;
}

/** Rekent een waarde om naar liter of gram, als de eenheid bekend is. */
export function toMetric(
  value: number,
  unit = "",
): { value: number; unit: string } {
  const conversion = TO_METRIC[unit.toLowerCase()];
  if (!conversion) {
    return { value, unit };
  }
  return { value: value * conversion.factor, unit: conversion.unit };
}

/** Getal met Nederlandse decimale komma. */
function formatNumber(value: number): string {
  return String(value).replace(".", ",");
}

function formatLitres(value: number): string {
  const eighths = Math.round(value / (THEELEPEL / 8));
  const quarters = Math.round(value / (THEELEPEL / 4));
  const halves = Math.round(value / (THEELEPEL / 2));
  const teaspoons = Math.round(value / THEELEPEL);
  const tablespoons = Math.round(value / EETLEPEL);

  if (eighths <= 1) return "⅛ theelepel";
  if (eighths === 3) return "⅜ theelepel";
  if (quarters === 1) return "¼ theelepel";
  if (quarters === 3) return "¾ theelepel";
  if (halves === 1) return "½ theelepel";
  if (halves === 3) return "1½ theelepel";
  if (teaspoons === 1) return "1 theelepel";
  if ([2, 4, 5].includes(teaspoons)) return `${teaspoons} theelepels`;
  if (tablespoons === 1) return "1 eetlepel";
  if (tablespoons < 4) return `${tablespoons} eetlepels`;

  if (value < 1) {
    const ml = Math.round(value * 1e2) * 10;
    return `${formatNumber(Number.parseFloat(ml.toPrecision(2)))}ml`;
  }
  return `${formatNumber(Number.parseFloat(value.toPrecision(2)))}l`;
}

function formatGrams(value: number): string {
  let unit = "g";
  if (value >= 1000) {
    value /= 1000;
    unit = "kg";
  }
  if (value < 10) {
    value = Math.round(value * 2) / 2;
  } else if (value < 100) {
    value = Math.round(value);
  } else {
    value = Math.round(value / 5) * 5;
  }
  return `${formatNumber(value)}${unit}`;
}

/** Breuken waarop kleine aantallen worden afgerond. */
const FRACTIONS: [number, string][] = [
  [0, ""],
  [1 / 4, "¼"],
  [1 / 3, "⅓"],
  [1 / 2, "½"],
  [2 / 3, "⅔"],
  [3 / 4, "¾"],
  [1, ""],
];

/**
 * Rondt af op hele, ¼, ⅓, ½, ⅔ of ¾: 1,3 -> "1⅓", 0,6 -> "⅔", 1,9 -> "2".
 * Nooit kleiner dan ¼, zodat een ingrediënt niet op 0 uitkomt.
 */
function formatFraction(value: number): string {
  let whole = Math.floor(value);
  const rest = value - whole;
  const candidates = whole === 0 ? FRACTIONS.slice(1) : FRACTIONS;
  let [best, glyph] = candidates[0] ?? [0, ""];
  for (const [fraction, symbol] of candidates) {
    if (Math.abs(rest - fraction) < Math.abs(rest - best)) {
      best = fraction;
      glyph = symbol;
    }
  }
  if (best === 1) whole += 1;
  if (whole === 0) return glyph;
  return `${whole}${glyph}`;
}

function formatCount(value: number, unit: string): string {
  const rounded = Number.parseFloat(value.toPrecision(2));
  let text: string;
  if (rounded < 2) text = formatFraction(value);
  else if (rounded < 10) text = formatNumber(Math.round(rounded * 2) / 2);
  else text = formatNumber(rounded);

  if (!unit) return text;
  return SYMBOL_UNITS.has(unit) ? `${text}${unit}` : `${text} ${unit}`;
}

/**
 * Maakt een waarde in basiseenheid (zie `toMetric`) leesbaar,
 * bijv. 0.005 l -> "1 theelepel", 1250 g -> "1,5kg".
 */
export function formatAmount(value: number, unit = ""): string {
  if (!Number.isFinite(value)) return "";
  if (value === 0) return "0";
  if (unit === "l") return formatLitres(value);
  if (unit === "g") return formatGrams(value);
  return formatCount(value, unit);
}

/**
 * Schaalt een hoeveelheid van `fromServings` naar `toServings` personen en maakt die leesbaar.
 * Niet-leesbare waarden worden ongewijzigd teruggegeven.
 */
export function scaleAmount(
  raw: string,
  unit: string,
  fromServings: number,
  toServings: number,
): string {
  const parsed = parseAmount(raw);
  if (Number.isNaN(parsed)) {
    return unit ? `${raw} ${unit}` : raw;
  }
  const metric = toMetric(parsed, unit);
  const factor =
    fromServings > 0 && toServings > 0 ? toServings / fromServings : 1;
  return formatAmount(metric.value * factor, metric.unit);
}
