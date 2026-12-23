# Linux Unlocked

[Visit Linux Unlocked](https://manishr075.github.io/linux-unlocked/) · [Try Linux](https://manishr075.github.io/linux-unlocked/try/) · [Check my apps](https://manishr075.github.io/linux-unlocked/#fit)

Try a real Linux desktop in a browser, check the apps you rely on and plan a switch you can reverse. No account or install is needed.

## Start here

- **Try Linux** boots a disposable Tiny Core Linux PC. Change a note in Editor, save it, find it in Files and read it back with `cat ~/Documents/hello.txt`. Restarting, reloading or leaving the page discards guest files.
- **Check my apps** carries the selected requirements into the migration planner. The checks cover everyday software, proctored exams, design tools, Office documents, games, calls and development. Test a real project or a practice exam before giving up a working setup.
- **Try a live USB** when you are ready to test your actual hardware. Back up first. Creating boot media overwrites the selected USB device. Check the destination and leave the installer closed during your test.

## Routes

| Route | What it does |
| --- | --- |
| `/` | Rotate a Three.js workstation, follow the four boot stages, check your apps, resume lessons, try four commands and compare layouts. Dev mode adds an illustrated system call trace, browser capabilities, a graphics reference and a practice terminal. |
| `/try` | Start a real, emulated x86 Linux desktop, change its wallpaper, edit text and inspect live processes. |
| `/discover` | Work through 12 lessons with three explanation levels, checks and diagrams. |
| `/learn` | Browse the Linux Atlas, search, bookmark and revisit articles. |
| `/experience` | Preview Cinnamon, GNOME, KDE and tiling layouts in a simulated desktop. |
| `/terminal` | Practise shell commands, permissions, pipes, package management and missions in a simulated filesystem. |
| `/distributions` | Take the six-question quiz and compare distributions. |
| `/compatibility` | Check hardware and software records. Decode device IDs locally and follow links to relevant hardware tests. |
| `/migration` | Review apps, backups, recovery, boot media and installation options. Print or export a Markdown plan. |
| `/about` | Inspect, export, import or reset local progress. |
| `/sources` | Follow references to the upstream documentation. |

The homepage practice terminal, Terminal Playground and Desktop Simulator share their own in-memory practice filesystem. It is separate from the live Linux guest. Progress, bookmarks, layout preferences and switch plans use browser storage. Press **Ctrl+K** or **⌘K** for search and **Alt+M** to switch modes.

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

The Chromium tests exercise 11 routes at five widths, WebGL, lesson progress, app selections and the VM. A real shell must modify a file in the guest for the live test to pass. Set `QA_SCREENSHOT_DIR` to save local browser captures.

## Inside the sandbox

1. `scripts/guest/inputs.mjs` checks SHA-256 digests and caches upstream binaries in `.vm-input/`. A changed download fails verification. The ISO extents in `ramdisk.mjs` are specific to this release. Recheck them when upgrading the ISO.
2. `scripts/build-machine.mjs` assembles the RAM disk, boots Linux in the pinned v86 version and checks both the VGA mode and the guest's readiness message. It writes a compressed clean snapshot, runtime and manifest under `public/machine/`. Neither generated directory belongs in Git. The boot result is reused while the engine and guest recipe match.
3. Only **Start Linux** requests the runtime and snapshot, approximately 34 MB in total. The PWA excludes these assets and iframe navigations from its app-shell cache. The starter page can work offline even if the machine cannot start.
4. `useLinuxSession.ts` transfers public bytes into a sandboxed frame with an opaque origin. The emulator has 192 MiB of guest RAM, 8 MiB of video RAM, no network card, no host drives, no shared clipboard and no remote backend. The browser needs additional memory for emulation. It pauses the guest when the tab is hidden.
5. The guest's serial script accepts a fixed menu of actions. Text input travels as keyboard events. The guest reports a kernel version and whether the sample file changed. Do not enter sensitive information or use the demo to analyse untrusted software.

See [machine sources and notices](public/machine-sources.txt) for upstream software. The two wallpapers are generated from the original pixel landscape in `scripts/guest/wallpaper.mjs`. The CRT uses the Three.js scene in `src/studio/` and static views on devices without WebGL.

## Publishing

The existing GitHub Pages workflow builds with `VITE_BASE_PATH=/linux-unlocked/` on pushes to `master`. It serves the app as static files with a dedicated entry for `/try/` and a 404 fallback for other deep links. A pull request runs CI separately. For a root-domain host, use `bun run build` without the base path and serve `dist/` with a single-page fallback. Do not rewrite existing files under `machine/` to the app shell.
