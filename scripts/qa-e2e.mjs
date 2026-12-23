import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const PORT = Number(process.env.QA_PORT || 3411);
const CDP_PORT = Number(process.env.QA_CDP_PORT || 9233);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const WORKDIR = process.cwd();
const BROWSER_BIN = process.env.QA_BROWSER_BIN || '/opt/brave-bin/brave';
const SCREENSHOT_DIR = process.env.QA_SCREENSHOT_DIR || '';
const SERVER_ENTRY = path.join(WORKDIR, 'dist', 'server.js');

if (!fs.existsSync(SERVER_ENTRY)) {
  console.error('dist/server.js not found. Run `npm run build` (or `bun run build`) first.');
  process.exit(1);
}

if (!fs.existsSync(BROWSER_BIN)) {
  console.error(`Browser binary not found at ${BROWSER_BIN}. Set QA_BROWSER_BIN to override.`);
  process.exit(1);
}

if (SCREENSHOT_DIR) {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
}

class CdpClient {
  constructor(wsUrl) {
    this.ws = new WebSocket(wsUrl);
    this.nextId = 1;
    this.pending = new Map();
  }

  async connect() {
    await new Promise((resolve, reject) => {
      this.ws.addEventListener('open', resolve, { once: true });
      this.ws.addEventListener('error', reject, { once: true });
    });
    this.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.id && this.pending.has(msg.id)) {
        const { resolve, reject } = this.pending.get(msg.id);
        this.pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message || JSON.stringify(msg.error)));
        else resolve(msg.result);
      }
    });
  }

  send(method, params = {}) {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.ws.send(JSON.stringify({ id, method, params }));
    });
  }

  async evalJs(expression) {
    const res = await this.send('Runtime.evaluate', {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(`JS Eval Exception: ${JSON.stringify(res.exceptionDetails)}`);
    }
    return res.result?.value;
  }

  async captureIfRequested(fileName) {
    if (!SCREENSHOT_DIR) return;
    const shot = await this.send('Page.captureScreenshot', { format: 'png' });
    fs.writeFileSync(path.join(SCREENSHOT_DIR, fileName), Buffer.from(shot.data, 'base64'));
  }

  async navigateAndWaitReady(url, settleMs = 150) {
    await this.send('Page.navigate', { url });
    const start = Date.now();
    while (Date.now() - start < 10000) {
      const ready = await this.evalJs(`(() => {
        const h1 = document.querySelector('h1');
        return Boolean(h1 && h1.textContent && h1.textContent.trim().length > 0);
      })()`);
      if (ready) break;
      await sleep(80);
    }
    if (settleMs > 0) await sleep(settleMs);
  }

  close() {
    this.ws.close();
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForHttp(url, timeoutMs = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(url);
      if (res.ok) return res;
    } catch {
      // retry until server / browser ready
    }
    await sleep(250);
  }
  throw new Error(`Timed out waiting for ${url}`);
}

