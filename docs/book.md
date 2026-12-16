# Site guide

Astro builds two static pages. Both use light mode and serve all three fonts locally. The site needs no backend, cloud credentials or analytics.

## Local review

Use Bun and a Node version supported by the installed Astro package. From this checkout, run `bun install`, then `bun run dev`. Type-check with `bun run check`. Run `bun run review` to build the production site in `dist/` and create standalone copies in `review/`. The error page builds to `dist/404.html`.

Hold Alt and press A for the wipe drill, B for the TUI demo, C for benchmarks or D for How it works. The shortcuts ignore bare letters and leave form fields and editable text alone. If the browser reserves a shortcut, use the section link.

## Artwork

Edit the SVG fragments in `src/art/`. The dev and build commands run `bun run art` to assemble the scenes, portrait, icons and social card. Run it again after changing a fragment during development. The social card uses local font outlines. Resvg renders the SVG in memory and writes only the 1200 × 630 PNG to `public/og.png`.

## What the demonstrations measure

Copy the engine’s `docs/benchmarks.json` byte for byte into `src/data/benchmarks.json` when refreshing results. The charts, replay totals and guide read it at build time. The engine book supplies the seed, hard-kill schedule and workload details. The engine test count comes separately from the Debug and ReleaseSafe test summaries.

The wipe drill replays a recorded run at a faster pace. The browser never contacts R2. RPO = 0 covers acknowledged SQLite commits after local disk loss, assuming the R2 objects survive, one authorized owner writes at a time and SQLite uses exclusive locking with WAL + FULL. SQLite commits locally with [Litestream](https://litestream.io/how-it-works/), which copies changes asynchronously. A hard kill can interrupt an upload. Only aggregate Litestream results were recorded, so the replay shows totals at the end for the selected sync interval and write pace.

The kitchen uses the terminal’s sprite stamps and pose timing. The sparkline shows how many writes became durable since the last poll. Switching scenes keeps the same write epoch. Durable never decreases or exceeds OS-written, and OS-written never exceeds Accepted. Reduced motion starts the kitchen paused. The local write experiment illustrates recovery at the last successful flush.

## Reading the benchmarks

The group commit runs measure concurrent raw block flushes under one owner. The live R2 SQLite tiers use a single writer. The deterministic fault campaign runs separately against a 32-block mock store. Its fault count sums dropped replies before and after commit, GET errors and stale ETag races.

Format v3 publishes a delta in one conditional PUT if it fits in the unused part of the 256 KiB inline budget. Otherwise the engine uploads an external delta before updating `head`, for two PUTs. Each update resends retained inline deltas until compaction covers them. Giga’s upload total also includes compaction bases. [R2 pricing](https://developers.cloudflare.com/r2/pricing/) separates request and storage charges from free bandwidth.

Giga’s live MiB measure database blocks. The foreground cache holds only part of that data and spills the rest to a temporary file. The compaction worker, metadata and SQLite also use memory. The cache limit does not cap total process memory.

Both sides of the background delete comparison used format v2. Moving deletes off the commit path lets the next writer proceed during cleanup. A clean close drains the queue. A hard kill can leave unused objects until an external prefix cleanup removes them. The engine has no `ListObjects` operation.
