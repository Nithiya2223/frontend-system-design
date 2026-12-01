# Content style (applies to every chapter)

## Tone
- Simple, precise, no filler. Short paragraphs. Explain the "why" before the "how".
- Reader: frontend developer, 3 years of experience, Angular background, also Node.js.
- Write everything originally, in your own words. Never reproduce course, book or website content. Sources are for facts, not wording.

## Hierarchy (three levels, numbered by the build)
| Level | Markup | Example |
| --- | --- | --- |
| Chapter | `<h1>` | Chapter 1: Networking |
| Topic | `<h2>` (numbered automatically) | 1.2 Network layers |
| Subtopic | `<h3>` (numbered automatically) | 1.2.4 Encapsulation and decapsulation |
| Sub-subtopic (rare) | `<h4 class="sub">` (numbered automatically, shown in the TOC) | 1.4.4.2 RESPONSE headers |
| Group heading | `<h5>` (not numbered, not in the TOC) | Content negotiation |
| Template section | `<h2 class="part">` (not numbered) | Chapter at a glance, Trade-offs |

- Do not type numbers into headings. The build adds them.
- Use `<h4 class="sub">` only inside a numbered subtopic, and only for long reference sections.
- Never type a section number in the text. Refer to a section with `<a class="secref" href="#heading-id"></a>` (the build writes "section 1.4.4.2") or `<a class="numref" href="#heading-id"></a>` (just "1.4.4.2"). Numbers that belong to an external standard (for example PCI DSS requirement 6.4.3) are wrapped in `<span class="std">...</span>`, so the audit does not mistake them for section numbers. Give the target heading an explicit `id`. The build fails on unknown ids, and numbers stay correct when subtopics are added or moved.
- Every bullet of a chapter outline becomes its own `<h3>` with a short explanation. Never collapse several bullets into one paragraph.
- Each topic (`<h2>`) starts with a 2-line `<p class="overview">` saying what it covers and why it matters.
- Interview questions use `<h3 class="q">` (unnumbered, not in the TOC).
- The table of contents shows all three levels with page numbers, followed by a List of figures per chapter.

## Chapter template (use exactly this order)
1. **Chapter at a glance**: 5-line summary and key terms.
2. **Core concepts**: numbered topics and subtopics. **Diagrams are embedded inline here**, not in a separate section.
3. **Trade-offs table**: "use X when / avoid X when".
4. **Common mistakes**.
5. **Most-asked interview questions** with complete model answers: 15 to 18 for large chapters, at least 8 for small ones. Order basic to advanced, grouped by theme. Each answer is structured and speakable in about 2 minutes, which is **200 to 340 words** (the build warns outside that range): a one-sentence short answer, 3 to 5 bullets or steps, then one paragraph on trade-offs, pitfalls or a follow-up.
6. **One-page cheat sheet**: scannable recap. Each `section.cheatsheet` must fit on one page (the build fails if it does not). A chapter may have more than one cheat-sheet page.
7. **Further reading** (3 to 6 items), **Editorial notes** box, and the lined **Notes** page (added automatically).

Case-study chapters additionally follow **RADIO**: Requirements, Architecture, Data model, Interface, Optimizations.

## Diagram layout rules
- Pattern for every subtopic, in this order:
  1. Heading.
  2. Short explanation: the "why", then the "how".
  3. Diagram with a numbered caption (the build numbers it, for example "Figure 1.3.2").
  4. One or two sentences walking through the diagram step by step.
  5. The code example for that subtopic.
- Every `<h3>` has at least one diagram.
- Reference every figure from the text with `<a class="figref" href="#fig-id"></a>`. The build writes the figure number into the link and fails on unknown or unreferenced figures.
- Markup: `<figure class="diagram" id="fig-id"><pre class="mermaid">...</pre><figcaption>Caption text</figcaption></figure>`. Write `&lt;` for `<` and `&amp;` for `&`.
- Use the type that explains best:
  - sequence diagram for message exchanges
  - flowchart for decisions and processes (add one wherever a topic involves a decision or process)
  - state diagram for connection lifecycles
  - comparison diagram (flowchart with two or three `subgraph` blocks) for side-by-side differences
  - layered stacks that Mermaid cannot draw cleanly: an HTML `<table class="stack">` inside the figure
- At most 12 nodes per diagram. Label every arrow (`-->|"label"|`, sequence messages, state transitions). The build lints both rules.
- **Keep diagrams narrow.** The text column is 162 mm. Mermaid draws text at 16 px, and the SVG is scaled to fit, so a diagram wider than about 900 px prints with text under 8 pt. Use short labels (under about 30 characters), prefer top-down (`TB` or `TD`) for chains, and left-to-right (`LR`) for a root with several children. Avoid more than 3 nodes in one row. The real build prints a WARNING for every diagram below 8 pt, and `tools/estimate-diagram-size.py` estimates it before a real render exists.
- Black-and-white safe, large and legible. Quote flowchart labels (`A["text"]`). Avoid `;`, `#` and `<` in labels.
- A figure and its caption never split across pages (enforced by CSS, verified by the build).

