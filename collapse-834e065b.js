// Double-click a sub-heading to collapse or expand its section.
// Double-click the current chapter in the sidebar to collapse or expand its list of sub-headings.
(() => {
  const main = document.querySelector("main");
  if (!main) return;

  const sectionOf = (heading) => {
    const nodes = [];
    for (let n = heading.nextElementSibling; n && !/^H[12]$/.test(n.tagName); n = n.nextElementSibling) {
      nodes.push(n);
    }
    return nodes;
  };

  const setCollapsed = (heading, collapsed) => {
    heading.classList.toggle("collapsed", collapsed);
    sectionOf(heading).forEach((n) => { n.hidden = collapsed; });
  };

  main.querySelectorAll("h2").forEach((heading) => {
    heading.title = "Double-click to collapse or expand";
    heading.addEventListener("dblclick", (event) => {
      event.preventDefault();
      window.getSelection()?.removeAllRanges();
      setCollapsed(heading, !heading.classList.contains("collapsed"));
    });
  });

  // A link to a collapsed section opens it.
  const openTarget = () => {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (!target || !main.contains(target)) return;
    const heading = target.matches("h2") ? target : null;
    if (heading && heading.classList.contains("collapsed")) setCollapsed(heading, false);
  };
  window.addEventListener("hashchange", openTarget);

  // Sidebar: the current chapter's link would only reload the page, so it toggles its sub-headings instead.
  document.addEventListener("click", (event) => {
    const link = event.target.closest("#mdbook-sidebar a.active");
    if (link && !event.target.closest(".on-this-page")) event.preventDefault();
  });
  document.addEventListener("dblclick", (event) => {
    const link = event.target.closest("#mdbook-sidebar a.active");
    if (!link || event.target.closest(".on-this-page")) return;
    event.preventDefault();
    window.getSelection()?.removeAllRanges();
    const list = document.querySelector("#mdbook-sidebar .on-this-page");
    if (list) list.hidden = !list.hidden;
  });
})();
