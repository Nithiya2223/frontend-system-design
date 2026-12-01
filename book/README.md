# Frontend System Design: Interview Revision Guide

Print-ready book (A4, PDF). Chapters are HTML files. One command builds every chapter PDF and the full book.

## Quick start: get the complete PDF of the book

You need Node.js 18 or newer, git and an internet connection for the first install.

```bash
# 1. Get the project
git clone https://github.com/Nithiya2223/frontend-system-design.git
cd frontend-system-design/book

# 2. Install once (downloads Mermaid, highlight.js, Playwright and the Chromium browser)
npm install
npx playwright install chromium

# 3. Build every chapter and the full book (takes a few minutes)
npm run build
```

The result is in `book/output/`:

| File | What it is |
| --- | --- |
| `Frontend-System-Design-Book.pdf` | The complete book: cover, table of contents with page numbers, list of figures, all chapters, diagrams drawn |
| `Chapter-01-networking.pdf` ... `Chapter-07-testing.pdf` | One PDF per chapter |

If the build stops, it prints which check failed (for example a diagram that is too wide, a figure that is never referenced, or a table that splits across pages). Fix that item and run `npm run build` again.

**Preview PDFs without diagrams.** The files named `PREVIEW-...-NO-DIAGRAMS.pdf` in `output/` are committed to the repository. They were made without Mermaid, so each diagram shows as its source text. They are useful for reading the text and checking page numbers, and are not the final book.

**Troubleshooting**

| Problem | What to do |
| --- | --- |
| `npx playwright install chromium` fails or Chromium is missing | Run it again with internet access. On Linux add `--with-deps` |
| A Chromium is already installed elsewhere | Set `CHROMIUM_PATH=/path/to/chromium` before `npm run build` |
| `npm run build` fails with a message | The build checks its own work. Read the message, fix the named item and rebuild |
| The `node` version is too old | Install Node 18 or newer (`node -v` shows it) |

**Run the code examples.** Each chapter has runnable examples in `book/code/<chapter>/`, with a `README.md` that lists them.

```bash
cd code/06-accessibility
npm install
npx playwright install chromium     # only the browser demos need this
node a11y-tree.js
```

## Install (once)

```bash
cd book
npm install
npx playwright install chromium
```

## Build

```bash
npm run build
```

Output goes to `output/`:

| File | Content |
| --- | --- |
| `Chapter-NN-<slug>.pdf` | One chapter |
| `Frontend-System-Design-Book.pdf` | Cover, table of contents with page numbers, all chapters |

The build needs no internet once `npm install` has run. Mermaid is rendered from the local `node_modules/mermaid` bundle.
Set `CHROMIUM_PATH` to use a specific Chromium binary instead of Playwright's.

## Layout

```
book/
  src/book.css           shared print stylesheet (A4, margins, callouts, notes box)
  src/book.json          cover title, subtitle, tagline
  src/chapters.json      chapter roadmap and status
  src/chapters/NN-slug.html   one file per chapter
  src/fonts/             bundled Source Code Pro (SIL OFL)
  code/<chapter>/        runnable examples (node code/00-sample/debounce.js)
  build/build.js         the pipeline
  tools/                 helpers: chapter audit, diagram size estimate, offline preview (see below)
  output/                generated PDFs
  STYLE.md               content rules every chapter follows
```

## Writing a chapter

Follow `STYLE.md`. Create `src/chapters/NN-slug.html` listed in `src/chapters.json`. Start with one `<h1>`.
The build numbers topics (`<h2>`), subtopics (`<h3>`) and figures, and adds the running header, page footer, TOC, List of figures and the lined Notes box.

| Element | Markup |
| --- | --- |
| Diagram | `<figure class="diagram"><pre class="mermaid">flowchart LR ...</pre><figcaption>Figure 1.1: ...</figcaption></figure>` (write `&lt;` for `<`) |
| Code, inline | `<pre><code class="language-javascript">...escaped code...</code></pre>` |
| Code, from file | `<pre><code class="language-javascript" data-src="01-rendering/example.js"></code></pre>` (path is relative to `code/`) |
| Callouts | `<aside class="callout key-idea">`, `common-mistake`, or `interview-tip` |
| Cheat sheet | `<section class="cheatsheet"><h2>One-page cheat sheet</h2>...</section>` (starts on its own page) |

Code blocks over 30 lines may split across pages. Shorter ones, tables and diagrams never do. Long lines wrap.

## How the pipeline works

