import type { RecipeSummary } from "../recipes.js";
import { Layout } from "./Layout.js";

interface OverviewProps {
  recipes: RecipeSummary[];
  categories: Map<string, number>;
  activeCategory?: string | undefined;
  search?: string | undefined;
}

function categoryHref(category?: string): string {
  return category ? `/?categorie=${encodeURIComponent(category)}` : "/";
}

function searchText(recipe: RecipeSummary): string {
  return [
    recipe.title,
    recipe.description ?? "",
    ...recipe.categories,
    ...recipe.tags,
  ]
    .join(" ")
    .toLowerCase();
}

function RecipeCard({
  recipe,
  needle,
}: {
  recipe: RecipeSummary;
  needle: string;
}) {
  const text = searchText(recipe);
  return (
    <div
      class="col"
      data-recipe
      data-search={text}
      hidden={!text.includes(needle)}
    >
      <article class="card h-100 shadow-sm">
        {recipe.imageUrl && (
          <img
            src={recipe.imageUrl}
            class="card-img-top recipe-card-img"
            alt=""
            loading="lazy"
          />
        )}
        <div class="card-body d-flex flex-column">
          <h3 class="card-title h5">
            <a href={`/recept/${recipe.slug}`} class="stretched-link">
              {recipe.title}
            </a>
          </h3>
          {recipe.description && (
            <p class="card-text text-body-secondary small">
              {recipe.description}
            </p>
          )}
          <div class="mt-auto d-flex flex-wrap gap-1">
            {recipe.categories.map((category) => (
              <span class="badge text-bg-secondary">{category}</span>
            ))}
            <span class="badge text-bg-light border ms-auto">
              {recipe.servings} pers.
            </span>
          </div>
        </div>
      </article>
    </div>
  );
}

export function Overview({
  recipes,
  categories,
  activeCategory,
  search,
}: OverviewProps) {
  const shown = activeCategory ? [activeCategory] : [...categories.keys()];
  const needle = search?.toLowerCase() ?? "";
  const matches = (recipe: RecipeSummary) =>
    searchText(recipe).includes(needle);
  const anyMatch = recipes.some(
    (recipe) =>
      matches(recipe) &&
      (!activeCategory || recipe.categories.includes(activeCategory)),
  );

  return (
    <Layout title={activeCategory} script="overview" search={search}>
      <h1 class="mb-3">{activeCategory ?? "Alle recepten"}</h1>

      <nav class="d-flex flex-wrap gap-2 mb-4" aria-label="Categorieën">
        <a
          href={categoryHref()}
          class={`btn btn-sm rounded-pill ${activeCategory ? "btn-outline-primary" : "btn-primary"}`}
        >
          Alles <span class="opacity-75">{recipes.length}</span>
        </a>
        {[...categories].map(([category, count]) => (
          <a
            href={categoryHref(category)}
            class={`btn btn-sm rounded-pill ${category === activeCategory ? "btn-primary" : "btn-outline-primary"}`}
          >
            {category} <span class="opacity-75">{count}</span>
          </a>
        ))}
      </nav>

      {recipes.length === 0 && (
        <p class="text-body-secondary">
          Nog geen recepten gevonden. Controleer RECIPES_DIR.
        </p>
      )}

      {shown.map((category) => {
        const inCategory = recipes.filter((recipe) =>
          recipe.categories.includes(category),
        );
        if (inCategory.length === 0) return null;
        return (
          <section
            class="mb-5"
            data-category-section
            hidden={!inCategory.some(matches)}
          >
            <h2 class="h4 mb-3">{category}</h2>
            <div class="row row-cols-1 row-cols-sm-2 row-cols-lg-3 g-3">
              {inCategory.map((recipe) => (
                <RecipeCard recipe={recipe} needle={needle} />
              ))}
            </div>
          </section>
        );
      })}

      <p
        id="geen-resultaten"
        class="text-body-secondary"
        hidden={anyMatch || recipes.length === 0}
      >
        Geen recepten gevonden.
      </p>
    </Layout>
  );
}
