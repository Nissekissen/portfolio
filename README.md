# nils' portfolio

Static site, no build step. Content lives in plain markdown files in
`content/`; `js/app.js` fetches and renders them client-side.

## Editing content

- `content/about.md`, `content/contact.md`, `content/projects.md` — edit
  directly, plain markdown.
- `content/projects/manifest.json` — drives the sidebar, tabs, and each
  project page's live/source links and stack (used by the command
  palette). Leave `"live"` or `"source"` as an empty string to hide that
  link.
- Adding a project touches three spots: an entry in `manifest.json`, a
  matching `content/projects/<slug>.md` file, and a line for it in
  `content/projects.md`.

## Running locally

Browsers block `fetch()` on `file://` URLs, so you need a tiny local
server, not just opening `index.html` directly:

```
cd portfolio
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Deploying to GitHub Pages

1. Push this folder to a GitHub repo (as the repo root, or into `/docs`
   and point Pages at that folder — either works).
2. Repo Settings → Pages → set the source branch (and folder, if using
   `/docs`).
3. Your site is live at `https://<username>.github.io/<repo>/`.

## Pointing your own domain at it

1. In Settings → Pages, enter your custom domain. GitHub will create a
   `CNAME` file in the repo containing just that domain name — don't hand
   -write one with comments in it, GitHub reads the raw contents literally.
2. At your DNS provider (Cloudflare, in your case):
   - **Subdomain** (e.g. `portfolio.yourdomain.com`): one `CNAME` record
     pointing to `<username>.github.io`.
   - **Apex domain** (`yourdomain.com`): GitHub currently publishes a set
     of `A` records to point the apex at — check
     [GitHub's custom domain docs](https://docs.github.com/en/pages/configuring-a-custom-domain-for-your-github-pages-site)
     for the current IPs, since these can change.
3. If you're on Cloudflare, keep the proxy (orange cloud) off, or on —
   either works, but start with it off while you confirm the cert issues
   correctly, then turn proxying back on if you want it.
4. Tick "Enforce HTTPS" in the Pages settings once the cert is issued.

## Structure

```
index.html          shell: tabs, sidebar, pane, status bar, command palette
css/style.css        theme + layout
js/app.js             router, markdown rendering, sidebar, palette
content/
  about.md
  contact.md
  projects.md         the projects list page
  projects/
    manifest.json    project list — name, stack, links
    <slug>.md        one file per project, plain prose
```

## Notes

- Navigation is hash-based (`#/about`, `#/projects/receptbasen`), so
  GitHub Pages needs no server-side routing rules.
- Press `/` anywhere to open the quick-jump command palette.
- Markdown files are rendered literally, one source line per line (no
  block parsing, no external library) — `js/app.js`'s `renderMarkdown`
  applies syntax highlighting only: `#`/`##` lines, `**bold**`,
  `<!-- comments -->`, and `[label](url)` links.
