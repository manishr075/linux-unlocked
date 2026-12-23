# Linux Unlocked — *Learn Linux by doing*

Rotate a Three.js workstation, open its case and follow the boot process from firmware to a Linux desktop. Try commands and explore a simulated PC in your browser. No installation or account is needed.

Start at home and try `pwd` or `ls`. Files you create are shared between the homepage terminal, Terminal Playground and Desktop Simulator until you reload the page. The first unfinished lesson, quiz answers and preferences are remembered on this device.

Use **Explore** for the Linux Atlas, distribution quiz, app alternatives, hardware lab and migration tools. Press **Ctrl+K** (or **⌘K**) for search and **Alt+M** to switch between User and Dev modes.

## Features & 10 Routes

| Route | Title | Highlights |
| --- | --- | --- |
| `/` | Home | Interactive CRT workstation, four boot stages, four first commands, lesson resume, desktop layout previews, distro matcher and searchable app alternatives. The 3D motherboard loads near the viewport. Dev mode adds shaders, physics, X-ray, hardware probes and a guided tour. |
| `/discover` | Discover Linux | 12 structured modules with live Beginner / Practical / Technical depth switching, scenario questions with feedback, runnable examples, interactive architecture diagrams, misconceptions, citations, and local progress persistence |
| `/learn` | Linux Atlas | 14-category technical encyclopedia with search, depth toggle, scrollspy Table of Contents, reading progress bar, bookmarks, and recently viewed tracking |
| `/experience` | Desktop Simulator | Browser-safe multi-window desktop environment with draggable/resizable windows, auto-tiling layout mode (`Tiling / COSMIC`), `WS1`/`WS2` workspace switcher, `Alt+Tab` window cycling, GNOME topbar clock, switchable desktop presets (Cinnamon, GNOME, KDE, Tiling), and 6 apps sharing an in-memory VFS & live package state synced with CLI `apt`/`dnf`/`flatpak` |
| `/terminal` | Terminal Playground | In-memory VFS shell supporting 34 safe POSIX, package, service & hardware-sim commands (`pwd`, `ls`, `cd`, `mkdir`, `touch`, `cat`, `echo`, `grep`, `head`, `tail`, `wc`, `tree`, `cp`, `mv`, `rm`, `chmod`, `whoami`, `uname`, `history`, `fastfetch`, `lspci`, `lsusb`, `lscpu`, `lsblk`, `free`, `ps`, `dmesg`, `apt`, `dnf`, `flatpak`, `systemctl`, `help`, `clear`, `reset`), pipes (`\|`), chaining (`&&`), Tab completion, interactive visual `chmod` permission matrix, live command breakdown, 6-step beginner tutorial, and 4 intermediate missions |
| `/distributions` | Distribution Explorer | 9 distributions with custom SVG emblems, tag & search filters, technical dossiers, up-to-4 comparison matrix with shareable URLs (`?compare=...`), and a 6-question weighted recommendation quiz |
| `/compatibility` | Compatibility Guide | 10 hardware & software categories, 4 explicit evidence statuses (icon + color + text), companion links (**ProtonDB**, **AreWeAntiCheatYet**, **DistroSea**, **linux-hardware.org**), offline deterministic Hardware Probe Decoder (`lspci -nnk`, `lsusb`, Windows Hardware IDs -> direct `linux-hardware.org` device links, plus IPU6, Qualcomm Wi-Fi & DisplayLink detection), and a 4-step Live USB self-check guide |
| `/migration` | Migration Planner | Mandatory safety banner, 8 persisted steps, interactive SSD partition sizer + live format safety table (including **No-USB Partition Install** via internal `FAT32` staging + 5-step sequence + distro-aware **GRUB2 Loopback Configurator**), interactive **UEFI & Live Media Boot Simulator** (USB vs Internal FAT32 Partition + firmware boot key reference + `Intel VMD/RST`, `Fast Startup`, `Secure Boot` MOK flags), automatic hardware compatibility cross-check, honest trade-offs (Adobe CC, Excel VBA, kernel anti-cheat), backup & readiness checklists, Print & Markdown (`.md`) export, plus SSE-streamed Deep-Thinking AI Audit (with offline pre-flight synthesis fallback on static hosts) |
| `/about` | About & Privacy | Neutrality policy, WCAG 2.2 AA accessibility statement, live inspectable `localStorage` viewer, JSON export/import, and one-click reset |
| `/sources` | Source Registry | Filterable catalog of 16 primary upstream documentation sources (kernel.org, GNU, ArchWiki, Debian, Fedora, Ubuntu, freedesktop.org, ProtonDB, LVFS, etc.) |

Additional global capabilities:
- **Global Search (`Ctrl+K` / `Cmd+K`)**: Lazy-loaded Fuse.js fuzzy search across all 6 content domains with full keyboard (`↑`/`↓`/`Enter`/`Esc`) navigation.
- **Linux Mentor AI Drawer**: Server-proxied streaming (SSE) Gemini assistant with XSS-safe Markdown rendering, supporting Fast (`gemini-3.1-flash-lite`), Balanced (`gemini-4-hydrogen`), and Deep Thinking (`gemini-4-hydrogen` with `ThinkingLevel.HIGH`) modes.
- **100% Self-Hosted Fonts, Dynamic Route Meta & Offline PWA**: `@fontsource` Inter, Space Grotesk, and JetBrains Mono bundled locally with zero external font CDN calls, per-route `<title>` / `<meta description>` synchronization, and `vite-plugin-pwa` offline app-shell caching with interactive update/offline status notifications (`/api/*` routes excluded).