## Reference tables (for example the HTTP headers reference)
- Every row of a `table.ref` table, and of any `table.annot` table that labels at least one row, has `data-dir="REQUEST|RESPONSE|BOTH"` and a `<td class="dir">` with the same word in bold capitals. The build fails otherwise.
- In `table.ref`, a row with `data-header="Name"` is added to the quick-lookup index. Put `<!--HEADER-INDEX-->` where the index belongs. The build sorts it A to Z and fills in printed page numbers (chapter page numbers in the chapter PDF, book page numbers in the book PDF).
- Reference tables may break between rows, with a repeated header row. A single row or a `tbody.grp` group never splits (the build checks this). All other tables never split.
- Value tables (`table.values`) put the direction in the caption, for example "(RESPONSE headers)".
- Code, header names and values are never hyphenated.
- The generator that produced the headers tables from plain-text data is not part of the repository. Edit the chapter HTML directly.

## Code
- Plain JavaScript, HTML and CSS by default; React where relevant. Short, commented, runnable.
- Save files in `code/NN-slug/` with a README on how to run each. Prefer Node built-ins so scripts run without installing anything.
- Include a file in the chapter with `<pre><code class="language-javascript" data-src="NN-slug/file.js"></code></pre>`. Inline snippets must escape `<` and `&`.
- Run every runnable example before finishing. Say which examples were only syntax-checked.

## Rules
- Name the established pattern where relevant (Layered architecture, Observer / Pub-Sub, Singleton, Retry with backoff, Adapter, Facade, Backend-for-Frontend, Proxy) and say why it fits.
- **Accuracy:** if unsure about a fact, API or number, mark it with `VERIFY` instead of guessing.
- Callouts: `<aside class="callout key-idea">`, `common-mistake`, `interview-tip`.
- Black-and-white safe: never carry meaning by colour alone.
- Update `SOURCES.md` and set the chapter to `done` in `src/chapters.json`.

## Print layout (set in `src/book.css`)
A4 portrait, body 11pt, code 9pt, generous line spacing, wider left margin, header with chapter title, footer with page number, each chapter on a new page, lined Notes box at the end of each chapter. Figures, tables, short code blocks (30 lines or fewer), callouts and the cheat sheet never split across pages.

## Definition of done for a chapter
Do all of these before reporting a chapter finished.
1. `python3 tools/audit-chapter.py src/chapters/NN-slug.html` prints `OK` (every subtopic has a figure, no typed section numbers, answers within 200 to 340 words, code files match).
2. `python3 tools/check-overlap.py` against earlier chapters shows no long shared run (shared template wording is fine). Do not repeat another chapter's tables or explanations: link to them with `secref`, `numref` or `figref`.
3. `npm run build` finishes with "Checks passed" and no WARNING lines. Fix every small-diagram warning by shortening labels or changing direction.
4. Every runnable example was executed, and the ones that could not be (they need `npm install`, or run in a browser) are named in `SOURCES.md` and in the Editorial notes box.
5. `SOURCES.md` lists each fact that came from a search, and each unchecked fact is marked VERIFY in the text.
6. `src/chapters.json` shows the chapter as `done`.
7. If real Mermaid and highlight.js could not be installed, say so plainly: the PDFs are previews, and diagram syntax and size are unverified.
8. After a build, `tools/verify-toc.py` must report 0 mismatches. Never regenerate a chapter section from a script and paste it over the file. The chapter HTML is the only source of truth.

## Additions from Chapter 3
- **Per-topic interview questions.** End each topic with `<h5 class="qhead">Most Asked Interview Questions</h5>` (not in the TOC), then `<div class="qa">` blocks, numbering restarting at Q1. Each answer is 200 to 340 words and includes a "Follow-ups interviewers ask" `<ul class="followups">`.
- **Scenario questions** use `<div class="scenario"><h3 class="q">S1. ...</h3><div class="answer">` with a short outline, so the answer-length check does not apply.
- **Hand-drawn figures** (timelines) use `<svg class="fig" viewBox="0 0 600 H">` with hatch patterns for black and white, and white text needs an inline `style="fill:#fff"`.
- **Concept credit.** When a diagram idea comes from a public source, add `<p class="credit">Concept: ...; redrawn from scratch, no image copied.</p>` after the figcaption, and list it in `SOURCES.md`. Do not embed images unless the license is clearly CC BY, CC BY-SA or public domain.
- **Wide fan-outs** in flowcharts use `flowchart LR` and short labels, so text stays at 8 pt or more.
- **Long code lines.** A code file of 30 lines or fewer must also fit on one printed page after wrapping, so keep lines under about 100 characters.
- **Wide tables.** A table in a figure with more than about six columns needs `class="stack wide"` (fixed layout, 8 pt). Chrome shrinks the **whole document** when any element is wider than the 612 px text column, which makes every page of every chapter smaller. The build now fails when the content is wider than the column, and names the widest element.
- **Success criterion numbers** such as 2.4.7 look like section numbers to the audit. Write them inside `<span class="std">...</span>`.
- **Duplicate ids.** The unique-id check ignores `<pre>` blocks, so a code sample may contain `id="out"`. Real ids must still be unique across the whole book, and ids named `open`, `close` or `status` collide with built-in `window` properties in demos.
