/** Live zoeken in het overzicht, zonder de pagina te herladen. */
const input = document.querySelector<HTMLInputElement>("#zoeken");
const noResults = document.querySelector<HTMLElement>("#geen-resultaten");

if (input) {
  const filter = (): void => {
    const needle = input.value.trim().toLowerCase();
    let anyVisible = false;

    for (const section of document.querySelectorAll<HTMLElement>(
      "[data-category-section]",
    )) {
      let sectionVisible = false;
      for (const card of section.querySelectorAll<HTMLElement>(
        "[data-recipe]",
      )) {
        const match = !needle || (card.dataset.search ?? "").includes(needle);
        card.hidden = !match;
        sectionVisible ||= match;
      }
      section.hidden = !sectionVisible;
      anyVisible ||= sectionVisible;
    }
    if (noResults) noResults.hidden = anyVisible;

    const url = new URL(location.href);
    if (needle) url.searchParams.set("q", input.value.trim());
    else url.searchParams.delete("q");
    history.replaceState(null, "", url);
  };

  input.addEventListener("input", filter);
  input.form?.addEventListener("submit", (event) => {
    event.preventDefault();
    filter();
  });
}
