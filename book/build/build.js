#!/usr/bin/env node
/**
 * Build pipeline: chapter HTML  ->  highlighted code + Mermaid SVG  ->  PDFs.
 *
 *   npm run build
 *
 * Outputs (in /book/output):
 *   Chapter-NN-<slug>.pdf              one per chapter
 *   Frontend-System-Design-Book.pdf    cover + table of contents + list of figures + all chapters
 *
 * Steps
 *   1. Discover src/chapters/NN-<slug>.html (sorted by NN); check against src/chapters.json.
 *   2. Lint Mermaid sources (max 12 nodes, every arrow labelled).
 *   3. Highlight code with highlight.js; render Mermaid to inline SVG (local bundle, no network).
 *   4. Number headings (1.2, 1.2.3) and figures (Figure 1.2.3), fill in figure references.
 *   5. Print every chapter to PDF; verify no figure/table/short code block/callout crosses a page.
 *   6. Print the full book. TOC and List of figures page numbers are read back from the PDF
 *      (named destinations) and the result is verified against a second render.
 */
'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
const SRC = path.join(ROOT, 'src');
const CHAPTERS_DIR = path.join(SRC, 'chapters');
const CODE_DIR = path.join(ROOT, 'code');
const OUT = path.join(ROOT, 'output');
const TMP = path.join(ROOT, '.build');
const BOOK_PDF = 'Frontend-System-Design-Book.pdf';

const LONG_CODE_LINES = 30; // blocks longer than this may split across pages
const MAX_DIAGRAM_NODES = 12;

function fail(message) {
  console.error(`\nBUILD FAILED: ${message}\n`);
  process.exit(1);
}

/* ------------------------------ dependencies ------------------------------ */

function requireOrFail(name) {
  try {
    return require(name);
  } catch (e) {
    if (e.code === 'MODULE_NOT_FOUND') fail(`Cannot load "${name}". Run "npm install" in ${ROOT} first.`);
    throw e;
  }
}

function loadPlaywright() {
  for (const name of ['playwright', 'playwright-core']) {
    try {
      return require(name);
    } catch (e) {
      if (e.code !== 'MODULE_NOT_FOUND') throw e;
    }
  }
  return fail('Cannot load "playwright". Run "npm install" in ' + ROOT + ' first.');
}

/** Locate the local Mermaid browser bundle without relying on package "exports". */
function findMermaidBundle() {
  for (const dir of require.resolve.paths('mermaid') || []) {
    const candidate = path.join(dir, 'mermaid', 'dist', 'mermaid.min.js');
    if (fs.existsSync(candidate)) return candidate;
  }
  return fail('Cannot find mermaid/dist/mermaid.min.js. Run "npm install" in ' + ROOT + ' first.');
}

/* --------------------------------- helpers -------------------------------- */

const decodeEntities = (s) =>
  s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&');

const escapeHtml = (s) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const escapeCssString = (s) =>
  s.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ');

/* ------------------------------ PDF inspection ----------------------------- */
/* Chromium (Skia) writes plain, uncompressed PDF objects, so a light parser is enough. */

/**
 * Returns { pageCount, pageOfDest: Map<anchorId, 1-based page> }.
 * Named destinations exist for every anchor that some <a href="#id"> links to.
 */
function inspectPdf(buffer) {
  const text = buffer.toString('latin1');
  const objs = new Map();
  const objRe = /(\d+) 0 obj\s([\s\S]*?)endobj/g;
  let m;
  while ((m = objRe.exec(text))) objs.set(Number(m[1]), m[2]);

  let catalog = null;
  for (const body of objs.values()) {
    if (/\/Type\s*\/Catalog/.test(body)) {
      catalog = body;
      break;
    }
  }
  if (!catalog) throw new Error('PDF has no catalog object');

  const pageIndex = new Map();
  const walk = (num) => {
    const body = objs.get(num) || '';
    if (/\/Type\s*\/Pages(?![A-Za-z])/.test(body)) {
      const kids = /\/Kids\s*\[([^\]]*)\]/.exec(body);
      for (const k of (kids ? kids[1] : '').matchAll(/(\d+) 0 R/g)) walk(Number(k[1]));
    } else if (/\/Type\s*\/Page(?![A-Za-z])/.test(body)) {
      pageIndex.set(num, pageIndex.size + 1);
    }
  };
  walk(Number(/\/Pages\s+(\d+) 0 R/.exec(catalog)[1]));

  const pageOfDest = new Map();
  const dests = /\/Dests\s+(\d+) 0 R/.exec(catalog);
  if (dests) {
    const body = objs.get(Number(dests[1])) || '';
    for (const d of body.matchAll(/\/([^\s/[\]<>()]+)\s*\[\s*(\d+) 0 R/g)) {
      if (pageIndex.has(Number(d[2]))) pageOfDest.set(d[1], pageIndex.get(Number(d[2])));
    }
  }
  return { pageCount: pageIndex.size, pageOfDest };
}

