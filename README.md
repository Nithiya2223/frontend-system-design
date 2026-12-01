# Frontend System Design: Interview Revision Guide

A print-ready book (A4 PDF) for frontend developers preparing for system design interviews. Seven chapters so far: Networking, Security, Performance, Database and Caching, Logging and Monitoring, Accessibility, and Testing. Each chapter has diagrams, runnable code, comparison tables, interview questions with follow-ups, scenario questions and a cheat sheet.

## Get the complete PDF

You need Node.js 18 or newer, git and an internet connection for the first install.

```bash
git clone https://github.com/Nithiya2223/frontend-system-design.git
cd frontend-system-design/book
npm install
npx playwright install chromium
npm run build
```

Open `book/output/Frontend-System-Design-Book.pdf`. Per-chapter PDFs are in the same folder.

Preview PDFs without drawn diagrams (`PREVIEW-...-NO-DIAGRAMS.pdf`) are already in `book/output/`. Details, troubleshooting, the folder layout and how to add a chapter are in [`book/README.md`](book/README.md).

## Contents

| Chapter | Topic |
| --- | --- |
| 1 | Networking |
| 2 | Security |
| 3 | Performance |
| 4 | Database and Caching |
| 5 | Logging and Monitoring |
| 6 | Accessibility |
| 7 | Testing |

## Working on the book

New chapters are written on a branch named `book/chap-<number>-<title>`, pushed, then merged into `main`. See `.kiro/steering/book-workflow.md`.
