// ---- Fixed pages -----------------------------------------------------
// Add/remove entries here to change the top-level pages.
const PAGES = [
  { id: "about",    title: "about.md",    file: "content/about.md" },
  { id: "projects", title: "projects.md", file: null }, // rendered from manifest
  { id: "contact",  title: "contact.md",  file: "content/contact.md" },
];

let projectManifest = []; // loaded from content/projects/manifest.json
let openTabs = ["about", "projects", "contact"]; // ids currently in the tab bar
let activeId = "about";

const pane = document.getElementById("pane");
const tabbar = document.getElementById("tabbar");
const sidebar = document.getElementById("sidebar");
const statusLeft = document.getElementById("status-left");
const statusRight = document.getElementById("status-right");

// ---- Markdown loading --------------------------------------------------

async function loadText(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`Could not load ${path}`);
  return res.text();
}

function escapeHtml(s) {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Inline syntax: HTML comments, **bold**, [label](url) — matched in that
// priority order so a comment's contents aren't re-processed.
const INLINE_PATTERN = /(<!--[\s\S]*?-->)|(\*\*[^*]+\*\*)|(\[[^\]]+\]\([^)]*\))/g;

function highlightInline(rawLine) {
  let out = "";
  let last = 0;
  let match;
  INLINE_PATTERN.lastIndex = 0;
  while ((match = INLINE_PATTERN.exec(rawLine))) {
    out += escapeHtml(rawLine.slice(last, match.index));
    if (match[1]) {
      out += `<span class="md-comment">${escapeHtml(match[1])}</span>`;
    } else if (match[2]) {
      out += `<span class="md-bold">${escapeHtml(match[2].slice(2, -2))}</span>`;
    } else {
      const [, label, href] = /^\[([^\]]+)\]\(([^)]*)\)$/.exec(match[3]);
      out += `<a class="md-link" href="${escapeHtml(href)}">[${escapeHtml(label)}]</a>`;
    }
    last = INLINE_PATTERN.lastIndex;
  }
  out += escapeHtml(rawLine.slice(last));
  return out;
}

// Renders raw markdown as one .md-line per source line — no block parsing,
// just per-line syntax highlighting — so the gutter numbers always match
// the file exactly.
function renderMarkdown(mdText) {
  let lines = mdText.replace(/\n$/, "").split("\n");
  lines.push("");
  return lines.map(line => {
    if (line.trim() === "") return `<div class="md-line">&nbsp;</div>`;
    const isHeading = /^#{1,2}(\s|$)/.test(line);
    const inner = highlightInline(line);
    return isHeading
      ? `<div class="md-line md-heading">${inner}</div>`
      : `<div class="md-line">${inner}</div>`;
  }).join("");
}

// ---- Routing -------------------------------------------------------------
// Hash formats:
//   #/about
//   #/projects
//   #/projects/<slug>
//   #/contact