/** Every marked block (figure, table, short code, callout, cheat sheet) must start and end on one page. */
function findSplits(info, chapters) {
  const problems = [];
  for (const c of chapters) {
    for (const mk of c.marks) {
      const a = info.pageOfDest.get(mk.start);
      const b = info.pageOfDest.get(mk.end);
      if (a === undefined || b === undefined) problems.push(`${c.file}: cannot locate ${mk.kind} "${mk.label}"`);
      else if (a !== b) problems.push(`${c.file}: ${mk.kind} "${mk.label}" is split across pages ${a} and ${b}`);
    }
  }
  return problems;
}

/* ------------------------------ chapter model ----------------------------- */

function discoverChapters() {
  const roadmap = JSON.parse(fs.readFileSync(path.join(SRC, 'chapters.json'), 'utf8')).chapters;
  const files = fs
    .readdirSync(CHAPTERS_DIR)
    .map((f) => ({ f, m: /^(\d+)-([a-z0-9-]+)\.html$/.exec(f) }))
    .filter((x) => x.m)
    .sort((a, b) => Number(a.m[1]) - Number(b.m[1]));

  if (files.length === 0) fail(`No chapters found in ${CHAPTERS_DIR} (expected NN-slug.html).`);

  return files.map(({ f, m }) => {
    const source = fs.readFileSync(path.join(CHAPTERS_DIR, f), 'utf8');
    const h1 = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(source);
    if (!h1) fail(`${f}: every chapter needs an <h1> with the chapter title.`);
    const number = Number(m[1]);
    const entry = roadmap.find((r) => r.number === number);
    if (!entry) fail(`${f}: chapter ${number} is not listed in src/chapters.json.`);
    if (entry.slug !== m[2]) fail(`${f}: slug "${m[2]}" differs from chapters.json ("${entry.slug}").`);
    const num = String(number).padStart(2, '0');
    return {
      file: f,
      id: `ch${num}`,
      number,
      num,
      slug: m[2],
      title: decodeEntities(h1[1].replace(/<[^>]+>/g, '').trim()),
      source,
      pdfName: `Chapter-${num}-${m[2]}.pdf`,
    };
  });
}

/* ---------------------------- Mermaid lint (rules) ------------------------- */

const ARROW = /(-->|---|==>|-\.->|<-->)/;

/** Enforces the STYLE.md diagram rules that can be checked without rendering. */
function lintMermaid(def) {
  const problems = [];
  const lines = def
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);
  const type = (lines[0] || '').split(/\s+/)[0];

  if (type === 'flowchart' || type === 'graph') {
    const ids = new Set();
    for (const l of lines.slice(1)) {
      if (/^(subgraph|end$|direction|classDef|class |style|linkStyle|%%)/.test(l)) continue;
      if (/(-->|---|==>|-\.->)(?!\|)/.test(l)) problems.push(`unlabelled arrow: ${l}`);
      for (const seg of l.split(/\s*(?:-->|---|==>|-\.->)(?:\|(?:"[^"]*"|[^|]*)\|)?\s*/)) {
        const id = /^([A-Za-z_][\w]*)/.exec(seg.trim());
        if (id) ids.add(id[1]);
      }
    }
    if (ids.size > MAX_DIAGRAM_NODES) problems.push(`${ids.size} nodes (max ${MAX_DIAGRAM_NODES})`);
  } else if (type === 'sequenceDiagram') {
    const parts = new Set();
    for (const l of lines.slice(1)) {
      const p = /^(?:participant|actor)\s+(\w+)/.exec(l);
      if (p) parts.add(p[1]);
      if (/^\w+\s*(-->>|->>|--x|-x|--\)|-\)|-->|->)/.test(l) && !/:\s*\S/.test(l)) problems.push(`unlabelled message: ${l}`);
    }
    if (parts.size > MAX_DIAGRAM_NODES) problems.push(`${parts.size} participants (max ${MAX_DIAGRAM_NODES})`);
  } else if (type === 'stateDiagram-v2' || type === 'stateDiagram') {
    const states = new Set();
    for (const l of lines.slice(1)) {
      if (!l.includes('-->')) continue;
      if (!/:\s*\S/.test(l)) problems.push(`unlabelled transition: ${l}`);
      for (const seg of l.split(/\s*-->\s*/)) {
        const id = /^([A-Za-z_][\w]*)/.exec(seg.trim());
        if (id) states.add(id[1]);
      }
    }
    if (states.size > MAX_DIAGRAM_NODES) problems.push(`${states.size} states (max ${MAX_DIAGRAM_NODES})`);
  } else {
    problems.push(`unsupported diagram type "${type}" (use flowchart, sequenceDiagram or stateDiagram-v2)`);
  }
  return problems;
}

