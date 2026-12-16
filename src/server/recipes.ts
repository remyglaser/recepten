import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import { z } from "zod";
import { createMarkdown, type RenderEnv } from "./markdown.js";

const DEFAULT_CATEGORY = "Overig";

const frontmatterSchema = z.object({
  title: z.string().min(1),
  servings: z.coerce.number().int().positive().default(4),
  categories: z
    .union([z.string(), z.array(z.string())])
    .transform((value) => (Array.isArray(value) ? value : [value]))
    .optional(),
  description: z.string().optional(),
  image: z.string().optional(),
  source: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

export interface Recipe {
  /** URL-pad, bijv. `sauzen/pesto-genovese`. */
  slug: string;
  title: string;
  servings: number;
  categories: string[];
  description?: string | undefined;
  /** URL van de afbeelding (onder `/media/`), indien opgegeven. */
  imageUrl?: string | undefined;
  source?: string | undefined;
  tags: string[];
  /** Gerenderde HTML van de receptinhoud. */
  html: string;
  /** Pad relatief aan RECIPES_DIR. */
  file: string;
  updatedAt: Date;
}

/** Recept-metadata zonder de inhoud, voor het overzicht en de API. */
export type RecipeSummary = Omit<Recipe, "html">;

export function slugify(segment: string): string {
  return segment
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function mediaUrl(relativePath: string): string {
  return (
    "/media/" + relativePath.split(path.sep).map(encodeURIComponent).join("/")
  );
}

interface CacheEntry {
  mtimeMs: number;
  recipe: Recipe | null;
}

/**
 * Leest recepten uit een map met Markdown-bestanden. De map wordt bij elke
 * aanroep opnieuw gescand; bestanden worden alleen opnieuw geparsed als hun
 * mtime veranderd is. Nieuwe of gewijzigde recepten zijn dus direct zichtbaar.
 */
export class RecipeStore {
  private readonly md = createMarkdown();
  private readonly cache = new Map<string, CacheEntry>();

  constructor(readonly dir: string) {}

  async all(): Promise<Recipe[]> {
    let entries: string[];
    try {
      entries = await readdir(this.dir, { recursive: true });
    } catch (error) {
      console.error(`Kan receptenmap niet lezen: ${this.dir}`, error);
      return [];
    }

    const files = entries.filter(
      (file) =>
        file.endsWith(".md") &&
        !file.split(path.sep).some((part) => part.startsWith(".")) &&
        path.basename(file).toLowerCase() !== "readme.md",
    );
    const recipes = await Promise.all(files.map((file) => this.load(file)));

    // Verwijderde bestanden uit de cache halen.
    const present = new Set(files);
    for (const key of this.cache.keys()) {
      if (!present.has(key)) this.cache.delete(key);
    }

    return recipes
      .filter((recipe): recipe is Recipe => recipe !== null)
      .sort((a, b) => a.title.localeCompare(b.title, "nl"));
  }

  async get(slug: string): Promise<Recipe | undefined> {
    return (await this.all()).find((recipe) => recipe.slug === slug);
  }

  async categories(): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    for (const recipe of await this.all()) {
      for (const category of recipe.categories) {
        counts.set(category, (counts.get(category) ?? 0) + 1);
      }
    }
    return new Map([...counts].sort(([a], [b]) => a.localeCompare(b, "nl")));
  }

  private async load(file: string): Promise<Recipe | null> {
    const fullPath = path.join(this.dir, file);
    let mtimeMs: number;
    try {
      mtimeMs = (await stat(fullPath)).mtimeMs;
    } catch {
      return null;
    }
    const cached = this.cache.get(file);
    if (cached?.mtimeMs === mtimeMs) return cached.recipe;

    let recipe: Recipe | null = null;
    try {
      recipe = this.parse(file, await readFile(fullPath, "utf8"), mtimeMs);
    } catch (error) {
      const message =
        error instanceof z.ZodError ? z.prettifyError(error) : String(error);
      console.warn(`Recept overgeslagen: ${file}\n${message}`);
    }
    this.cache.set(file, { mtimeMs, recipe });
    return recipe;
  }

  private parse(file: string, source: string, mtimeMs: number): Recipe {
    const { data, content } = matter(source);
    const meta = frontmatterSchema.parse(data);

    const dir = path.dirname(file);
    const folders = dir === "." ? [] : dir.split(path.sep);
    const categories = meta.categories?.length
      ? meta.categories
      : [folders[0] ?? DEFAULT_CATEGORY];

    const slug = [...folders, path.basename(file, ".md")]
      .map(slugify)
      .join("/");
    const mediaBase = mediaUrl(dir === "." ? "" : dir + path.sep);
    const env: RenderEnv = { servings: meta.servings, mediaBase };

    return {
      slug,
      title: meta.title,
      servings: meta.servings,
      categories,
      description: meta.description,
      imageUrl: meta.image ? mediaUrl(path.join(dir, meta.image)) : undefined,
      source: meta.source,
      tags: meta.tags ?? [],
      html: this.md.render(content, env),
      file,
      updatedAt: new Date(mtimeMs),
    };
  }
}

export function summarize({ html: _html, ...summary }: Recipe): RecipeSummary {
  return summary;
}