1. `highlight.js` highlights code at build time. Tokens use weight, italics and underline, not colour.
2. Headless Chromium renders each `pre.mermaid` to inline SVG with a greyscale theme.
3. Each chapter is printed to PDF, and its pages are counted.
4. The full book is printed with a TOC and List of figures. Page numbers are read back from the PDF's named destinations, and the book is re-rendered until they are stable.
5. Checks that fail the build: reference rows without a direction label, duplicate indexed headers, unknown section references, Mermaid diagrams over 12 nodes or with unlabelled arrows, unreferenced or unknown figure references, and any figure, table, short code block, callout or cheat sheet that crosses a page.

Headers and page numbers are CSS `@page` margin boxes, so they need a recent Chromium (131 or newer).
The TOC lists chapters only, not sub-headings.

## Checking a chapter

```bash
python3 tools/audit-chapter.py src/chapters/01-networking.html   # structure, answer length, typed numbers, code files
python3 tools/estimate-diagram-size.py src/chapters/01-networking.html   # rough print size of diagram text
python3 tools/check-overlap.py src/chapters/01-networking.html src/chapters/02-security.html   # prose repeated from another chapter
KEEP_BUILD=1 bash tools/offline-preview/run.sh   # then:
python3 tools/verify-toc.py output/PREVIEW-Frontend-System-Design-Book-NO-DIAGRAMS.pdf   # contents and list of figures vs the real PDF pages
```

The build itself also warns (it does not fail) when a diagram prints below 8 pt or an interview answer is outside 200 to 340 words.

## No network? Offline preview

When `npm install` is impossible, `bash tools/offline-preview/run.sh` runs the real build with stand-ins for Mermaid and highlight.js. It checks layout, numbering, the table of contents, the header index and page splitting. It does **not** render or syntax-check any diagram. Its output files are named `PREVIEW-...-NO-DIAGRAMS.pdf`. They are never the final book.
The script refuses to run if the real dependencies are installed.

## Known limits

- Mermaid rendering and text size are verified only by a real build. Until one has run, treat diagram syntax and legibility as unverified. The sources were checked for known hazards, but not rendered.
- `mermaid/dist/mermaid.min.js` is assumed to exist in Mermaid 11 (VERIFY after `npm install`). The `flowchart.htmlLabels` option may print a deprecation notice in newer Mermaid versions.
- The page numbers in the table of contents and the header index are read from the PDF itself and re-checked. They are only valid for the PDF they were built in.
- PDF previews are committed to git. Each commit adds several MB, so consider deleting them from the repository once the real PDFs can be built.

## Chapter 3 (Performance)
Source: `src/chapters/03-performance.html`. Runnable examples: `code/03-performance/` (see its README). Browser demos need Playwright (`npm install` there). Preview PDFs without rendered diagrams: `output/PREVIEW-Chapter-03-performance-NO-DIAGRAMS.pdf` and `output/PREVIEW-Frontend-System-Design-Book-NO-DIAGRAMS.pdf`. The real PDFs (`Chapter-03-performance.pdf`, `Frontend-System-Design-Book.pdf`) need `npm install && npm run build` on a machine with npm access.

## Chapter 4 (Database and Caching)
Source: `src/chapters/04-database-caching.html`. Runnable examples: `code/04-database-caching/` (see its README). Preview PDFs without rendered diagrams: `output/PREVIEW-Chapter-04-database-caching-NO-DIAGRAMS.pdf` and `output/PREVIEW-Frontend-System-Design-Book-NO-DIAGRAMS.pdf` (Chapters 1 to 4). The real PDFs need `npm install && npm run build` on a machine with npm access.

## Chapter 5 (Logging and Monitoring)
Source: `src/chapters/05-logging-monitoring.html`. Runnable examples: `code/05-logging-monitoring/` (see its README). Preview PDFs without rendered diagrams: `output/PREVIEW-Chapter-05-logging-monitoring-NO-DIAGRAMS.pdf` and `output/PREVIEW-Frontend-System-Design-Book-NO-DIAGRAMS.pdf` (Chapters 1 to 5). The real PDFs need `npm install && npm run build` on a machine with npm access.

## Chapter 6 (Accessibility)
Source: `src/chapters/06-accessibility.html`. Runnable examples: `code/06-accessibility/` (see its README). Preview PDFs without rendered diagrams: `output/PREVIEW-Chapter-06-accessibility-NO-DIAGRAMS.pdf` and `output/PREVIEW-Frontend-System-Design-Book-NO-DIAGRAMS.pdf` (Chapters 1 to 6). The real PDFs need `npm install && npm run build` on a machine with npm access.

## Chapter 7 (Testing)
Source: `src/chapters/07-testing.html`. Runnable examples: `code/07-testing/` (see its README). Preview PDFs without rendered diagrams: `output/PREVIEW-Chapter-07-testing-NO-DIAGRAMS.pdf` and `output/PREVIEW-Frontend-System-Design-Book-NO-DIAGRAMS.pdf` (Chapters 1 to 7). The real PDFs need `npm install && npm run build` on a machine with npm access.
