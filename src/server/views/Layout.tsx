import { html } from "hono/html";
import type { Child } from "hono/jsx";

const THEME_SCRIPT = `(() => {
  const media = matchMedia('(prefers-color-scheme: dark)');
  const apply = () => document.documentElement.setAttribute('data-bs-theme', media.matches ? 'dark' : 'light');
  apply();
  media.addEventListener('change', apply);
})();`;

interface LayoutProps {
  title?: string;
  description?: string;
  script?: "recipe" | "overview";
  search?: string;
  children: Child;
}

export function Layout({
  title,
  description,
  script,
  search,
  children,
}: LayoutProps) {
  const fullTitle = title ? `${title} · Recepten` : "Recepten";
  return (
    <>
      {html`<!doctype html>`}
      <html lang="nl">
        <head>
          <meta charset="utf-8" />
          <meta name="viewport" content="width=device-width, initial-scale=1" />
          <title>{fullTitle}</title>
          {description && <meta name="description" content={description} />}
          <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
          <link rel="stylesheet" href="/static/style.css" />
          {script && <script type="module" src={`/static/${script}.js`} />}
        </head>
        <body>
          <nav class="navbar navbar-expand bg-body-tertiary border-bottom d-print-none">
            <div class="container">
              <a class="navbar-brand fw-semibold" href="/">
                Recepten
              </a>
              <form
                class="d-flex ms-auto"
                role="search"
                action="/"
                method="get"
              >
                <input
                  id="zoeken"
                  class="form-control"
                  type="search"
                  name="q"
                  placeholder="Zoeken…"
                  aria-label="Recepten zoeken"
                  value={search ?? ""}
                  autocomplete="off"
                />
              </form>
            </div>
          </nav>
          <main class="container py-4">{children}</main>
        </body>
      </html>
    </>
  );
}