function lintChapter(chapter) {
  const problems = [];
  const re = /<pre[^>]*class="[^"]*\bmermaid\b[^"]*"[^>]*>([\s\S]*?)<\/pre>/g;
  let m;
  let n = 0;
  while ((m = re.exec(chapter.source))) {
    n += 1;
    for (const p of lintMermaid(decodeEntities(m[1]))) problems.push(`${chapter.file}: diagram #${n}: ${p}`);
  }
  return problems;
}

/* ------------------------------ code highlighting -------------------------- */

/** Highlight every <pre><code class="language-x"> block (optionally loading code/<data-src>). */
function highlightCode(chapter, hljs) {
  const re = /<pre>\s*<code([^>]*)>([\s\S]*?)<\/code>\s*<\/pre>/g;
  return chapter.source.replace(re, (whole, attrs, body) => {
    const lang = /class="[^"]*\blanguage-([\w+-]+)/.exec(attrs);
    if (!lang) fail(`${chapter.file}: <code> block without a class="language-xxx".`);
    const language = lang[1];
    if (!hljs.getLanguage(language)) fail(`${chapter.file}: highlight.js has no language "${language}".`);

    let raw;
    const src = /data-src="([^"]+)"/.exec(attrs);
    if (src) {
      const full = path.resolve(CODE_DIR, src[1]);
      if (!full.startsWith(CODE_DIR + path.sep)) fail(`${chapter.file}: data-src must stay inside /code.`);
      if (!fs.existsSync(full)) fail(`${chapter.file}: data-src file not found: code/${src[1]}`);
      raw = fs.readFileSync(full, 'utf8');
    } else {
      raw = decodeEntities(body);
    }
    raw = raw.replace(/^\n+/, '').replace(/\s+$/, '');

    const html = hljs.highlight(raw, { language, ignoreIllegals: true }).value;
    const long = raw.split('\n').length > LONG_CODE_LINES ? ' long' : '';
    const label = src ? ` data-file="code/${escapeHtml(src[1])}"` : '';
    return `<div class="codeblock${long}"${label}><pre><code class="hljs language-${language}">${html}</code></pre></div>`;
  });
}

const MERMAID_CONFIG = {
  startOnLoad: false,
  theme: 'base', // greys only, so diagrams survive black-and-white printing
  securityLevel: 'strict',
  themeVariables: {
    fontFamily: '"Noto Sans", "Helvetica Neue", Helvetica, Arial, sans-serif',
    fontSize: '16px',
    background: '#ffffff',
    primaryColor: '#ffffff',
    primaryTextColor: '#000000',
    primaryBorderColor: '#000000',
    secondaryColor: '#eeeeee',
    secondaryTextColor: '#000000',
    secondaryBorderColor: '#000000',
    tertiaryColor: '#ffffff',
    tertiaryTextColor: '#000000',
    tertiaryBorderColor: '#000000',
    lineColor: '#000000',
    textColor: '#000000',
    mainBkg: '#ffffff',
    nodeBorder: '#000000',
    clusterBkg: '#f2f2f2',
    clusterBorder: '#000000',
    edgeLabelBackground: '#ffffff',
    noteBkgColor: '#f2f2f2',
    noteTextColor: '#000000',
    noteBorderColor: '#000000',
    actorBkg: '#ffffff',
    actorBorder: '#000000',
    actorTextColor: '#000000',
    actorLineColor: '#000000',
    signalColor: '#000000',
    signalTextColor: '#000000',
    labelBoxBkgColor: '#ffffff',
    labelBoxBorderColor: '#000000',
    labelTextColor: '#000000',
    loopTextColor: '#000000',
    activationBkgColor: '#e5e5e5',
    activationBorderColor: '#000000',
  },
  flowchart: { htmlLabels: false, useMaxWidth: true, curve: 'basis' },
  // Narrower participant boxes and wrapped message text keep sequence diagrams from growing wider than the page.
  sequence: { useMaxWidth: true, width: 120, actorMargin: 30, wrap: true, wrapPadding: 8 },
};

/* ------------------- in-browser numbering, figures, markers ---------------- */

