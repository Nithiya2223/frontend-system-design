# Book workflow (git)

- `main` holds the finished book. Never commit chapter work directly to `main`.
- For each new chapter, start from an up-to-date `main` and create a branch named `book/chap-<number>-<short-title>`, for example `book/chap-5-state-management`.
- Commit the chapter, its code folder, the updated preview PDFs and the docs on that branch, and push the branch.
- Then merge the branch into `main` and push `main`. There is no pull request step unless the user asks for one.
- Before merging: the chapter audit, overlap check, build and TOC verification must pass (see `book/STYLE.md`, "Definition of done for a chapter").
