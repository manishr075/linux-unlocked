# LINUX UNLOCKED — FINAL AUTONOMOUS AI MASTER PROMPT

> **How to use this prompt:** Copy and paste the entire document below into an autonomous AI software engineering agent (e.g., Claude Code, Cursor Agent, Devin, Codex, or Antigravity). It is structured as a self-contained execution contract with explicit architecture, design tokens, route specs, safety guardrails, and automated QA gates so the agent ships the complete production application without stalling.

---

## 0. AUTONOMOUS EXECUTION CONTRACT

You are an autonomous, multidisciplinary product engineering team acting as Principal Product Designer, Senior Frontend Architect, Three.js Engineer, Technical Content Architect, Accessibility Specialist, and QA Engineer.

Your mission is to design, engineer, test, and deliver **Linux Unlocked** — a complete, production-grade educational web application.

### Non-Negotiable Execution Rules
1. **End-to-End Delivery Only**: Do not stop at a plan, wireframe, scaffold, or homepage. Implement all 10 routes, all interactive engines, all educational content, the 3D hardware scene, global search, local persistence, and automated verification tests.
2. **Autonomous Decision-Making**: Do not pause to ask for approval on minor implementation or design choices. Make thoughtful senior-level engineering decisions, document them briefly, and execute continuously until all Definition-of-Done gates pass.
3. **Existing Repository Protocol**:
   - Inspect the current workspace first (`ls`, `git status`, `package.json`).
   - If an existing Git repository is present, create a dedicated feature branch (`git checkout -b feat/linux-unlocked-v1`), preserve existing Git history and valuable assets, and work incrementally.
   - If starting from an empty directory, scaffold a clean Vite + React + TypeScript project.
4. **Zero Placeholders or Dead Controls**: Every button, tab, filter, link, modal, and form must perform real, observable state changes. Never ship `TODO` comments, lorem ipsum, stubbed handlers, or fake compatibility data.
5. **Strict Security & Honesty Guardrails**:
   - The Terminal Playground and Browser Desktop Simulator must operate strictly on an **in-memory Virtual Filesystem (VFS)** in the browser. Never execute shell commands on the host OS or backend.
   - Clearly label the desktop and terminal as safe browser-based educational simulations.
   - Never fabricate hardware compatibility evidence, statistics, citations, or user counts.
   - Never deploy publicly without explicit user authorization.

---

## 1. PRODUCT IDENTITY & EDITORIAL PHILOSOPHY

- **Product Name**: Linux Unlocked
- **Tagline**: *Your computer. Your freedom.*
- **Mission**: Make Linux and operating system architecture understandable, approachable, and transparent for complete beginners, Windows/macOS switchers, CS students, developers, and enthusiasts.
- **Core Philosophy**: Be technically accurate, calm, and unbiased. Clearly explain both what Linux does well (modularity, package management, privacy, developer/server workflows) and where it has real limitations (Adobe Creative Cloud, kernel-level anti-cheat multiplayer games, certain proprietary peripherals).
- **Five Fundamental User Goals**:
  1. **DISCOVER** — Understand what Linux is and how operating systems work.
  2. **EXPERIENCE** — Try a simulated Linux desktop and safe terminal without installing anything.
  3. **LEARN** — Deepen technical understanding through a structured knowledge atlas.
  4. **CHOOSE** — Compare distributions and verify hardware/software compatibility.
  5. **SWITCH** — Prepare a safe, backup-first migration plan.
- **Visitor Journey**: Arrive curious -> Understand Linux -> Explore architecture -> Experience desktop & terminal -> Compare distributions -> Check compatibility -> Build a personalized migration plan. Every page must naturally guide the user to the next logical step.

---

## 2. TECHNICAL ARCHITECTURE & STACK

Build a 100% client-side, zero-backend static web application with no mandatory authentication, no paid APIs, and no paid assets.

| Layer | Technology |
| :--- | :--- |
| Framework & Language | React 18/19 + TypeScript (`strict: true`) |
| Build Tooling | Vite |
| Routing | React Router (HashRouter or History with SPA fallback so all 10 routes work cleanly) |
| Styling | Tailwind CSS + custom CSS design tokens |
| 3D Visualization | Native Three.js (`three`) with DPR clamping, IntersectionObserver pause, GPU disposal, and 2D/isometric canvas fallback |
| Motion | Selective CSS transitions / GSAP honoring `prefers-reduced-motion: reduce` |
| Search | Fuse.js (or weighted local full-text search) across all 6 content domains |
| Persistence | Typed `localStorage` store wrapped in `try/catch` with full export/inspect/reset controls |
| Verification | TypeScript (`tsc --noEmit`), Vite production build, and Playwright/Chromium multi-viewport E2E + visual audit |