## Local Development Setup

### Prerequisites
- Node.js 22.18+ (or Bun 1.x / `tsx`)

### Environment Variables
Copy `.env.example` to `.env` and configure:
```env
GEMINI_API_KEY="your-gemini-api-key"
APP_URL="http://localhost:3000"
```
> Note: `GEMINI_API_KEY` is read strictly on the Node.js server (`server.ts`) and never exposed to client bundles. All educational content, 3D visuals, terminal, desktop simulator, quiz, and migration planner work offline/locally without an API key; only the optional Linux Mentor / Quick Explainer / Deep Audit endpoints require `GEMINI_API_KEY`.

### Commands
```bash
# Install dependencies (using Bun or npm)
bun install

# Run full-stack development server (Express + Vite middleware on port 3000)
bun run dev

# Run pure-logic & server API unit tests (29 tests)
bun run test

# Type-check with TypeScript strict mode & lint with ESLint (React Hooks + jsx-a11y)
bun run lint

# Build production client bundle (with PWA & self-hosted fonts) + bundled dist/server.js
bun run build

# Build for subpath static hosting (e.g., GitHub Pages at /linux-unlocked/)
VITE_BASE_PATH=/linux-unlocked/ bun run build

# Start compiled production server on Node 20+
NODE_ENV=production bun run start

# Run headless Chromium/Brave CDP end-to-end QA suite across all 10 routes & 5 viewports
QA_BROWSER_BIN="$(command -v google-chrome || command -v chromium)" bun run qa
```

## Interface and assets

- The mobile lesson and Atlas pickers keep the current article near the top. The phone desktop shows the active app at full width. Tap a taskbar tab to switch or minimise it.
- The theme uses Tailwind tokens in `src/index.css` and local styles in `src/styles/`. The bundled workstation and motherboard WebP views come from the same procedural models. They keep the boot sequence and component selection available without WebGL.
- `scripts/qa-e2e.mjs` exercises the boot sequence, command practice, lesson scenarios, lesson handoff, 3D workbench and tools. Set `QA_SCREENSHOT_DIR` to a local folder for browser captures.

## Architecture Overview

- **Frontend**: React 19, TypeScript (`strict: true`), Tailwind CSS v4, Motion (`motion/react` `LazyMotion`), React Router v7 (`basename={import.meta.env.BASE_URL}`), Three.js (`MotherboardScene.ts` async-loaded after WebGL probe), Fuse.js (`search.ts` lazy-loaded on `Ctrl+K`), Lucide icons, self-hosted `@fontsource` typography, and `vite-plugin-pwa`.
- **Pure Logic & API Engines**:
  - `src/engines/vfs.ts`: Deterministic in-memory virtual filesystem, quoted shell tokenizer, pipe (`|`) & `&&` execution, `grep` & hardware-probe commands, root/self-nesting guardrails, Tab autocomplete, beginner tutorials, and intermediate mission verifiers.
  - `src/engines/hardwareDecoder.ts`: Offline deterministic parser for `lspci -nnk`, `lsusb`, and Windows Device Manager Hardware IDs with direct `linux-hardware.org` device links.
  - `src/engines/grubLoopback.ts`: Distro-aware GRUB2 loopback generator (`ubuntu-mint`, `fedora`, `debian-live`, `arch`) and interactive GPT partition layout sizer for `No-USB Partition Install`.
  - `src/engines/offlineMentor.ts`: Deterministic local fallback synthesizer for Ask Mentor, Quick Summary, and Migration Audit when hosted statically (e.g., [GitHub Pages](https://manishr075.github.io/linux-unlocked/)) without a live `/api/ai/*` server.
  - `src/data/distributions.ts`: Pure weighted distribution scoring engine (`scoreDistributions`).
  - `src/studio/` builds the CRT, keyboard, circuit board and animated phosphor screen in Three.js. Drag or use the arrow keys to turn it, and press Home to reset. The loop stops offscreen, in background tabs and with reduced motion. Software rendering starts paused.
  - `src/engines/MotherboardScene.ts`: Procedural 8-component 3D ATX motherboard with GLSL copper trace pulse shaders, procedural CanvasTextures, CAD workbench grid/ring, `RoomEnvironment` IBL, X-Ray CAD Blueprint edges, 3D-to-2D projected callout anchors, exploded view damping & scrubbing, idle render pause, and explicit GPU resource disposal.
- **Static Hosting Support**: Includes `public/_redirects` + `public/_headers` (Cloudflare Pages / Netlify) and `.github/workflows/deploy-pages.yml` (automated Vite subpath build & deployment to GitHub Pages).
- **Backend (`server.ts` -> `dist/server.js`)**: Express server on port 3000 serving Vite in development (or `dist/` with immutable asset caching & security headers in production) and rate-limited `/api/ai/*` endpoints supporting SSE streaming.
- **Persistence**: Typed client-side `localStorage` under `linux-unlocked-state-v1` with live inspection, JSON export/import, and reset on `/about`.