/**
 * Runs inside the page after Mermaid has rendered. Must be self-contained.
 * `external` holds the section and figure labels of earlier chapters, so a later chapter can refer to them
 * ("see section 1.4.4") and the build writes the right number.
 */
function decorateInPage({ chapterNo, external }) {
  const root = document.getElementById('chapter');
  const headings = [];
  const figures = [];
  const marks = [];
  const headerRows = [];
  const labels = new Map(); // figure id -> "Figure 1.2.3"
  const secLabels = new Map(); // heading id -> "1.2.3"
  let part = 0;
  let topic = 0;
  let sub = 0;
  let sub4 = 0;
  let fig = 0;
  let inTopic = false;

  const numbered = (el, label, level) => {
    el.insertAdjacentHTML('afterbegin', `<span class="num">${label}</span>`);
    secLabels.set(el.id, label);
    headings.push({ level, id: el.id, text: `${label}  ${el.textContent.replace(label, '').trim()}`, label });
  };

  for (const el of Array.from(root.querySelectorAll('h2, h3, h4.sub, figure.diagram'))) {
    if (el.tagName === 'H2') {
      if (el.classList.contains('part')) {
        part += 1;
        inTopic = false;
        el.id = el.id || `p-${chapterNo}-${part}`;
        headings.push({ level: 2, id: el.id, text: el.textContent.trim() });
      } else {
        topic += 1;
        sub = 0;
        sub4 = 0;
        fig = 0;
        inTopic = true;
        el.id = el.id || `h-${chapterNo}-${topic}`;
        numbered(el, `${chapterNo}.${topic}`, 2);
      }
    } else if (el.tagName === 'H3') {
      if (!inTopic || el.classList.contains('q')) continue;
      sub += 1;
      sub4 = 0;
      el.id = el.id || `h-${chapterNo}-${topic}-${sub}`;
      numbered(el, `${chapterNo}.${topic}.${sub}`, 3);
    } else if (el.tagName === 'H4') {
      if (!inTopic || sub === 0) throw new Error(`h4.sub "${el.textContent.trim()}" must sit inside a numbered subtopic`);
      sub4 += 1;
      el.id = el.id || `h-${chapterNo}-${topic}-${sub}-${sub4}`;
      numbered(el, `${chapterNo}.${topic}.${sub}.${sub4}`, 4);
    } else {
      fig += 1;
      const label = `Figure ${chapterNo}.${inTopic ? topic : 0}.${fig}`;
      if (!el.id) throw new Error(`a figure in topic ${topic} has no id (needed for references)`);
      const cap = el.querySelector('figcaption');
      if (!cap) throw new Error(`figure #${el.id} has no <figcaption>`);
      const captionText = cap.textContent.trim();
      cap.innerHTML = `<span class="figlabel">${label}.</span> ${cap.innerHTML}`;
      labels.set(el.id, label);
      figures.push({ id: el.id, label, caption: captionText });
    }
  }

  const referenced = new Set();
  for (const a of Array.from(root.querySelectorAll('a.figref'))) {
    const id = (a.getAttribute('href') || '').slice(1);
    if (labels.has(id)) {
      a.textContent = labels.get(id);
      referenced.add(id);
    } else if (external.fig[id]) {
      a.textContent = external.fig[id]; // a figure in an earlier chapter
    } else {
      throw new Error(`figure reference to unknown figure "#${id}"`);
    }
  }
  const unreferenced = figures.filter((f) => !referenced.has(f.id)).map((f) => f.label);
  if (unreferenced.length) throw new Error(`figures never referenced in the text: ${unreferenced.join(', ')}`);

  for (const a of Array.from(root.querySelectorAll('a.secref, a.numref'))) {
    const id = (a.getAttribute('href') || '').slice(1);
    const label = secLabels.get(id) || external.sec[id];
    if (!label) throw new Error(`section reference to unknown heading "#${id}"`);
    // secref reads "section 1.2.8"; numref gives just "1.2.8" (for lists and notes).
    a.textContent = a.classList.contains('numref') ? label : `section ${label}`;
  }

  /* Header reference tables: every row needs a direction label; every header gets an index anchor. */
  const DIRS = ['REQUEST', 'RESPONSE', 'BOTH'];
  const slug = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const seenHeaders = new Set();
  const rowText = (tr) => tr.textContent.replace(/\s+/g, ' ').trim().slice(0, 50);
  for (const table of Array.from(root.querySelectorAll('table.ref, table.annot'))) {
    const isRef = table.classList.contains('ref');
    // "annot" is also just a style name. A non-reference table must carry direction labels only if it opts in
    // by labelling at least one row; reference tables (class "ref") are always checked.
    if (!isRef && !table.querySelector('tbody tr[data-dir]')) continue;
    for (const tr of Array.from(table.querySelectorAll('tbody tr'))) {
      const dir = tr.dataset.dir;
      if (!DIRS.includes(dir)) throw new Error(`row without a direction (REQUEST, RESPONSE or BOTH): "${rowText(tr)}"`);
      const cell = tr.querySelector('td.dir');
      if (!cell || cell.textContent.trim() !== dir) {
        throw new Error(`direction cell missing, or different from data-dir="${dir}": "${rowText(tr)}"`);
      }
      if (!isRef || !tr.dataset.header) continue;
      const name = tr.dataset.header;
      const id = `hdr-${slug(name)}`;
      if (seenHeaders.has(id)) throw new Error(`header listed twice in the reference: ${name}`);
      seenHeaders.add(id);
      const group = tr.parentElement.classList.contains('grp') ? tr.parentElement.lastElementChild : tr;
      const s = document.createElement('span');
      const e = document.createElement('span');
      s.id = id;
      e.id = `${id}-e`;
      s.className = e.className = 'pgm';
      tr.firstElementChild.prepend(s);
      group.lastElementChild.append(e);
      headerRows.push({ id, name, dir });
      marks.push({ start: s.id, end: e.id, kind: 'header row', label: name });
    }
  }

  let n = 0;
  const blocks = root.querySelectorAll(
    'figure.diagram, table:not(.ref):not(.index), .codeblock:not(.long), .callout, section.cheatsheet'
  );
  for (const el of Array.from(blocks)) {
    n += 1;
    const s = document.createElement('span');
    const e = document.createElement('span');
    s.id = `mk-${chapterNo}-${n}-s`; // chapter number keeps marker ids unique in the full book
    e.id = `mk-${chapterNo}-${n}-e`;
    s.className = e.className = 'pgm';
    if (el.tagName === 'TABLE') {
      const cells = el.querySelectorAll('th, td');
      cells[0].prepend(s);
      cells[cells.length - 1].append(e);
    } else {
      el.prepend(s);
      el.append(e);
    }
    const labelEl = el.querySelector('figcaption') || el.querySelector('caption') || el.querySelector('h2');
    let kind = el.tagName === 'FIGURE' ? 'figure' : el.tagName === 'TABLE' ? 'table' : 'block';
    if (el.classList.contains('codeblock')) kind = 'code block';
    if (el.classList.contains('callout')) kind = 'callout';
    if (el.classList.contains('cheatsheet')) kind = 'cheat sheet';
    marks.push({
      start: s.id,
      end: e.id,
      kind,
      label: ((labelEl && labelEl.textContent) || el.textContent).replace(/\s+/g, ' ').trim().slice(0, 60),
    });
  }

  /* Interview answers: 200 to 340 words is about 1.5 to 2.5 minutes at 130 to 150 words per minute. */
  const answerWords = Array.from(root.querySelectorAll('.qa')).map((qa) => ({
    q: (qa.querySelector('h3.q') || { textContent: '' }).textContent.trim().slice(0, 70),
    words: ((qa.querySelector('.answer') || { textContent: '' }).textContent.match(/\S+/g) || []).length,
  }));

  /* Diagram legibility: Mermaid draws text at 16 px in SVG units; the SVG is then scaled to fit the text column. */
  const TEXT_WIDTH_PX = (162 / 25.4) * 96; // A4 width 210 mm minus margins 32 mm and 16 mm
  const MAX_HEIGHT_PX = (175 / 25.4) * 96; // book.css: figure.diagram svg max-height
  const legibility = [];
  for (const f of Array.from(root.querySelectorAll('figure.diagram'))) {
    const svg = f.querySelector('.mermaid-svg svg');
    if (svg && svg.getAttribute('data-stub')) continue; // offline preview placeholders have no real size
    const vb = svg && (svg.getAttribute('viewBox') || '').split(/[\s,]+/).map(Number);
    if (!vb || vb.length !== 4 || !(vb[2] > 0)) continue;
    const widthScale = Math.min(TEXT_WIDTH_PX, vb[2] * 1.3) / vb[2];
    const scale = Math.min(widthScale, MAX_HEIGHT_PX / vb[3]);
    legibility.push({ id: f.id, pt: Math.round(16 * scale * 0.75 * 10) / 10, vbWidth: Math.round(vb[2]) });
  }

  return {
    html: root.innerHTML,
    headings,
    figures,
    marks,
    headerRows,
    answerWords,
    legibility,
    secLabelsOut: Object.fromEntries(secLabels),
    figLabelsOut: Object.fromEntries(labels),
  };
}