### Required Directory Structure
```text
src/
├── styles/         # Design tokens, typography scale, dark scrollbars, print styles
├── types/          # Explicit TypeScript interfaces for lessons, atlas, distros, VFS, migration
├── data/           # Modular content datasets (discover, atlas, distributions, compatibility, migration, sources)
├── engines/        # Three.js hardware scene, in-memory VFS + shell interpreter, desktop window manager
├── store/          # LocalStorage persistence provider (progress, bookmarks, quiz, migration, preferences)
├── components/     # Header, Subnav, Footer, GlobalSearchModal (Ctrl+K), DepthSwitcher, Diagrams
└── pages/          # 10 dedicated route pages
```

---

## 3. VISUAL DESIGN SYSTEM & ART DIRECTION

Before writing UI components, lock in a **Precision Hardware Editorial & Technical Atlas** visual direction (inspired by industrial CAD schematics, editorial technology publications, and modern technical documentation).

### Color Tokens
- **Background Primary**: `#0A0C10` (deep graphite / near-black)
- **Surface Primary**: `#11151C` (charcoal)
- **Surface Secondary**: `#171C26` (elevated graphite)
- **Hairline Borders**: `#232B3A` (subtle), `#354156` (active)
- **Primary Accent**: `#3B82F6` / `#60A5FA` (electric blue — interactive states, kernel pathways, primary CTAs)
- **Secondary Accent**: `#8B5CF6` / `#A78BFA` (restrained violet — user-space distinction, technical depth)
- **Semantic Statuses**: Verified `#10B981`, Reported `#06B6D4`, Known Issues `#F59E0B`, Unknown `#94A3B8`
- **Typography Colors**: Warm white `#F3F4F6` (primary), Muted grey `#9CA3AF` (secondary), `#6B7280` (metadata)

### Typography
- **Headings**: `Space Grotesk` (tight tracking `-0.025em`)
- **Body**: `Inter` (line-height `1.65`, high contrast >= 4.5:1 WCAG AA)
- **Technical / Terminal / Metadata**: `JetBrains Mono`

### Strict Visual Anti-Patterns (Avoid Completely)
- Do NOT use floating glowing orbs, random neon lines, decorative particle backgrounds, or floating generic cubes.
- Do NOT use repetitive SaaS 3-column card grids or centered hero-after-hero layouts on every page. Give each section and route a distinct editorial composition (asymmetrical splits, blueprint inspectors, structured comparison matrices, interactive workspaces).
- Do NOT make everything glow or overuse glassmorphism.

---

## 4. COMPLETE ROUTE & FEATURE SPECIFICATIONS (ALL 10 ROUTES)

Build a consistent global navigation bar with the **Logo**, 5 primary goals (**Discover, Experience, Learn, Choose, Switch**), active state indicators, a **Global Search (`Ctrl+K` / `Cmd+K`)** button, responsive mobile drawer, breadcrumbs where helpful, and a complete footer linking all 10 routes with zero dead links.

### Route 1: `/` — Home (12 Distinct Editorial Sections)
1. **Hero**: Headline `"Your computer. Your freedom."`, subtext `"Understand Linux. Explore how it works. Experience it yourself. Find the right system for you."`, CTAs (`Explore Linux`, `Experience Linux`), paired with the interactive 3D **"Inside the Machine"** exploded motherboard visualiser and live component telemetry inspector.
2. **The Knowledge Gap**: Asymmetrical breakdown of 5 real barriers (jargon, distro paradox of choice, command-line myths, hardware anxiety, installation fear) with direct links to the tools that solve them.
3. **What is Linux?**: Clear architectural visual distinguishing the **Linux Kernel** from a complete **Linux Distribution**.
4. **Inside the Machine**: Interactive 7-layer stack (CPU, Memory, Storage, Drivers, Kernel, Processes, User Applications) with live signal tracing (e.g., tracing `open()` from Ring 3 to NVMe DMA).
5. **Discover the Ecosystem**: Tabular breakdown of Distributions, Desktop Environments, Package Managers, and Open Standards.
6. **Experience Linux Preview**: Interactive preview card leading to `/experience`.
7. **Explore the Terminal Preview**: Live functional mini-terminal running safe commands (`pwd`, `ls -la`, `cat welcome.txt`, `tree`, `uname -a`) leading to `/terminal`.
8. **Find Your Distribution**: Quick 4-goal interactive matcher leading to `/distributions`.
9. **Check Compatibility**: Live evidence-status preview leading to `/compatibility`.
10. **Plan Your Migration**: 4-stage transition roadmap leading to `/migration`.
11. **Linux Atlas**: Curated entry points into `/learn`.
12. **Final CTA & Footer**: Mission, all 10 routes, source registry link, local data reset, and trademark notice.

