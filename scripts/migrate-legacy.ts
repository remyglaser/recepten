/**
 * Eenmalige conversie van de oude HTML-recepten (die recept.js gebruikten) naar Markdown.
 *
 * Gebruik: npm run migrate -- <doelmap> [bronmap]
 *   doelmap  waar de .md-bestanden komen (bijv. ./recepten-content)
 *   bronmap  map met de oude recepten (standaard: huidige map)
 *
 * Bestaande .md-bestanden in de doelmap worden niet overschreven.
 */
import { existsSync } from "node:fs";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { parse, type HTMLElement } from "node-html-parser";
import TurndownService from "turndown";

const [targetArg, sourceArg = "."] = process.argv.slice(2);
if (!targetArg) {
  console.error("Gebruik: npm run migrate -- <doelmap> [bronmap]");
  process.exit(1);
}
const targetDir = path.resolve(targetArg);
const sourceDir = path.resolve(sourceArg);

const turndown = new TurndownService({
  headingStyle: "atx",
  bulletListMarker: "-",
  codeBlockStyle: "fenced",
  emDelimiter: "*",
});
// Compacte lijsten: "- item" i.p.v. "-   item".
turndown.addRule("listItem", {
  filter: "li",
  replacement(content, node) {
    const parent = node.parentNode as
      (Node & { nodeName: string; children: ArrayLike<Node> }) | null;
    const text = content.trim().replace(/\n+/g, "\n").replace(/\n/g, "\n   ");
    if (parent?.nodeName === "OL") {
      const index = Array.from(parent.children).indexOf(node);
      return `${index + 1}. ${text}\n`;
    }
    return `- ${text}\n`;
  },
});

function yamlString(value: string): string {
  return JSON.stringify(value);
}

function convert(
  html: string,
  category: string,
): { title: string; markdown: string } {
  const root = parse(html);
  const servingsMeta = root
    .querySelector('meta[name="origineel-aantal-personen"]')
    ?.getAttribute("content");
  const servings = Number.parseInt(servingsMeta ?? "", 10) || 4;
  const body = root.querySelector("body") ?? root;

  const h1 = body.querySelector("h1");
  const title = (h1?.text ?? root.querySelector("title")?.text ?? "Naamloos")
    .trim()
    .replace(/\s+/g, " ");
  h1?.remove();

  // Personenkeuze wordt door de nieuwe site zelf getoond.
  body.querySelector("#aantal-personen")?.remove();
  for (const label of body.querySelectorAll("label")) label.remove();
  for (const script of body.querySelectorAll("script")) script.remove();

  // Schaalbare hoeveelheden -> {waarde eenheid}
  for (const span of body.querySelectorAll("span.hoeveelheid")) {
    const value = span.getAttribute("data-waarde")?.trim() ?? span.text.trim();
    const unit = span.getAttribute("data-eenheid")?.trim();
    span.replaceWith(unit ? `{${value} ${unit}}` : `{${value}}`);
  }

  // Lege elementen (bijv. <ol></ol> onder "Bereidingswijze") weghalen.
  const removeEmpty = (el: HTMLElement): void => {
    for (const child of el.childNodes) {
      if ("tagName" in child) removeEmpty(child as HTMLElement);
    }
    if (["P", "OL", "UL", "LI"].includes(el.tagName) && el.text.trim() === "")
      el.remove();
  };
  removeEmpty(body);

  let content = turndown.turndown(body.innerHTML).trim();
  content = content.replace(/\n{3,}/g, "\n\n");
  if (!/^##\s/m.test(content.split("\n")[0] ?? "")) {
    content = `## Ingrediënten\n\n${content}`;
  }

  const frontmatter = [
    "---",
    `title: ${yamlString(title)}`,
    `servings: ${servings}`,
    `categories: [${yamlString(category)}]`,
    "---",
  ].join("\n");
  return { title, markdown: `${frontmatter}\n\n${content}\n` };
}

async function main(): Promise<void> {
  const entries = await readdir(sourceDir, { recursive: true });
  const htmlFiles = entries.filter(
    (file) =>
      file.endsWith(".html") &&
      !file.startsWith("node_modules") &&
      !file.startsWith("dist"),
  );

  let converted = 0;
  for (const file of htmlFiles) {
    const html = await readFile(path.join(sourceDir, file), "utf8");
    if (!html.includes("recept.js")) continue;

    const folder = path.dirname(file);
    const category =
      folder === "." ? "Overig" : (folder.split(path.sep)[0] ?? "Overig");
    const { title, markdown } = convert(html, category);

    const outFile = path.join(
      targetDir,
      folder,
      `${path.basename(file, ".html")}.md`,
    );
    if (existsSync(outFile)) {
      console.log(
        `overgeslagen (bestaat al): ${path.relative(targetDir, outFile)}`,
      );
      continue;
    }
    await mkdir(path.dirname(outFile), { recursive: true });
    await writeFile(outFile, markdown);
    converted++;
    console.log(`${file} -> ${path.relative(targetDir, outFile)} (${title})`);
  }
  console.log(`\n${converted} recepten geconverteerd naar ${targetDir}`);
}

await main();
