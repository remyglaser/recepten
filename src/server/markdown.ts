import MarkdownIt from "markdown-it";
import type { StateCore, StateInline } from "markdown-it";
import { scaleAmount } from "../shared/units.js";

/** Context dat per recept aan markdown-it wordt meegegeven. */
export type RenderEnv = {
  /** Aantal personen waarvoor de hoeveelheden in het recept geschreven zijn. */
  servings: number;
  /** URL-prefix voor relatieve afbeeldingen, bijv. `/media/Sauzen/`. */
  mediaBase: string;
};

/**
 * Hoeveelheid die meeschaalt: `{250 g}`, `{½ tl}`, `{3/5}`, `{2 blikken}`.
 * Groep 1 = waarde, groep 2 = (optionele) eenheid.
 * Breuktekens staan vooraan, anders wordt `1½ tl` gelezen als `1` met eenheid `½ tl`.
 */
const AMOUNT_RE =
  /^\{\s*(\d*\s*[¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]|\d*[.,]?\d+(?:\s*\/\s*\d+)?)\s*([^{}\n]*?)\s*\}/u;

/** Parseert alleen de inhoud van een `{...}`-hoeveelheid, voor hergebruik in scripts. */
export function parseAmountToken(
  text: string,
): { value: string; unit: string } | null {
  const match = AMOUNT_RE.exec(text);
  if (!match?.[1]) return null;
  return { value: match[1].replace(/\s+/g, ""), unit: match[2] ?? "" };
}

function amountRule(state: StateInline, silent: boolean): boolean {
  if (state.src.charCodeAt(state.pos) !== 0x7b /* { */) return false;
  const parsed = parseAmountToken(state.src.slice(state.pos));
  if (!parsed) return false;
  const length = AMOUNT_RE.exec(state.src.slice(state.pos))?.[0].length ?? 0;
  if (!silent) {
    const token = state.push("amount", "span", 0);
    token.meta = parsed;
  }
  state.pos += length;
  return true;
}

type ChecklistKind = "ingredient" | "step";

/**
 * Markeert de lijstitems die een checkbox krijgen:
 * - ingrediënten: items van ongenummerde lijsten onder een kop "Ingrediënten" (inclusief subkoppen)
 * - stappen: items van genummerde lijsten
 * Geneste lijsten en lijsten in citaten horen bij de omringende tekst en krijgen geen eigen checkbox.
 */
function checklistRule(state: StateCore): void {
  /** Niveau van de huidige kop "Ingrediënten", of 0 als we daar niet onder zitten. */
  let ingredientsLevel = 0;
  const lists: string[] = [];
  const items: (ChecklistKind | undefined)[] = [];
  let quoteDepth = 0;

  state.tokens.forEach((token, idx) => {
    switch (token.type) {
      case "heading_open": {
        const level = Number(token.tag.slice(1));
        if (
          /^ingredi[eë]nten/i.test(
            (state.tokens[idx + 1]?.content ?? "").normalize("NFC"),
          )
        ) {
          ingredientsLevel = level;
        } else if (level <= ingredientsLevel) {
          ingredientsLevel = 0;
        }
        break;
      }
      case "blockquote_open":
        quoteDepth++;
        break;
      case "blockquote_close":
        quoteDepth--;
        break;
      case "bullet_list_open":
      case "ordered_list_open":
        lists.push(token.type);
        break;
      case "bullet_list_close":
      case "ordered_list_close":
        lists.pop();
        break;
      case "list_item_open": {
        let kind: ChecklistKind | undefined;
        if (lists.length === 1 && quoteDepth === 0) {
          if (lists[0] === "ordered_list_open") kind = "step";
          else if (ingredientsLevel > 0) kind = "ingredient";
        }
        items.push(kind);
        if (kind) {
          token.meta = { kind };
          token.attrJoin("class", kind);
        }
        break;
      }
      case "list_item_close": {
        const kind = items.pop();
        if (kind) token.meta = { kind };
        break;
      }
    }
  });
}

function isRelativeUrl(url: string): boolean {
  return !/^([a-z][a-z0-9+.-]*:|\/|#)/i.test(url);
}

export function createMarkdown(): InstanceType<typeof MarkdownIt> {
  const md = new MarkdownIt({ html: true, linkify: true, typographer: false });
  md.inline.ruler.before("emphasis", "amount", amountRule);

  md.core.ruler.push("checklist", checklistRule);

  // Het verbergen van een afgevinkte stap gebeurt volledig in CSS (zie recept.scss).
  md.renderer.rules.list_item_open = (tokens, idx, options, _env, self) => {
    const token = tokens[idx];
    const open = self.renderToken(tokens, idx, options);
    const kind = (token?.meta as { kind?: ChecklistKind } | null)?.kind;
    if (kind === "ingredient") {
      return `${open}<label class="check-row"><input type="checkbox" class="form-check-input"><span class="check-body">`;
    }
    if (kind === "step") {
      const label = md.utils.escapeHtml(
        `Stap ${token?.info ?? ""} klaar (verbergt de stap)`,
      );
      return `${open}<div class="check-row"><input type="checkbox" class="form-check-input" aria-label="${label}"><div class="check-body">`;
    }
    return open;
  };
  md.renderer.rules.list_item_close = (tokens, idx, options, _env, self) => {
    const close = self.renderToken(tokens, idx, options);
    const kind = (tokens[idx]?.meta as { kind?: ChecklistKind } | null)?.kind;
    if (kind === "ingredient") return `</span></label>${close}`;
    if (kind === "step") return `</div></div>${close}`;
    return close;
  };

  md.renderer.rules.amount = (tokens, idx, _options, renderEnv) => {
    const env = renderEnv as RenderEnv;
    const { value, unit } = tokens[idx]?.meta as {
      value: string;
      unit: string;
    };
    const esc = md.utils.escapeHtml;
    const text = scaleAmount(value, unit, env.servings, env.servings);
    return `<span class="hoeveelheid" data-waarde="${esc(value)}" data-eenheid="${esc(unit)}">${esc(text)}</span>`;
  };

  // Relatieve afbeeldingen verwijzen naar bestanden naast het recept in RECIPES_DIR.
  const defaultImage = md.renderer.rules.image;
  md.renderer.rules.image = (tokens, idx, options, renderEnv, self) => {
    const env = renderEnv as RenderEnv;
    const token = tokens[idx];
    const src = String(token?.attrGet("src") ?? "");
    if (token && src && isRelativeUrl(src)) {
      token.attrSet("src", env.mediaBase + src);
      token.attrJoin("class", "img-fluid rounded");
    }
    return defaultImage
      ? defaultImage(tokens, idx, options, renderEnv, self)
      : self.renderToken(tokens, idx, options);
  };

  // Externe links in een nieuw tabblad.
  md.renderer.rules.link_open = (tokens, idx, options, _env, self) => {
    const href = String(tokens[idx]?.attrGet("href") ?? "");
    if (/^https?:\/\//.test(href)) {
      tokens[idx]?.attrSet("target", "_blank");
      tokens[idx]?.attrSet("rel", "noopener");
    }
    return self.renderToken(tokens, idx, options);
  };

  // Bootstrap-tabelopmaak.
  md.renderer.rules.table_open = () => '<table class="table table-sm">\n';

  return md;
}
