# Linux Unlocked

[Visit Linux Unlocked](https://manishr075.github.io/linux-unlocked/) · [Try Linux](https://manishr075.github.io/linux-unlocked/try/) · [Check my apps](https://manishr075.github.io/linux-unlocked/#fit) · [Linux Atlas](https://manishr075.github.io/linux-unlocked/learn/) · [Check my games](https://manishr075.github.io/linux-unlocked/games/)

Try a real Linux desktop in a browser, check the apps you rely on and plan a switch you can reverse. No account or install is needed.

## Start here

- **Try Linux** boots a disposable Tiny Core Linux PC. Change a note in Editor, save it, find it in Files and read it back with `cat ~/Documents/hello.txt`. Restarting, reloading or leaving the page discards guest files.
- **Check my apps** carries the selected requirements into the migration planner. The checks cover everyday software, proctored exams, design tools, Office documents, games, calls and development. Test a real project or a practice exam before giving up a working setup.
- **Try a live USB** when you are ready to test your actual hardware. Back up first. Creating boot media overwrites the selected USB device. Check the destination and leave the installer closed during your test.

## Routes

| Route | What it does |
| --- | --- |
| `/` | Rotate a Framework Laptop 13, follow the four boot stages, check your apps, resume lessons, try four commands and compare layouts. Dev mode adds an illustrated system call trace, browser capabilities, a graphics reference and a practice terminal. |
| `/try` | Start a real, emulated x86 Linux desktop, change its wallpaper, edit text and inspect live processes. |
| `/discover` | Work through 12 lessons with three explanation levels, checks and diagrams. |
| `/learn/` | Search 35 Linux Atlas articles, open a featured story or discover a random entry. |
| `/learn/history/` | Explore 19 milestones from 1969 to 2026 by decade. |
| `/learn/achievements/` | See ten examples from school labs, engineering, gaming and science. |
| `/learn/articles/` and `/learn/saved/` | Browse the A–Z index, filter by subject and revisit articles. |
| `/learn/<slug>/` | Read, bookmark, print or share a specific article. |
| `/experience` | Preview Cinnamon, GNOME, KDE and tiling layouts in a simulated desktop. |
| `/games/` | Search 1,167 dated community anti-cheat reports. Compare modes and save games on this device. |
| `/terminal/#command-reference` | Find 24 examples adapted from tldr-pages, edit them, or run them in the simulator. |
| `/terminal` | Practise shell commands, permissions, pipes, package management and missions in a simulated filesystem. |
| `/distributions` | Take the six-question quiz and compare distributions. |
| `/compatibility` | Check hardware and software records. Decode device IDs locally and follow links to relevant hardware tests. |
| `/migration` | Review apps, backups, recovery, boot media and installation options. Print or export a Markdown plan. |
| `/about` | Inspect, export, import or reset local progress. |
| `/sources` | Search 75 references, from original announcements to manuals, books and communities. |

The homepage practice terminal, Terminal Playground and Desktop Simulator share their own in-memory practice filesystem. It is separate from the live Linux guest. Progress, bookmarks, layout preferences and switch plans use browser storage. Press **Ctrl+K** or **⌘K** for search and **Alt+M** to switch modes.

## The Linux Atlas

[Start with Linux](https://manishr075.github.io/linux-unlocked/learn/linux/) · [Follow the timeline](https://manishr075.github.io/linux-unlocked/learn/history/) · [Explore achievements](https://manishr075.github.io/linux-unlocked/learn/achievements/) · [Find a reference](https://manishr075.github.io/linux-unlocked/sources/)

Search for a name, a year such as 1991 or a topic such as Mars. Open a numbered citation to see the source and publisher. Use **Suggest a correction on GitHub** to open a draft issue with the article title and space for evidence. Follow a related link to change subjects, or use the year links to move through the timeline. The 14 technical guides have beginner, practical and technical editions. Bookmarks and the last six articles you read stay in this browser.

### Adding a reference article

1. Add a stable ID, publisher, title, HTTPS URL and a short description to `src/data/references.ts`. Prefer release notes, original announcements, project manuals and research papers. Mark community resources as places to ask questions or find leads.
2. Add the article to `src/data/chronicle.ts`. Give each section a heading, body and source IDs. Link to another entry with `[readable text](article-id)`. A year adds a milestone to History. A highlight adds an item to Achievements.
3. Run the tests and build below. The build generates a directory for each entry, including the text, references and page metadata. Keep published slugs stable. Older links using `/learn?article=…` still open the guide.

The [Ingenuity illustration](https://science.nasa.gov/photojournal/ingenuity-mars-helicopter-in-flight-artists-concept/) (PIA23961) and [first-flight photograph](https://science.nasa.gov/photojournal/ingenuitys-first-black-and-white-image-from-the-air/) (PIA24584) are credited to NASA/JPL-Caltech.

## Develop

Use Node.js 22.18+ with Zstandard support, Bun 1.x and curl. The first dev or production build needs internet access to fetch about 25 MB of pinned Linux and firmware inputs. Allow a minute or two for the one-time emulated boot.

```sh
bun install --frozen-lockfile
bun run dev
```

Open http://localhost:3000/. Most features run entirely in the browser. The optional server-side mentor can use a Gemini API key from a local `.env` based on `.env.example`. Static builds use local reference material. Keep keys outside client code and public directories.

```sh
bun run lint
bun run test
bun run build
QA_BROWSER_BIN="$(command -v google-chrome || command -v chromium)" bun run qa
NODE_ENV=production bun run start
```

The Chromium tests exercise 18 routes at five widths, Atlas search, bookmarks, footnotes, history filters, WebGL, lesson progress, app selections and the VM. A real shell must modify a file in the guest for the live test to pass. Set `QA_SCREENSHOT_DIR` to save local browser captures.

## Inside the sandbox

1. `scripts/guest/inputs.mjs` checks SHA-256 digests and caches upstream binaries in `.vm-input/`. A changed download fails verification. The ISO extents in `ramdisk.mjs` are specific to this release. Recheck them when upgrading the ISO.
2. `scripts/build-machine.mjs` assembles the RAM disk, boots Linux in the pinned v86 version and checks both the VGA mode and the guest's readiness message. It writes a compressed clean snapshot, runtime and manifest under `public/machine/`. Neither generated directory belongs in Git. The boot result is reused while the engine and guest recipe match.
3. Only **Start Linux** requests the runtime and snapshot, approximately 34 MB in total. The PWA excludes these assets and iframe navigations from its app-shell cache. The starter page can work offline even if the machine cannot start.
4. `useLinuxSession.ts` transfers public bytes into a sandboxed frame with an opaque origin. The emulator has 192 MiB of guest RAM, 8 MiB of video RAM, no network card, no host drives, no shared clipboard and no remote backend. The browser needs additional memory for emulation. It pauses the guest when the tab is hidden.
5. The guest's serial script accepts a fixed menu of actions. Text input travels as keyboard events. The guest reports a kernel version and whether the sample file changed. Do not enter sensitive information or use the demo to analyse untrusted software.

See [machine sources and notices](public/machine-sources.txt) for upstream software. The two guest wallpapers come from `scripts/guest/wallpaper.mjs`.

### Homepage rendering

- The laptop loads as a WebP poster. **Explore in 3D** or a pause at the boot sequence loads Three.js and the self-hosted model. Drag or use the left and right arrow keys to rotate. Home restores the current view. Reduced motion and data saving keep automatic activation off. The four illustrated stages also work offline.
- Visitors can choose Moonrise, Sunset or a plain background. The choice is stored with their desktop preferences. Run `node scripts/horizon.mjs` with ImageMagick installed to regenerate the two homepage landscapes. Normal builds use the checked-in WebPs.
- The service worker caches the app and reference material using one HTML shell for offline navigation. The generated Atlas pages remain available for direct links and crawlers. The 3D code is cached on demand.

### Framework Laptop 13

The model and five rendered previews are adapted from [Framework Laptop 13 Classic CAD](https://github.com/FrameworkComputer/Framework-Laptop-13/blob/9680262347b80efe2314673bf1f26eb955165fca/Framework%20Laptop%2013%20CAD.stp), © 2026 Framework Computer Inc, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Attribution is also available on the [About page](https://manishr075.github.io/linux-unlocked/about#model) and in the GLB metadata.

The STEP assembly was tessellated with Open Cascade, stripped of hidden details and grouped by surface. We added materials, texture coordinates for the keys and screen, and a hinge pivot. The checked-in `src/studio/framework-13.glb` uses metres, glTF mesh quantization and Meshopt compression. Normal builds need no conversion tools or third-party model requests. Keep the `Hinge`, `Display` and `Keycaps` node names and UVs when editing. The stills in `public/framework*.webp` use the same poses, lighting and illustrated screens as the live renderer. **Try Linux** starts the separate Tiny Core machine.

## Publishing

The existing GitHub Pages workflow builds with `VITE_BASE_PATH=/linux-unlocked/` on pushes to `master`. It serves the app as static files with a dedicated entry for `/try/` and a 404 fallback for other deep links. A pull request runs CI separately. For a root-domain host, use `bun run build` without the base path and serve `dist/` with a single-page fallback. Do not rewrite existing files under `machine/` to the app shell.

## Community data

[Are We Anti-Cheat Yet?](https://github.com/AreWeAntiCheatYet/AreWeAntiCheatYet) supplies the game names and status reports under the MIT licence. Each entry links to the full community report. The snapshot date is the source commit date. An individual entry can be older. Confirm the modes you use with the publisher.

The command reference adapts selected [tldr-pages](https://github.com/tldr-pages/tldr) examples for the teaching shell under CC BY 4.0. The [credits and licence notices](public/community-credits.txt) ship with the site. Upstream shell snippets are never evaluated. A user must choose to run a locally reviewed command.

Both datasets are pinned and checked in, so normal builds don't depend on upstream services. To refresh, clone both projects or their forks next to this repository. Review the source changes, update the two commit IDs and verify example choices in `scripts/import-community.mjs`. Then run the following from Linux Unlocked.

```sh
node scripts/import-community.mjs ../AreWeAntiCheatYet ../tldr
bun run lint
bun run test
bun run build
bun run qa
```

Review the generated diff and update the counts above if needed. Forks can serve as the two local Git remotes without changing the public attribution links.