/* ------------------------------- HTML pieces ------------------------------ */

const NOTES_HTML = `<section class="notes"><h2 class="part notes-title">Notes</h2><div class="lines"></div></section>`;

function pageCss(chapters) {
  return chapters
    .map(
      (c) =>
        `@page ${c.id} { @top-center { content: "${escapeCssString(c.title)}"; } }\n` +
        `section.pg-${c.id} { page: ${c.id}; }`
    )
    .join('\n');
}

function documentHtml(title, chapters, body) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(title)}</title>
<link rel="stylesheet" href="../src/book.css">
<style>
${pageCss(chapters)}
</style></head>
<body>
${body}
</body></html>`;
}

/** Hidden links so Chromium records a page destination for every marker. */
const markerLinks = (c) =>
  `<div class="pgm-links">${c.marks
    .map((m) => `<a href="#${m.start}"></a><a href="#${m.end}"></a>`)
    .join('')}</div>`;

const INDEX_MARK = '<!--HEADER-INDEX-->';

/** Alphabetical quick-lookup table of every header in the reference, with printed page numbers. */
function headerIndexHtml(c, pageOf) {
  if (!c.headerRows || !c.headerRows.length) return '';
  const rows = [...c.headerRows].sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }));
  const body = rows
    .map(
      (r) =>
        `<tr><td><strong>${escapeHtml(r.name)}</strong></td><td class="dir"><strong>${r.dir}</strong></td>` +
        `<td class="pg"><a href="#${r.id}">${pageOf(r.id)}</a></td></tr>`
    )
    .join('\n');
  return (
    `<table class="index"><caption>Quick-lookup index: every header in this reference, A to Z. ` +
    `Page numbers are the numbers printed in the footer.</caption>` +
    `<thead><tr><th>Header</th><th>Direction</th><th>Page</th></tr></thead><tbody>\n${body}\n</tbody></table>`
  );
}

const chapterSection = (c, pageOf) =>
  `<section class="chapter pg-${c.id}" id="${c.id}">\n${c.html.replace(INDEX_MARK, headerIndexHtml(c, pageOf))}\n${NOTES_HTML}\n${markerLinks(c)}\n</section>`;

function coverHtml(meta) {
  return `<section class="cover">