async function main() {
  const serverProc = spawn('node', [SERVER_ENTRY], {
    cwd: WORKDIR,
    env: { ...process.env, NODE_ENV: 'production', PORT: String(PORT) },
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  let serverLogs = '';
  serverProc.stdout.on('data', (d) => {
    serverLogs += d.toString();
  });
  serverProc.stderr.on('data', (d) => {
    serverLogs += d.toString();
  });

  const userDataDir = `/tmp/linux-unlocked-qa-${Date.now()}`;
  const braveProc = spawn(
    BROWSER_BIN,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-dev-shm-usage',
      '--no-first-run',
      '--no-default-browser-check',
      '--disable-gpu-sandbox',
      '--enable-webgl',
      '--use-gl=angle',
      '--use-angle=swiftshader-webgl',
      '--enable-unsafe-swiftshader',
      '--remote-debugging-address=127.0.0.1',
      `--remote-debugging-port=${CDP_PORT}`,
      `--user-data-dir=${userDataDir}`,
      'about:blank',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'] },
  );

  let browserLogs = '';
  braveProc.stdout.on('data', (d) => {
    browserLogs += d.toString();
  });
  braveProc.stderr.on('data', (d) => {
    browserLogs += d.toString();
  });

  let client;
  try {
    await waitForHttp(`${BASE_URL}/api/health`);
    const targetsRes = await waitForHttp(`http://127.0.0.1:${CDP_PORT}/json/list`, 30000).catch((err) => {
      throw new Error(`${err.message}\nBrowser logs:\n${browserLogs.slice(-1500)}`);
    });
    const targets = await targetsRes.json();
    const pageTarget = targets.find((t) => t.type === 'page') || targets[0];
    if (!pageTarget?.webSocketDebuggerUrl) {
      throw new Error(`No CDP page target found: ${JSON.stringify(targets)}`);
    }

    client = new CdpClient(pageTarget.webSocketDebuggerUrl);
    await client.connect();
    await client.send('Page.enable');
    await client.send('Runtime.enable');
    await client.send('Network.enable');

    const runtimeErrors = [];
    const externalFontRequests = [];
    client.ws.addEventListener('message', (evt) => {
      const msg = JSON.parse(String(evt.data));
      if (msg.method === 'Runtime.exceptionThrown') {
        runtimeErrors.push(JSON.stringify(msg.params.exceptionDetails));
      }
      if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
        runtimeErrors.push(msg.params.args.map((a) => a.value || a.description).join(' '));
      }
      if (
        msg.method === 'Network.requestWillBeSent' &&
        /fonts\.(googleapis|gstatic)\.com/i.test(msg.params?.request?.url || '')
      ) {
        externalFontRequests.push(msg.params.request.url);
      }
    });

    const routes = [
      '/',
      '/discover',
      '/learn',
      '/experience',
      '/terminal',
      '/distributions',
      '/compatibility',
      '/migration',
      '/about',
      '/sources',
    ];

    const viewports = [
      { name: 'desktop-1440', width: 1440, height: 900 },
      { name: 'laptop-1280', width: 1280, height: 800 },
      { name: 'tablet-768', width: 768, height: 1024 },
      { name: 'mobile-390', width: 390, height: 844 },
      { name: 'phone-320', width: 320, height: 740 },
    ];

    const routeAudit = [];

    for (const vp of viewports) {
      await client.send('Emulation.setDeviceMetricsOverride', {
        width: vp.width,
        height: vp.height,
        deviceScaleFactor: 1,
        mobile: vp.width < 768,
      });

      for (const route of routes) {
        await client.navigateAndWaitReady(`${BASE_URL}${route}`, 120);
        const check = await client.evalJs(`(() => {
          const h1 = document.querySelector('h1');
          return {
            path: window.location.pathname,
            title: document.title,
            h1Text: h1 ? h1.textContent.trim() : '',
            scrollWidth: document.documentElement.scrollWidth,
            innerWidth: window.innerWidth,
            overflow: document.documentElement.scrollWidth > window.innerWidth,
          };
        })()`);
        routeAudit.push({ viewport: vp.name, route, ...check });
        if (!check.h1Text) throw new Error(`Missing <h1> on ${route} (${vp.name})`);
        if (route !== '/' && !check.title.includes('Linux Unlocked')) {
          throw new Error(`Invalid route title on ${route}: ${check.title}`);
        }
        if (check.overflow) {
          throw new Error(
            `Horizontal overflow on ${route} (${vp.name}): scrollWidth=${check.scrollWidth} > innerWidth=${check.innerWidth}`,
          );
        }
      }
    }

    // Functional E2E tests at 1440x900
    await client.send('Emulation.setDeviceMetricsOverride', {
      width: 1440,
      height: 900,
      deviceScaleFactor: 1,
      mobile: false,
    });

    // 1A. Boot the workstation and exercise the terminal before scrolling to the hardware lab.
    await client.navigateAndWaitReady(`${BASE_URL}/`, 1200);
    await client.captureIfRequested('home-user-1440.png');
    const userHomeCheck = await client.evalJs(`(async () => {
      const model = document.querySelector('.studio-model');
      document.getElementById('boot')?.scrollIntoView({ behavior: 'instant' });
      const steps = document.querySelectorAll('.step-list button');
      steps[2]?.click();
      for (let i = 0; i < 100; i++) {
        if (model?.dataset.renderer === 'live' && model.dataset.phase === '3') break;
        await new Promise(r => setTimeout(r, 80));
      }
      const kernelView = steps.length === 4 && model?.dataset.phase === '3' &&
        model.dataset.renderer === 'live' && model.querySelector('canvas')?.width > 300 &&
        steps[2]?.getAttribute('aria-expanded') === 'true';
      steps[0]?.click();
      const quick = document.querySelector('[aria-label="Interactive terminal preview"]');
      const paths = document.querySelectorAll('.learning-paths a');
      const pwd = Array.from(quick?.querySelectorAll('button') ?? []).find(b => b.textContent === 'pwd');
      pwd?.click();
      await new Promise(r => setTimeout(r, 100));
      const ranCommand = quick?.textContent.includes('/home/learner');
      for (const command of ['whoami', 'ls', 'uname -r']) {
        Array.from(quick?.querySelectorAll('button') ?? []).find(b => b.textContent === command)?.click();
        await new Promise(r => setTimeout(r, 60));
      }
      const finishedPractice = document.querySelectorAll('.practice [data-complete="true"]').length === 4;
      document.getElementById('hardware')?.scrollIntoView({ behavior: 'instant' });
      for (let i = 0; i < 100; i++) {
        if (document.querySelector('[data-testid="motherboard-3d-stage"] canvas')) break;
        await new Promise(r => setTimeout(r, 80));
      }
      const stage = document.querySelector('[data-testid="motherboard-3d-stage"]');
      const hasUserView = Boolean(document.querySelector('[data-testid="home-user-view"]'));
      const hasUserHwGuide = Boolean(document.querySelector('[data-testid="user-hw-explainer"]'));
      const peekBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Peek Inside'));
      peekBtn?.click();
      await new Promise(r => setTimeout(r, 120));
      const peekExploded = stage?.getAttribute('data-exploded') === 'true';
      const translatorInput = document.querySelector('input[aria-label="Translate Windows or macOS app to Linux equivalent"]');
      if (translatorInput) {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(translatorInput, 'diskmgmt');
        translatorInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      await new Promise(r => setTimeout(r, 80));
      const translatorHasLsblk = document.body.textContent.includes('GParted / GNOME Disks');
      return {
        kernelView, finishedPractice, ranCommand, pathCount: paths.length, hasUserView,
        hasUserHwGuide,
        hasCanvas: Boolean(stage?.querySelector('canvas')),
        peekExploded,
        translatorHasLsblk,
        noSyscallClutter: !document.querySelector('[data-testid="workbench-syscall"]'),
      };
    })()`);
    await client.captureIfRequested('hardware-1440.png');
    if (
      !userHomeCheck.kernelView ||
      !userHomeCheck.finishedPractice ||
      !userHomeCheck.ranCommand ||
      userHomeCheck.pathCount !== 4 ||
      !userHomeCheck.hasUserView ||
      !userHomeCheck.hasUserHwGuide ||
      !userHomeCheck.hasCanvas ||
      !userHomeCheck.peekExploded ||
      !userHomeCheck.translatorHasLsblk ||
      !userHomeCheck.noSyscallClutter
    ) {
      throw new Error(`Home User Mode check failed: ${JSON.stringify(userHomeCheck)}`);
    }

    // 1B. Switch to Dev Mode: GLSL Lenses, Cannon-es Physics, GSAP ScrollTrigger, 4-Tab Workbench, Mini-Terminal & Graphics Lab
    await client.evalJs(`(async () => {
      window.scrollTo({ top: 0, behavior: 'instant' });
      const devBtn = Array.from(document.querySelectorAll('[data-testid="site-mode-switcher"] button')).find(b => b.textContent.includes('Dev'));
      devBtn?.click();
      // Both the developer view and its WebGL engine are loaded on demand.
      for (let i = 0; i < 100; i++) {
        const thermalBtn = Array.from(document.querySelectorAll('[data-testid="home-dev-view"] button')).find(b => b.textContent.trim() === 'Thermal IR');
        if (thermalBtn && !thermalBtn.disabled) {
          thermalBtn.click();
          break;
        }
        await new Promise(r => setTimeout(r, 80));
      }
      await new Promise(r => setTimeout(r, 150));
    })()`);
    await client.captureIfRequested('home-thermal-1440.png');
    const homeCheck = await client.evalJs(`(async () => {
      const stage = document.querySelector('[data-testid="motherboard-3d-stage"]');
      const hasDevView = Boolean(document.querySelector('[data-testid="home-dev-view"]'));
      const lensWasThermal = stage?.getAttribute('data-lens') === 'thermal';
      const asciiBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'ASCII');
      asciiBtn?.click();
      await new Promise(r => setTimeout(r, 100));
      const hasAsciiCanvas = Boolean(document.querySelector('[data-testid="ascii-shader-canvas"]'));
      const pbrBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'PBR');
      pbrBtn?.click();
      await new Promise(r => setTimeout(r, 80));
      const dropBtn = document.querySelector('[data-testid="physics-drop-btn"]');
      dropBtn?.click();
      await new Promise(r => setTimeout(r, 120));
      const physicsSpawned = dropBtn?.textContent?.includes('(1)');
      const explodeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Explode View'));
      if (stage?.getAttribute('data-exploded') !== 'true') explodeBtn?.click();
      const probeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Run Probe Here'));
      probeBtn?.click();
      await new Promise(r => setTimeout(r, 80));
      const protonBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Proton 3D'));
      protonBtn?.click();
      await new Promise(r => setTimeout(r, 80));
      const hasWorkload76C = document.body.textContent.includes('76°C');
      const inlineCliText = document.querySelector('[data-testid="workbench-inline-cli-output"]')?.textContent || '';
      const driverTab = Array.from(document.querySelectorAll('[role="tab"]')).find(b => b.textContent.includes('Drivers'));
      driverTab?.click();
      await new Promise(r => setTimeout(r, 80));
      const vmdBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Intel VMD / RST RAID'));
      vmdBtn?.click();
      await new Promise(r => setTimeout(r, 80));
      const driverSelectedId = stage?.getAttribute('data-selected');
      const syscallTab = Array.from(document.querySelectorAll('[role="tab"]')).find(b => b.textContent.includes('Syscall 7L'));
      syscallTab?.click();
      await new Promise(r => setTimeout(r, 80));
      const syscallText = document.querySelector('[data-testid="workbench-syscall"]')?.textContent || '';
      const inspectTab = Array.from(document.querySelectorAll('[role="tab"]')).find(b => b.textContent.includes('Inspect'));
      inspectTab?.click();
      const fastfetchBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'fastfetch');
      fastfetchBtn?.click();
      const probeBrowserBtn = document.querySelector('[data-testid="run-browser-probe-btn"]');
      probeBrowserBtn?.click();
      const expandGraphicsBtn = document.querySelector('[data-testid="toggle-all-graphics-btn"]');
      expandGraphicsBtn?.click();
      for (let w = 0; w < 20; w++) {
        if (document.querySelector('[data-testid="browser-probe-results"]')) break;
        await new Promise(r => setTimeout(r, 100));
      }
      const probeResultsText = document.querySelector('[data-testid="browser-probe-results"]')?.textContent || '';
      const graphicsLabText = document.querySelector('[data-testid="graphics-lab-panel"]')?.textContent || '';
      const beatCount = document.querySelectorAll('[data-beat-idx]').length;
      const blueprintBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Blueprint'));
      blueprintBtn?.click();
      await new Promise(r => setTimeout(r, 60));
      const blueprintPressed = blueprintBtn?.getAttribute('aria-pressed') === 'true';
      blueprintBtn?.click();
      await new Promise(r => setTimeout(r, 80));
      const tourBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Auto-Tour 3D'));
      tourBtn?.click();
      await new Promise(r => setTimeout(r, 350));
      const tourActiveText = Array.from(document.querySelectorAll('button')).some(b => b.textContent.includes('Stop 3D Tour'));
      const manifestHref = document.querySelector('link[rel="manifest"]')?.getAttribute('href') || '';
      const loadedFontFamilies = Array.from(document.fonts).map(f => f.family);
      return {
        hasDevView,
        explodedAttr: stage?.getAttribute('data-exploded'),
        hasCanvas: Boolean(stage?.querySelector('canvas')),
        lensWasThermal,
        blueprintPressed,
        hasAsciiCanvas,
        physicsSpawned,
        hasWorkload76C,
        inlineCliOk: inlineCliText.includes('lscpu'),
        driverSelectedId,
        syscallTabOk: syscallText.includes('Trace open()'),
        hasGraphicsLab:
          graphicsLabText.includes('PlayCanvas') &&
          graphicsLabText.includes('Unicorn Studio') &&
          graphicsLabText.includes('WebXR'),
        hasZoomButtons: Boolean(document.querySelector('[aria-label="Zoom in 3D motherboard"]')),
        hasBrowserProbe: probeResultsText.includes('sum=1250025000') && probeResultsText.includes('WebGPU'),
        bodyHasFastfetch: document.body.textContent.includes('Linux Unlocked Sandbox 2026'),
        beatCount,
        tourActiveText,
        manifestHref,
        loadedFontsCount: loadedFontFamilies.length,
      };
    })()`);
    await client.captureIfRequested('home-1440.png');
    if (
      !homeCheck.hasDevView ||
      !homeCheck.hasCanvas ||
      homeCheck.explodedAttr !== 'true' ||
      !homeCheck.lensWasThermal ||
      !homeCheck.blueprintPressed ||
      !homeCheck.hasAsciiCanvas ||
      !homeCheck.physicsSpawned ||
      !homeCheck.hasWorkload76C ||
      !homeCheck.bodyHasFastfetch ||
      !homeCheck.inlineCliOk ||
      homeCheck.driverSelectedId !== 'nvme' ||
      !homeCheck.syscallTabOk ||
      !homeCheck.hasGraphicsLab ||
      !homeCheck.hasZoomButtons ||
      !homeCheck.hasBrowserProbe
    ) {
      throw new Error(`Home Dev Mode 3D / shaders / physics / workbench check failed: ${JSON.stringify(homeCheck)}`);
    }
    if (homeCheck.beatCount < 4 || !homeCheck.tourActiveText) {
      throw new Error(`Home 3D walkthrough / Auto-Tour check failed: ${JSON.stringify(homeCheck)}`);
    }
    if (!homeCheck.manifestHref) {
      throw new Error(`PWA manifest link missing on /`);
    }

    // Reset Blueprint & Explode for clean mobile capture later
    await client.evalJs(`(() => {
      const stopBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Stop 3D Tour'));
      stopBtn?.click();
      const resetBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Reset');
      resetBtn?.click();
    })()`);

    // 2. Discover 3-level switching & completion persistence
    await client.navigateAndWaitReady(`${BASE_URL}/discover`, 150);
    const discoverCheck = await client.evalJs(`(async () => {
      document.querySelector('.check-options button')?.click();
      document.querySelector('.check-demo button')?.click();
      await new Promise(r => setTimeout(r, 150));
      const hasFeedback = Boolean(document.querySelector('.lesson-check [role="status"]')?.textContent);
      const hasOutput = Boolean(document.querySelector('.lesson-check pre')?.textContent.includes('Linux 6.'));
      const techBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Technical');
      techBtn?.click();
      await new Promise(r => setTimeout(r, 250));
      const diagramOptions = document.querySelectorAll('[data-testid="discover-diagram"] [role="option"]');
      diagramOptions[1]?.click();
      await new Promise(r => setTimeout(r, 100));
      const diagramLayer2 = Boolean(document.querySelector('[data-testid="discover-diagram-detail"]')?.textContent?.includes('Layer 2/'));
      const depthBody = document.querySelector('[data-testid="discover-depth-body"]');
      const completeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Mark Module Complete'));
      completeBtn?.click();
      await new Promise(r => setTimeout(r, 150));
      const stored = JSON.parse(localStorage.getItem('linux-unlocked-state-v1') || '{}');
      return {
        hasFeedback, hasOutput,
        depthAttr: depthBody?.getAttribute('data-depth'),
        diagramLayer2,
        hasMonolithicText: Boolean(depthBody?.textContent?.includes('monolithic kernel')),
        completedIds: stored.completedDiscoverIds || [],
      };
    })()`);
    if (!discoverCheck.hasFeedback || !discoverCheck.hasOutput || discoverCheck.depthAttr !== 'technical' || !discoverCheck.diagramLayer2 || !discoverCheck.hasMonolithicText || discoverCheck.completedIds.length === 0) {
      throw new Error(`Discover check failed: ${JSON.stringify(discoverCheck)}`);
    }

    await client.navigateAndWaitReady(BASE_URL + '/', 150);
    // Dev mode is persistent. Return to the learner view and verify the course handoff.
    await client.evalJs(`document.querySelector('[data-testid="site-mode-switcher"] button')?.click()`);
    await sleep(250);
    const resumeHref = await client.evalJs(`document.querySelector('.hero-actions a')?.getAttribute('href')`);
    if (resumeHref !== '/discover?module=what-is-an-os') throw new Error('Resume link: ' + resumeHref);

    // 3. Terminal Playground grep + pipe + VFS CRUD + Intermediate Missions
    await client.navigateAndWaitReady(`${BASE_URL}/terminal`, 150);
    const terminalCheck = await client.evalJs(`(async () => {
      const input = document.querySelector('input[aria-label="Terminal command input"]');
      const form = input.closest('form');
      const runCmd = async (cmd) => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(input, cmd);
        input.dispatchEvent(new Event('input', { bubbles: true }));
        await new Promise(r => setTimeout(r, 40));
        form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
        await new Promise(r => setTimeout(r, 80));
      };
      await runCmd('mkdir qa_lab');
      await runCmd('echo "hello kernel world" > qa_lab/msg.txt');
      await runCmd('cat qa_lab/msg.txt | grep kernel');
      await runCmd('rm -r qa_lab');
      await runCmd('cat /var/log/syslog | grep -i pipewire');
      await runCmd('flatpak install obs');
      await runCmd('systemctl status pipewire');
      const chmodBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Run chmod 755 projects/check-usb.sh'));
      chmodBtn?.click();
      await new Promise(r => setTimeout(r, 100));
      const interTab = Array.from(document.querySelectorAll('[role="tab"]')).find(b => b.textContent.includes('Intermediate'));
      interTab?.click();
      await new Promise(r => setTimeout(r, 120));
      const outText = document.querySelector('[data-testid="terminal-output"]')?.textContent || '';
      const stored = JSON.parse(localStorage.getItem('linux-unlocked-state-v1') || '{}');
      return {
        matchedKernel: outText.includes('hello kernel world'),
        hasObsInstall: outText.includes('Installed obs'),
        hasSystemctl: outText.includes('pipewire.service'),
        interTabText: interTab?.textContent?.trim() || '',
        completedMissionIds: stored.completedMissionIds || [],
        installedPackages: stored.desktopPrefs?.installedPackages || [],
      };
    })()`);
    await client.captureIfRequested('terminal-1440.png');
    if (
      !terminalCheck.matchedKernel ||
      !terminalCheck.hasObsInstall ||
      !terminalCheck.hasSystemctl ||
      !terminalCheck.completedMissionIds.includes('mis-1-grep-pipewire') ||
      !terminalCheck.completedMissionIds.includes('mis-3-chmod') ||
      !terminalCheck.installedPackages.includes('obs')
    ) {
      throw new Error(`Terminal & Intermediate Missions check failed: ${JSON.stringify(terminalCheck)}`);
    }

    // 4. Desktop Simulator: Auto-Tiling, WS2 Workspace Switch, Software Sync & Text Editor Save
    await client.navigateAndWaitReady(`${BASE_URL}/experience`, 150);
    const expCheck = await client.evalJs(`(async () => {
      const tilingBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Tiling / COSMIC'));
      tilingBtn?.click();
      await new Promise(r => setTimeout(r, 120));
      const hasAutoTile = document.body.textContent.includes('AUTO-TILE');
      const ws2Btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'WS2');
      ws2Btn?.click();
      await new Promise(r => setTimeout(r, 100));
      const ws1Btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'WS1');
      ws1Btn?.click();
      await new Promise(r => setTimeout(r, 100));
      const downloadsBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Downloads');
      downloadsBtn?.click();
      await new Promise(r => setTimeout(r, 120));
      const vlcExeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('vlc-setup.exe'));
      vlcExeBtn?.click();
      await new Promise(r => setTimeout(r, 120));
      const hasExeInterceptor = Boolean(document.querySelector('[data-testid="exe-interceptor-banner"]')?.textContent?.includes('Native Package Available'));
      const installNativeBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Install Native in Software Center'));
      installNativeBtn?.click();
      await new Promise(r => setTimeout(r, 150));
      const flatsealTabBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Permissions (Flatseal)'));
      flatsealTabBtn?.click();
      await new Promise(r => setTimeout(r, 120));
      const hasFlatsealPanel = Boolean(document.querySelector('[data-testid="flatpak-permissions-panel"]'));
      const openEditorBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Open Text Editor'));
      openEditorBtn?.click();
      await new Promise(r => setTimeout(r, 150));
      const saveBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Save File'));
      saveBtn?.click();
      await new Promise(r => setTimeout(r, 120));
      return {
        hasAutoTile,
        hasExeInterceptor,
        hasFlatsealPanel,
        hasEditorStatus: document.body.textContent.includes('Saved to /home/learner/welcome.txt'),
      };
    })()`);
    await client.captureIfRequested('experience-1440.png');
    if (!expCheck.hasAutoTile || !expCheck.hasExeInterceptor || !expCheck.hasFlatsealPanel || !expCheck.hasEditorStatus) {
      throw new Error(`Experience desktop simulator check failed: ${JSON.stringify(expCheck)}`);
    }

    // 5. Compatibility Hardware Probe Decoder
    await client.navigateAndWaitReady(`${BASE_URL}/compatibility`, 150);
    const compatCheck = await client.evalJs(`(async () => {
      const nvSampleBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('NVIDIA / Realtek Sample'));
      nvSampleBtn?.click();
      await new Promise(r => setTimeout(r, 150));
      const resultsText = document.querySelector('[data-testid="hardware-decoder-results"]')?.textContent || '';
      return {
        hasNvidia: resultsText.includes('nvidia'),
        hasRealtek: resultsText.includes('8852be') || resultsText.includes('rtw89'),
        hasKnownIssues: resultsText.includes('Known issues'),
        hasInspect3D: resultsText.includes('Inspect in 3D'),
        hasLinuxHwLookup: resultsText.includes('linux-hardware.org [10de:2882]'),
      };
    })()`);
    await client.captureIfRequested('compatibility-1440.png');
    if (
      !compatCheck.hasNvidia ||
      !compatCheck.hasRealtek ||
      !compatCheck.hasKnownIssues ||
      !compatCheck.hasInspect3D ||
      !compatCheck.hasLinuxHwLookup
    ) {
      throw new Error(`Compatibility Hardware Decoder check failed: ${JSON.stringify(compatCheck)}`);
    }

    // 6. Migration Step 6 Disk Layout Visualizer (Dual Boot + No-USB Partition) + Step 8 Markdown + Live Boot Lab
    await client.navigateAndWaitReady(`${BASE_URL}/migration`, 150);
    const migCheck = await client.evalJs(`(async () => {
      const step6Btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Install Path'));
      step6Btn?.click();
      await new Promise(r => setTimeout(r, 150));
      const noUsbBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('No-USB Partition Install'));
      noUsbBtn?.click();
      await new Promise(r => setTimeout(r, 150));
      const hasNoUsbLayout = document.body.textContent.includes('Simulated Disk Layout (No-USB Partition Install)');
      const hasNoUsbGuide = document.body.textContent.includes('5-Step No-USB Partition');
      const grubOutput = document.querySelector('[data-testid="grub-loopback-output"]')?.textContent || '';
      const hasGrubLoopback = grubOutput.includes('/casper/vmlinuz') && grubOutput.includes('loopback loop ($root)$iso_path');
      const dualBootBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Dual Boot Alongside Windows'));
      dualBootBtn?.click();
      await new Promise(r => setTimeout(r, 150));
      const hasLayout = document.body.textContent.includes('Simulated Disk Layout (Dual Boot)');
      const step8Btn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Export & Audit'));
      step8Btn?.click();
      await new Promise(r => setTimeout(r, 150));
      const hasMd = document.body.textContent.includes('# Linux Unlocked — Personal Migration Plan');
      const partBootBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Internal FAT32 Partition (No USB)'));
      partBootBtn?.click();
      const rstBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.includes('Storage Controller'));
      rstBtn?.click();
      const nextStageBtn = Array.from(document.querySelectorAll('button')).find(b => b.textContent.trim() === 'Next Stage');
      nextStageBtn?.click();
      nextStageBtn?.click();
      await new Promise(r => setTimeout(r, 120));
      const liveUsbLog = document.querySelector('[data-testid="live-usb-console"]')?.textContent || '';
      document.getElementById('live-usb-lab')?.scrollIntoView({ behavior: 'instant' });
      await new Promise(r => setTimeout(r, 120));
      return {
        hasNoUsbLayout,
        hasNoUsbGuide,
        hasGrubLoopback,
        hasLayout,
        hasMd,
        hasNoUsbBootLog: liveUsbLog.includes('NO-USB Boot Target'),
        hasRstWarning: liveUsbLog.includes('Intel VMD/RST'),
      };
    })()`);
    await client.captureIfRequested('migration-live-usb-1440.png');
    if (
      !migCheck.hasNoUsbLayout ||
      !migCheck.hasNoUsbGuide ||
      !migCheck.hasGrubLoopback ||
      !migCheck.hasLayout ||
      !migCheck.hasMd ||
      !migCheck.hasNoUsbBootLog ||
      !migCheck.hasRstWarning
    ) {
      throw new Error(`Migration planner / Live USB Lab check failed: ${JSON.stringify(migCheck)}`);
    }

    // 6b. Shareable Distributions Compare URL (?compare=arch-linux,fedora) & dynamic title check
    await client.navigateAndWaitReady(`${BASE_URL}/distributions?compare=arch-linux,fedora#compare`, 150);
    const distroShareCheck = await client.evalJs(`(() => {
      const compareText = document.getElementById('compare')?.textContent || '';
      return {
        title: document.title,
        hasArch: compareText.includes('Arch Linux'),
        hasFedora: compareText.includes('Fedora Workstation'),
        hasBazzite: document.body.textContent.includes('Bazzite'),
        hasShareBtn: compareText.includes('Copy Shareable Link'),
      };
    })()`);
    if (!distroShareCheck.hasArch || !distroShareCheck.hasFedora || !distroShareCheck.hasBazzite || !distroShareCheck.hasShareBtn) {
      throw new Error(`Distributions shareable compare check failed: ${JSON.stringify(distroShareCheck)}`);
    }

    // 7. Ctrl+K Global Search modal + navigation
    const searchCheck = await client.evalJs(`(async () => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true }));
      await new Promise(r => setTimeout(r, 450));
      const input = document.querySelector('input[aria-label="Search across all 6 Linux Unlocked domains"]');
      if (!input) return { modalOpened: false, hasGrepHit: false };
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
      setter.call(input, 'grep');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await new Promise(r => setTimeout(r, 200));
      const hasGrepHit = document.body.textContent.includes('grep (grep');
      return { modalOpened: true, hasGrepHit };
    })()`);
    if (!searchCheck.modalOpened || !searchCheck.hasGrepHit) {
      throw new Error(`Global Search check failed: ${JSON.stringify(searchCheck)}`);
    }

    // 8. Check no JS bundle exceeds 500 kB & capture Mobile 390px Home Screenshot
    const bundleSizes = fs
      .readdirSync(path.join(WORKDIR, 'dist', 'assets'))
      .filter((f) => f.endsWith('.js'))
      .map((f) => ({
        file: f,
        bytes: fs.statSync(path.join(WORKDIR, 'dist', 'assets', f)).size,
      }));
    const oversizedChunks = bundleSizes.filter((b) => b.bytes > 500 * 1024);
    if (oversizedChunks.length > 0) {
      throw new Error(`Oversized JS chunks >500kB: ${JSON.stringify(oversizedChunks)}`);
    }

    await client.send('Emulation.setDeviceMetricsOverride', {
      width: 390,
      height: 844,
      deviceScaleFactor: 1,
      mobile: true,
    });
    await client.navigateAndWaitReady(`${BASE_URL}/?mode=user`, 1000);
    await client.captureIfRequested('home-mobile-390.png');

    if (externalFontRequests.length > 0) {
      throw new Error(`External Google Fonts requests detected: ${externalFontRequests.join(', ')}`);
    }
    if (runtimeErrors.length > 0) {
      throw new Error(`Browser runtime/console errors detected: ${runtimeErrors.join(' | ')}`);
    }

    console.log(
      JSON.stringify(
        {
          totalRouteChecks: routeAudit.length,
          zeroOverflowAllViewports: routeAudit.every((r) => !r.overflow && r.h1Text.length > 0),
          externalFontRequests,
          userHomeCheck,
          homeCheck,
          discoverCheck,
          terminalCheck,
          expCheck,
          compatCheck,
          migCheck,
          distroShareCheck,
          searchCheck,
          runtimeErrors,
        },
        null,
        2,
      ),
    );
  } finally {
    client?.close();
    braveProc.kill('SIGTERM');
    serverProc.kill('SIGTERM');
    await Promise.race([
      new Promise((resolve) => braveProc.once('exit', resolve)),
      sleep(1500),
    ]);
    try {
      fs.rmSync(userDataDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup race
    }
    if (serverLogs && process.env.QA_VERBOSE) {
      console.error('Server logs:\n', serverLogs);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});