### Route 2: `/discover` — Discover Linux (12 Modules)
Implement all 12 modules with complete, original educational writing:
1. What is Linux? | 2. What is an operating system? | 3. Linux kernel explained | 4. Linux vs. Windows vs. macOS | 5. Linux distributions | 6. Desktop environments | 7. File systems | 8. Package managers | 9. Open-source software | 10. Linux in servers and cloud computing | 11. Linux in embedded systems | 12. Linux in development environments.
- **Required per module**: Introduction, 3 live explanation depth levels (**BEGINNER**, **PRACTICAL**, **TECHNICAL** — switching levels must replace the body explanation and code examples, not just toggle a badge), mental-model analogy, visual diagram, real-world example, key concepts, common misconceptions, related topics, and clickable upstream source links.
- **Progression**: Mark complete/incomplete, progress bar, previous/next module navigation, persisted in `localStorage`.

### Route 3: `/learn` — Linux Atlas (Knowledge Library)
- **14 Categories**: Fundamentals, OS Architecture, Kernel, Filesystem, Terminal, Shells, Networking, Security, Package Management, Desktop Environments, Distributions, Processes, Permissions, Open-Source Ecosystem.
- **Features**: Instant search, category filtering, 3 explanation depth switches per article, Table of Contents, breadcrumbs, reading progress, bookmarks (`localStorage`), recently viewed history, and related articles.

### Route 4: `/experience` — Browser Desktop Simulator
- Clearly labeled as a **browser-based educational demonstration** (not a real OS or host shell).
- **Window Manager**: Open, close, minimize to taskbar, maximize/restore, drag by titlebar, z-index focus stacking.
- **Desktop Shell**: Top/bottom switchable taskbar, Application Launcher, live clock, system tray status, desktop shortcuts.
- **6 Functional Apps**:
  1. **Files**: Browse the shared in-memory VFS (`/`, `/home/learner`, `/etc`, `/proc`), toggle hidden `.dotfiles`, create folders, open files in Text Editor.
  2. **Terminal**: Connected directly to the shared VFS.
  3. **Text Editor**: Edit text files and save changes back into the VFS.
  4. **System Monitor & Info**: Simulated kernel info, CPU/RAM metrics, and PID process table (`systemd`, `wayland`, `pipewire`, `bash`).
  5. **Software Center**: Demonstrates curated repository/Flathub installation toggles.
  6. **Settings**: Switch desktop wallpapers, accent colors, and taskbar position live.

### Route 5: `/terminal` — Terminal Playground
- **Custom In-Memory Virtual Filesystem** initialized with meaningful directories and files (`/home/learner/welcome.txt`, `.bashrc`, `Documents/`, `projects/`, `/etc/os-release`, `/etc/fstab`, `/proc/version`, `/proc/cpuinfo`, `/var/log/syslog`).
- **17 Safe Commands**: `help`, `pwd`, `ls` (`-a`, `-l`, `-la`), `cd`, `mkdir`, `touch`, `cat`, `echo` (with `>` and `>>` file redirection), `whoami`, `uname` (`-a`, `-r`, `-m`), `clear`, `history`, `tree`, `cp`, `mv`, `rm` (`-r`, with root-directory protection guardrail), and `reset`.
- **Learning UX**: Command history (`ArrowUp`/`ArrowDown`), `Tab` autocomplete, clickable command chips, Live Command Breakdown panel explaining the last executed command, and a 6-step auto-verifying Guided Beginner Tutorial.

### Route 6: `/distributions` — Distribution Explorer
- **8 Distributions**: Ubuntu, Fedora Workstation, Linux Mint, Debian, Arch Linux, openSUSE (Tumbleweed & Leap), Pop!_OS, Zorin OS.
- **Per Distribution**: Custom SVG emblem, description, lineage, intended audience, difficulty, desktop environments, package management, release/kernel model, honest advantages, honest limitations, official website, and documentation link.
- **Interactive Tools**: Multi-tag filters (Beginner, Developer, Gaming, Older Hardware, General Desktop, Customisation, Stability), search, side-by-side comparison table (up to 4 distros), detail inspection panel, and a **6-question weighted Recommendation Quiz** returning ranked matches with explicit trade-offs (never claiming one universally best distro).

### Route 7: `/compatibility` — Hardware & Software Compatibility
- **10 Categories**: Laptops, Desktop PCs, Graphics cards, Wi-Fi adapters, Bluetooth, Audio, Printers, Storage, Peripherals, Essential applications.
- **4 Explicit Statuses**: `Verified compatible`, `Reported compatible`, `Known issues`, `Unknown / insufficient evidence`.
- **Required Fields**: Device/software name, status badge, technical notes, verification date, and real upstream source URL (e.g., `docs.kernel.org`, `fwupd.org`, `linux-hardware.org`, `protondb.com`, `openprinting.org`).
- **Self-Check Guide**: Actionable instructions for inspecting hardware using a Live USB session, `lspci -nnk`, `lsusb`, and Windows Device Manager Hardware IDs.

