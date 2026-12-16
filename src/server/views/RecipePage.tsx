import type { Recipe } from "../recipes.js";
import { Layout } from "./Layout.js";

export function RecipePage({ recipe }: { recipe: Recipe }) {
  return (
    <Layout
      title={recipe.title}
      description={recipe.description}
      script="recipe"
    >
      <article class="recipe" data-servings={String(recipe.servings)}>
        <header class="recipe-prose mb-3">
          <nav aria-label="breadcrumb" class="d-print-none">
            <ol class="breadcrumb small mb-2">
              <li class="breadcrumb-item">
                <a href="/">Recepten</a>
              </li>
              {recipe.categories.map((category) => (
                <li class="breadcrumb-item">
                  <a href={`/?categorie=${encodeURIComponent(category)}`}>
                    {category}
                  </a>
                </li>
              ))}
            </ol>
          </nav>
          <h1>{recipe.title}</h1>
          {recipe.description && <p class="lead">{recipe.description}</p>}
        </header>

        <div class="servings-bar recipe-prose py-2 mb-3 d-print-none">
          <div class="input-group servings-control">
            <label class="input-group-text" for="aantal-personen">
              Aantal personen
            </label>
            <button
              class="btn btn-outline-secondary"
              type="button"
              data-step="-1"
              aria-label="Minder personen"
            >
              −
            </button>
            <input
              type="number"
              class="form-control text-center"
              id="aantal-personen"
              min="1"
              max="99"
              value={String(recipe.servings)}
              inputmode="numeric"
            />
            <button
              class="btn btn-outline-secondary"
              type="button"
              data-step="1"
              aria-label="Meer personen"
            >
              +
            </button>
          </div>
        </div>
        <p class="d-none d-print-block recipe-prose">
          Voor <span class="aantal-personen">{recipe.servings}</span> personen
        </p>

        {recipe.imageUrl && (
          <figure class="recipe-prose">
            <img
              src={recipe.imageUrl}
              class="img-fluid rounded"
              alt={recipe.title}
            />
          </figure>
        )}

        <div
          class="recipe-prose recipe-body"
          dangerouslySetInnerHTML={{ __html: recipe.html }}
        />

        {recipe.source && (
          <p class="recipe-prose small text-body-secondary mt-4">
            Bron:{" "}
            {/^https?:\/\//.test(recipe.source) ? (
              <a href={recipe.source} target="_blank" rel="noopener">
                {recipe.source}
              </a>
            ) : (
              recipe.source
            )}
          </p>
        )}
      </article>
    </Layout>
  );
}
