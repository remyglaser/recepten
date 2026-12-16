import path from "node:path";
import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import { logger } from "hono/logger";
import { RecipeStore, summarize } from "./recipes.js";
import { NotFound } from "./views/NotFound.js";
import { Overview } from "./views/Overview.js";
import { RecipePage } from "./views/RecipePage.js";

const PORT = Number.parseInt(process.env.PORT ?? "3000", 10);
const HOST = process.env.HOST ?? "127.0.0.1";
const RECIPES_DIR = path.resolve(
  process.env.RECIPES_DIR ?? "./recepten-content",
);
/** Werkt zowel vanuit `src/server` (dev) als `dist/server` (productie). */
const CLIENT_DIR = path.resolve(import.meta.dirname, "../../dist/client");

/** Bestandstypen die vanuit de receptenmap geserveerd mogen worden. */
const MEDIA_EXTENSIONS = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".webp",
  ".gif",
  ".avif",
  ".svg",
  ".pdf",
]);

const store = new RecipeStore(RECIPES_DIR);
const app = new Hono();

app.use(logger());

app.use(
  "/static/*",
  serveStatic({
    root: CLIENT_DIR,
    rewriteRequestPath: (p) => p.replace(/^\/static/, ""),
    onFound: (_p, c) => {
      c.header("Cache-Control", "public, max-age=300");
    },
  }),
);

app.use("/media/*", async (c, next) => {
  if (!MEDIA_EXTENSIONS.has(path.extname(c.req.path).toLowerCase())) {
    return c.notFound();
  }
  await next();
});
app.use(
  "/media/*",
  serveStatic({
    root: RECIPES_DIR,
    rewriteRequestPath: (p) => p.replace(/^\/media/, ""),
  }),
);

app.get("/", async (c) => {
  const activeCategory = c.req.query("categorie") || undefined;
  const search = c.req.query("q")?.trim() || undefined;
  const recipes = (await store.all()).map(summarize);
  return c.html(
    <Overview
      recipes={recipes}
      categories={await store.categories()}
      activeCategory={activeCategory}
      search={search}
    />,
  );
});

app.get("/recept/*", async (c) => {
  const slug = decodeURIComponent(
    c.req.path.replace(/^\/recept\//, ""),
  ).replace(/\/+$/, "");
  const recipe = await store.get(slug);
  if (!recipe) {
    return c.html(<NotFound />, 404);
  }
  return c.html(<RecipePage recipe={recipe} />);
});

app.get("/api/recipes", async (c) =>
  c.json((await store.all()).map(summarize)),
);

app.get("/api/recipes/*", async (c) => {
  const recipe = await store.get(c.req.path.replace(/^\/api\/recipes\//, ""));
  return recipe ? c.json(recipe) : c.json({ error: "Niet gevonden" }, 404);
});

app.notFound((c) => c.html(<NotFound />, 404));

serve({ fetch: app.fetch, port: PORT, hostname: HOST }, (info) => {
  console.log(
    `Recepten op http://${HOST}:${info.port} (recepten uit ${RECIPES_DIR})`,
  );
});