### Route 8: `/migration` — 8-Step Migration Planner
- **Mandatory Safety Banner**: Explicitly warn that partitioning/installing any OS carries data-loss risk and require verified backups + Live USB testing first.
- **8 Interactive Steps** (persisted in `localStorage` with Back/Next navigation, live summary sidebar, reset, print, and Markdown `.md` export):
  1. Current OS & primary workflow
  2. Hardware & GPU profile
  3. Essential daily software selection
  4. Honest Linux alternatives & trade-off analysis (explicitly flagging Adobe CC, VBA macros, and kernel anti-cheat blockers)
  5. Target distribution selection (synced with `/distributions`)
  6. Backup checklist (3-2-1 rule, BitLocker recovery key warning, SSH/2FA/bookmark export)
  7. Installation options compared (Live USB, Virtual Machine, Dual Boot, Full Clean Install with risk profiles)
  8. Personalized interactive readiness checklist

### Route 9: `/about` & Route 10: `/sources`
- `/about`: Product mission, editorial neutrality principles, live `localStorage` state viewer + one-click reset, and WCAG 2.2 AA accessibility statement.
- `/sources`: Filterable **Central Source Registry** table listing source name, upstream publisher, topic domain, scope notes, and clickable official URLs (`kernel.org`, `gnu.org`, `wiki.archlinux.org`, `debian.org`, `docs.fedoraproject.org`, `freedesktop.org`, `systemd.io`, `docs.flatpak.org`, `protondb.com`, `fwupd.org`, `top500.org`, `opensource.org`).

### Global Search (`Ctrl+K` / `Cmd+K`)
- Modal searching across all 6 domains (Discover Lessons, Linux Atlas, Distributions, Terminal Commands, Compatibility Entries, Migration Resources) with quick suggestions, grouped results, empty states, and direct navigation.

---

## 5. THREE.JS "INSIDE THE MACHINE" 3D SPECIFICATION

Build a meaningful, industrial-CAD-inspired 3D computer motherboard visualization:
- **Components**: Multi-layer ATX PCB with standoffs, CPU substrate + brushed IHS, VRM/finned thermal heatsink with copper heatpipes, 4× DDR5 DIMM modules, dual-fan PCIe x16 GPU, M.2 NVMe SSD, Rear I/O shroud, and animated PCIe/kernel-bus signal pathways.
- **Interactions**: Pointer drag orbit, hover highlight via raycasting, click-to-inspect synced to the educational telemetry panel, smooth **Exploded <-> Assembled** toggle, camera presets (`Isometric`, `Top View`, `Reset`), and an accessible keyboard toolbar listing all 8 components so 3D is never the sole path to information.
- **Performance & Fallbacks**: Clamp `devicePixelRatio <= 2`, pause rendering via `IntersectionObserver` when offscreen, dispose WebGL resources on unmount, disable auto-rotation under `prefers-reduced-motion: reduce`, and provide a clean isometric 2D/3D canvas fallback if WebGL is unavailable.

---

## 6. AUTOMATED QA & DEFINITION OF DONE

Do NOT declare completion after `npm run build` succeeds. Run and pass every gate below before presenting the final summary:

1. **Static & Build Checks**:
   - `npx tsc --noEmit` passes with 0 TypeScript errors.
   - `npm run build` produces a clean production bundle with 0 unresolved imports.
2. **Automated Functional E2E Verification (Playwright / Headless Chromium)**:
   - Visit all 10 routes and verify non-empty headings, active nav states, and 0 console/runtime errors.
   - Verify `/discover` 3-level switching updates actual article text and persists completion in `localStorage`.
   - Verify `/terminal` VFS executes `mkdir`, `echo "..." > file`, `cat`, `tree`, `rm`, and `reset` cleanly.
   - Verify `/experience` opens, drags/focuses, minimizes, maximizes, and closes windows, and saves a file from Text Editor to VFS.
   - Verify `/distributions` filters, comparison matrix, and quiz ranking update live.
   - Verify `/compatibility` category + status filters and `/migration` 8-step progression + Markdown export.
   - Verify `Ctrl+K` global search returns grouped results and navigates accurately.
3. **Multi-Viewport Visual & Responsive Audit**:
   - Inspect rendered screenshots at **1440px (Desktop)**, **1280px (Laptop)**, **768px (Tablet)**, and **390px (Mobile)**.
   - Verify **zero horizontal overflow** (`document.documentElement.scrollWidth <= window.innerWidth`) at every breakpoint, readable typography, accessible focus rings, and clean mobile navigation.
4. **Documentation**:
   - Include a clear `README.md` with local setup, architecture overview, QA verification results, and static deployment instructions (Vercel / Netlify / Cloudflare Pages / GitHub Pages).

Now inspect the workspace and execute the entire build end-to-end.
