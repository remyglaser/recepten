import { Layout } from "./Layout.js";

export function NotFound() {
  return (
    <Layout title="Niet gevonden">
      <div class="recipe-prose">
        <h1>Niet gevonden</h1>
        <p>Dit recept bestaat niet (meer).</p>
        <p>
          <a href="/">Terug naar alle recepten</a>
        </p>
      </div>
    </Layout>
  );
}
