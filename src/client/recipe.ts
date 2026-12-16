import { scaleAmount } from "../shared/units.js";

const recipe = document.querySelector<HTMLElement>(".recipe[data-servings]");
const input = document.querySelector<HTMLInputElement>("#aantal-personen");

if (recipe && input) {
  const original = Number.parseInt(recipe.dataset.servings ?? "", 10);
  const storageKey = `personen:${location.pathname}`;

  const update = (): void => {
    const servings = Number.parseInt(input.value, 10);
    if (!Number.isFinite(servings) || servings < 1) return;

    for (const elem of document.querySelectorAll<HTMLElement>(
      ".aantal-personen",
    )) {
      elem.textContent = String(servings);
    }
    for (const elem of document.querySelectorAll<HTMLElement>(".hoeveelheid")) {
      elem.textContent = scaleAmount(
        elem.dataset.waarde ?? "",
        elem.dataset.eenheid ?? "",
        original,
        servings,
      );
    }
    if (servings === original) {
      sessionStorage.removeItem(storageKey);
    } else {
      sessionStorage.setItem(storageKey, String(servings));
    }
  };

  const remembered = sessionStorage.getItem(storageKey);
  if (remembered) input.value = remembered;

  input.addEventListener("input", update);
  for (const button of document.querySelectorAll<HTMLButtonElement>(
    "[data-step]",
  )) {
    button.addEventListener("click", () => {
      const step = Number.parseInt(button.dataset.step ?? "0", 10);
      const current = Number.parseInt(input.value, 10) || original;
      input.value = String(Math.max(1, current + step));
      update();
    });
  }
  update();
}