<div class="bar"></div>
<h1>${escapeHtml(meta.title)}</h1>
<p class="subtitle">${escapeHtml(meta.subtitle)}</p>
<p class="tagline">${escapeHtml(meta.tagline || '')}</p>
</section>`;
}

/** Table of contents (chapter, topics, subtopics) followed by each chapter's list of figures. */
function tocHtml(chapters, pageOf) {
  const row = (cls, id, text) =>
    `<li class="${cls}"><a href="#${id}"><span class="t">${escapeHtml(text)}</span><span class="dots"></span><span class="p">${pageOf(id)}</span></a></li>`;
  const parts = chapters.map((c) => {
    const rows = [row('l0', c.id, c.title)];
    for (const h of c.headings) rows.push(row({ 2: 'l1', 3: 'l2', 4: 'l3' }[h.level], h.id, h.text));
    const figs = c.figures.map((f) => row('lf', f.id, `${f.label}  ${f.caption}`));
    return (
      `<ol class="toc-list">\n${rows.join('\n')}\n</ol>` +
      (figs.length
        ? `\n<h2 class="lof-title">List of figures: ${escapeHtml(c.title)}</h2>\n<ol class="toc-list lof">\n${figs.join('\n')}\n</ol>`
        : '')
    );
  });
  return `<section class="toc"><h1>Contents</h1>\n${parts.join('\n')}\n</section>`;
}

/* ---------------------------------- main ---------------------------------- */

async function main() {
  const meta = JSON.parse(fs.readFileSync(path.join(SRC, 'book.json'), 'utf8'));
  const hljs = requireOrFail('highlight.js');
  const mermaidBundle = findMermaidBundle();
  const { chromium } = loadPlaywright();

  const chapters = discoverChapters();
  const lint = chapters.flatMap(lintChapter);
  if (lint.length) fail(`Diagram rule violations:\n  - ${lint.join('\n  - ')}`);

  fs.mkdirSync(OUT, { recursive: true });
  fs.mkdirSync(TMP, { recursive: true });

  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: typeof process.getuid === 'function' && process.getuid() === 0 ? ['--no-sandbox'] : [],
  });

  try {
    const page = await browser.newPage();
    await page.emulateMedia({ media: 'print' });

    const open = async (name, html) => {
      const file = path.join(TMP, `${name}.html`);
      fs.writeFileSync(file, html);
      await page.goto('file://' + file, { waitUntil: 'load' });
      await page.evaluate(() => document.fonts.ready);
    };

    /* Chrome shrinks the WHOLE document when one element is wider than the text column (a wide table, for example), which
       silently makes every page smaller. The text column is 162 mm = 612 px, so fail the build if anything is wider. */
    const checkOverflow = async (name) => {
      await page.setViewportSize({ width: 612, height: 900 });
      const wide = await page.evaluate(() => {
        const out = [];
        for (const el of document.querySelectorAll('table, figure, img, svg, section')) {
          const r = el.getBoundingClientRect();
          if (r.width > 0 && r.right > 614) out.push(`${el.tagName.toLowerCase()}${el.id ? '#' + el.id : ''} (${Math.round(r.right)} px)`);
        }
        return { scroll: document.documentElement.scrollWidth, out: out.slice(0, 6) };
      });
      await page.setViewportSize({ width: 1280, height: 800 });
      if (wide.scroll > 614) fail(`${name}: content is ${wide.scroll}px wide, the text column is 612px. Chrome would shrink every page. Widest: ${wide.out.join(', ')}`);
    };

    const printPdf = async (name, html, outFile) => {
      await open(name, html);
      await checkOverflow(name);
      const buffer = await page.pdf({
        preferCSSPageSize: true, // A4 + margins come from book.css
        printBackground: true,
        displayHeaderFooter: false, // header/footer are CSS @page margin boxes
        outline: true,
        tagged: true,
      });
      if (outFile) fs.writeFileSync(outFile, buffer);
      return inspectPdf(buffer);
    };

    /* Stage 1: highlight code, render Mermaid, number headings and figures. */
    const external = { sec: {}, fig: {} }; // labels of earlier chapters, for cross-chapter references
    for (const c of chapters) {
      console.log(`[1/3] Rendering ${c.file}`);
      const withCode = highlightCode(c, hljs);
      await open(`stage-${c.id}`, documentHtml(c.title, [], `<main id="chapter">${withCode}</main>`));

      if (/<pre[^>]*class="[^"]*\bmermaid\b/.test(withCode)) {
        await page.addScriptTag({ path: mermaidBundle });
        try {
          await page.evaluate(
            async ({ config, prefix }) => {
              window.mermaid.initialize(config);
              let n = 0;
              for (const el of Array.from(document.querySelectorAll('pre.mermaid'))) {
                n += 1;
                try {
                  const { svg } = await window.mermaid.render(`${prefix}-${n}`, el.textContent.trim());
                  const holder = document.createElement('div');
                  holder.className = 'mermaid-svg';
                  holder.innerHTML = svg;
                  const svgEl = holder.querySelector('svg');
                  const vb = (svgEl.getAttribute('viewBox') || '').split(/[\s,]+/);
                  if (vb.length === 4) svgEl.style.setProperty('--w', `${vb[2]}px`);
                  el.replaceWith(holder);
                } catch (err) {
                  const fig = el.closest('figure');
                  throw new Error(`diagram #${n}${fig && fig.id ? ` (figure ${fig.id})` : ''}: ${err && err.message ? err.message : err}`);
                }
              }
            },
            { config: MERMAID_CONFIG, prefix: `mmd-${c.id}` }
          );
        } catch (err) {
          fail(`${c.file}: Mermaid render error, ${err.message}`);
        }
      }
      try {
        Object.assign(c, await page.evaluate(decorateInPage, { chapterNo: c.number, external }));
        Object.assign(external.sec, c.secLabelsOut);
        Object.assign(external.fig, c.figLabelsOut);
      } catch (err) {
        fail(`${c.file}: ${err.message}`);
      }
      for (const a of (c.answerWords || []).filter((x) => x.words < 200 || x.words > 340)) {
        console.log(`      WARNING answer length: ${a.words} words (target 200-340): ${a.q}`);
      }
      const small = (c.legibility || []).filter((d) => d.pt < 8);
      for (const d of small) {
        const label = (c.figures.find((f) => f.id === d.id) || { label: d.id }).label;
        console.log(`      WARNING small diagram text: ${label} prints at about ${d.pt} pt (SVG width ${d.vbWidth}, minimum 8 pt). Simplify or shorten labels.`);
      }
      if ((c.legibility || []).length) {
        const pts = c.legibility.map((d) => d.pt);
        console.log(`      diagram text size: smallest ${Math.min(...pts)} pt, ${small.length} of ${pts.length} below 8 pt`);
      } else if (c.figures.length) {
        console.log('      diagram text size: not measured (placeholder diagrams in offline preview)');
      }
      console.log(
        `      ${c.headings.filter((h) => h.level === 2).length} headings (H2), ` +
          `${c.headings.filter((h) => h.level === 3).length} subtopics (H3), ` +
          `${c.headings.filter((h) => h.level === 4).length} sections (H4), ` +
          `${c.headerRows.length} indexed headers, ${c.figures.length} figures`
      );
    }

    /* Every id must be unique in the full book, or links and page numbers would point at the wrong place. */
    const owner = new Map();
    for (const c of chapters) {
      for (const m of c.html.replace(/<pre[\s\S]*?<\/pre>/g, '').matchAll(/\sid="([^"]+)"/g)) {   // code samples may contain id="..." text: not real ids
        const id = m[1];
        if (owner.has(id) && owner.get(id) !== c.file) fail(`duplicate id "${id}" in ${owner.get(id)} and ${c.file}`);
        owner.set(id, c.file);
      }
    }

    /* Stage 2: one PDF per chapter, with the page-split check. */
    for (const stale of fs.readdirSync(OUT)) {
      if (/^Chapter-\d+-.*\.pdf$/.test(stale) && !chapters.some((c) => c.pdfName === stale)) {
        fs.unlinkSync(path.join(OUT, stale));
      }
    }
    /* Prints until every page number shown in the document (TOC, header index) matches the PDF itself. */
    const printStable = async (name, htmlFn, outFile, ids) => {
      let pages = new Map(ids.map((id) => [id, 999])); // same width as real numbers, so layout does not shift
      for (let pass = 1; pass <= 4; pass += 1) {
        const info = await printPdf(name, htmlFn((id) => pages.get(id)), outFile);
        const missing = ids.filter((id) => !info.pageOfDest.has(id));
        if (missing.length) fail(`${name}: no page found for ${missing.slice(0, 5).join(', ')}`);
        const next = new Map(ids.map((id) => [id, info.pageOfDest.get(id)]));
        const stable = ids.every((id) => next.get(id) === pages.get(id));
        pages = next;
        if (stable) return { info, pages };
      }
      return fail(`${name}: page numbers did not settle after 4 passes.`);
    };

    const problems = [];
    for (const c of chapters) {
      const ids = c.headerRows.map((r) => r.id);
      const { info } = await printStable(
        `pdf-${c.id}`,
        (pageOf) => documentHtml(c.title, [c], chapterSection(c, pageOf)),
        path.join(OUT, c.pdfName),
        ids
      );
      c.pages = info.pageCount;
      console.log(`[2/3] ${c.pdfName}  (${c.pages} pages)`);
      problems.push(...findSplits(info, [c]));
    }

    /* Stage 3: full book. TOC, list of figures and header index numbers come from the book PDF itself. */
    const allIds = chapters.flatMap((c) => [
      c.id,
      ...c.headings.map((h) => h.id),
      ...c.figures.map((f) => f.id),
      ...c.headerRows.map((r) => r.id),
    ]);
    const bookHtml = (pageOf) =>
      documentHtml(
        `${meta.title}: ${meta.subtitle}`,
        chapters,
        coverHtml(meta) + '\n' + tocHtml(chapters, pageOf) + '\n' + chapters.map((c) => chapterSection(c, pageOf)).join('\n')
      );
    const { info, pages } = await printStable('pdf-book', bookHtml, path.join(OUT, BOOK_PDF), allIds);
    console.log(`[3/3] ${BOOK_PDF}  (${info.pageCount} pages, TOC and header index verified against the final PDF)`);
    problems.push(...findSplits(info, chapters));

    if (problems.length) fail(`Page-split problems:\n  - ${[...new Set(problems)].join('\n  - ')}`);

    const expected = [...chapters.map((c) => c.pdfName), BOOK_PDF];
    for (const name of expected) {
      const stat = fs.existsSync(path.join(OUT, name)) && fs.statSync(path.join(OUT, name));
      if (!stat || stat.size === 0) fail(`Missing or empty output: ${name}`);
    }

    console.log('\nOutput files in ' + OUT);
    for (const name of expected) {
      console.log(`  ${name}  ${(fs.statSync(path.join(OUT, name)).size / 1024).toFixed(0)} KB`);
    }
    console.log('\nChapters:');
    for (const c of chapters) console.log(`  p.${String(pages.get(c.id)).padStart(3)}  ${c.title}  (${c.pages} pages)`);
    console.log('\nChecks passed: diagram lint, figure and section references, unique ids, header direction labels, page-split check, TOC and header-index page numbers.');
  } finally {
    await browser.close();
  }
}

main().catch((e) => fail(e && e.stack ? e.stack : String(e)));