function parseHash() {
  const hash = location.hash.replace(/^#\/?/, "");
  const parts = hash.split("/").filter(Boolean);
  if (parts.length === 0) return { id: "about" };
  if (parts[0] === "projects" && parts[1]) {
    return { id: `project:${parts[1]}`, slug: parts[1] };
  }
  return { id: parts[0] };
}

async function navigate(target, pushHash = true) {
  activeId = target.id;

  if (target.id.startsWith("project:")) {
    if (!openTabs.includes(target.id)) openTabs.push(target.id);
    if (pushHash) location.hash = `#/projects/${target.slug}`;
    await renderProject(target.slug);
  } else {
    if (pushHash) location.hash = `#/${target.id}`;
    if (target.id === "about") await renderAbout();
    else if (target.id === "projects") await renderProjectsIndex();
    else if (target.id === "contact") await renderContact();
  }

  renderTabs();
  renderSidebar();
}

window.addEventListener("hashchange", () => navigate(parseHash(), false));

// ---- Renderers -------------------------------------------------------

async function renderAbout() {
  const md = await loadText("content/about.md");
  pane.innerHTML = `<div class="pane-content"><div class="md-lines">${renderMarkdown(md)}</div></div>`;
  setStatus("about.md", md.split("\n").length);
}

async function renderContact() {
  const md = await loadText("content/contact.md");
  pane.innerHTML = `<div class="pane-content"><div class="md-lines">${renderMarkdown(md)}</div></div>`;
  setStatus("contact.md", md.split("\n").length);
}

async function renderProjectsIndex() {
  const md = await loadText("content/projects.md");
  pane.innerHTML = `<div class="pane-content"><div class="md-lines">${renderMarkdown(md)}</div></div>`;
  setStatus("projects.md", md.split("\n").length);
}

async function renderProject(slug) {
  if (projectManifest.length === 0) await loadManifest();
  const meta = projectManifest.find(p => p.slug === slug);
  if (!meta) {
    pane.innerHTML = `<div class="pane-content"><p>Project not found.</p></div>`;
    return;
  }
  const md = await loadText(`content/projects/${slug}.md`);

  const html = `
    <div class="md-lines">${renderMarkdown(md)}</div>
    <p class="links">
      ${meta.live ? `<a href="${meta.live}" target="_blank" rel="noopener">[live &#8599;]</a>` : ""}
      ${meta.source ? `<a href="${meta.source}" target="_blank" rel="noopener">[source &#8599;]</a>` : ""}
    </p>`;

  pane.innerHTML = `<div class="pane-content">${html}</div>`;
  setStatus(`${slug}.md`, md.split("\n").length);
}

async function loadManifest() {
  const res = await fetch("content/projects/manifest.json");
  projectManifest = await res.json();
}

function setStatus(filename, lines) {
  statusLeft.textContent = `NORMAL   ${filename}   utf-8`;
  statusRight.textContent = `main   self-hosted \u00b7 hetzner   ${lines} lines`;
}

// ---- Tab bar -------------------------------------------------------------

function tabMeta(id) {
  if (id.startsWith("project:")) {
    const slug = id.split(":")[1];
    const meta = projectManifest.find(p => p.slug === slug);
    return { title: meta ? `${meta.name}.md` : `${slug}.md`, closable: true };
  }
  const page = PAGES.find(p => p.id === id);
  return { title: page.title, closable: false };
}

function renderTabs() {
  tabbar.innerHTML = "";
  for (const id of openTabs) {
    const { title, closable } = tabMeta(id);
    const el = document.createElement("div");
    el.className = "tab" + (id === activeId ? " active" : "");
    el.setAttribute("role", "tab");
    el.tabIndex = 0;

    const label = document.createElement("span");
    label.textContent = title;
    el.appendChild(label);

    if (closable) {
      const close = document.createElement("span");
      close.className = "close";
      close.textContent = "\u00d7";
      close.addEventListener("click", (e) => {
        e.stopPropagation();
        closeTab(id);
      });
      el.appendChild(close);
    }

    el.addEventListener("click", () => {
      if (id.startsWith("project:")) {
        navigate({ id, slug: id.split(":")[1] });
      } else {
        navigate({ id });
      }
    });

    tabbar.appendChild(el);
  }
}

function closeTab(id) {
  openTabs = openTabs.filter(t => t !== id);
  if (activeId === id) {
    navigate({ id: "projects" });
  } else {
    renderTabs();
  }
}

// ---- Sidebar ---------------------------------------------------------

function renderSidebar() {
  sidebar.innerHTML = "";

  const root = document.createElement("div");
  root.className = "row dir";
  root.textContent = "\u25be nils/";
  sidebar.appendChild(root);

  addRow("about.md", activeId === "about", () => navigate({ id: "about" }));

  const projRow = document.createElement("div");
  projRow.className = "row";
  projRow.style.paddingLeft = "16px";
  projRow.textContent = "\u25be projects/";
  sidebar.appendChild(projRow);

  for (const p of projectManifest) {
    addRow(`${p.slug}.md`, activeId === `project:${p.slug}`, () => {
      navigate({ id: `project:${p.slug}`, slug: p.slug });
    }, true);
  }

  addRow("contact.md", activeId === "contact", () => navigate({ id: "contact" }));
}

function addRow(label, isActive, onClick, isChild = false) {
  const row = document.createElement("div");
  row.className = "row" + (isChild ? " child" : "") + (isActive ? " active" : "");
  row.textContent = label;
  row.tabIndex = 0;
  row.addEventListener("click", onClick);
  row.addEventListener("keydown", (e) => { if (e.key === "Enter") onClick(); });
  sidebar.appendChild(row);
}

// ---- Command palette (press "/") ---------------------------------------

const overlay = document.getElementById("palette-overlay");
const paletteInput = document.getElementById("palette-input");
const paletteResults = document.getElementById("palette-results");
let paletteItems = [];
let paletteSelected = 0;

function buildPaletteItems() {
  const items = PAGES.filter(p => p.id !== "projects").map(p => ({
    label: p.title, hint: "", target: { id: p.id },
  }));
  items.push({ label: "projects.md", hint: "", target: { id: "projects" } });
  for (const p of projectManifest) {
    items.push({
      label: `${p.slug}.md`,
      hint: p.stack.slice(0, 2).join(" \u00b7 "),
      target: { id: `project:${p.slug}`, slug: p.slug },
    });
  }
  return items;
}

function openPalette() {
  paletteItems = buildPaletteItems();
  paletteSelected = 0;
  paletteInput.value = "";
  overlay.hidden = false;
  paletteInput.focus();
  renderPaletteResults(paletteItems);
}

function closePalette() {
  overlay.hidden = true;
}

function renderPaletteResults(items) {
  paletteResults.innerHTML = "";
  items.forEach((item, i) => {
    const row = document.createElement("div");
    row.className = "palette-result" + (i === paletteSelected ? " selected" : "");
    row.innerHTML = `<span class="label">${item.label}</span><span>${item.hint}</span>`;
    row.addEventListener("click", () => {
      navigate(item.target);
      closePalette();
    });
    paletteResults.appendChild(row);
  });
}

function filteredPaletteItems() {
  const q = paletteInput.value.toLowerCase();
  if (!q) return paletteItems;
  return paletteItems.filter(i => i.label.toLowerCase().includes(q));
}

paletteInput.addEventListener("input", () => {
  paletteSelected = 0;
  renderPaletteResults(filteredPaletteItems());
});

document.addEventListener("keydown", (e) => {
  const typing = document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA";

  if (!overlay.hidden) {
    if (e.key === "Escape") { closePalette(); }
    else if (e.key === "ArrowDown") {
      e.preventDefault();
      const items = filteredPaletteItems();
      paletteSelected = Math.min(paletteSelected + 1, items.length - 1);
      renderPaletteResults(items);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      paletteSelected = Math.max(paletteSelected - 1, 0);
      renderPaletteResults(filteredPaletteItems());
    } else if (e.key === "Enter") {
      const items = filteredPaletteItems();
      const item = items[paletteSelected];
      if (item) { navigate(item.target); closePalette(); }
    }
    return;
  }

  if (e.key === "/" && !typing) {
    e.preventDefault();
    openPalette();
  }
});

overlay.addEventListener("click", (e) => {
  if (e.target === overlay) closePalette();
});

// ---- Boot -------------------------------------------------------------

async function boot() {
  await loadManifest();
  await navigate(parseHash(), false);
}

boot();
