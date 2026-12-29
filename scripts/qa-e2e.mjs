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
      '/learn/history/',
      '/learn/achievements/',
      '/learn/articles/',
      '/learn/saved/',
      '/learn/ingenuity/',
      '/learn/linus-torvalds/',
      '/learn/linux-boot-architecture/',
      '/try',
      '/experience',
      '/terminal',
      '/distributions',
      '/compatibility',
      '/games/',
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

    // Search from the index, follow a footnote, and open a saved article across navigations.
    await client.navigateAndWaitReady(BASE_URL + '/learn/', 300);
    const atlasCheck = await client.evalJs(`(async () => {
      const wait = () => new Promise(r => setTimeout(r, 220));
      const input = document.querySelector('#atlas-search');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, 'Ingenuity');
      input.dispatchEvent(new Event('input', { bubbles: true }));
      await wait();
      const search = location.search.includes('Ingenuity') && !!document.querySelector('.atlas-results a[href="/learn/ingenuity/"]');
      document.querySelector('.atlas-results a')?.click();
      await wait();
      const reader = document.querySelector('#atlas-reader h1')?.textContent === 'Linux on Mars';
      document.querySelector('[aria-label="Bookmark article"]')?.click();
      document.querySelector('.atlas-body sup a')?.click();
      await wait();
      const citation = location.hash === '#ref-first-flight' && !!document.querySelector('#ref-first-flight a[href^="https://science.nasa.gov/"]');
      document.querySelector('.atlas-tools nav a')?.click();
      await wait();
      document.querySelector('.atlas-nav a[href="/learn/saved/"]')?.click();
      await wait();
      const saved = !!document.querySelector('.atlas-results:first-of-type a[href="/learn/ingenuity/"]');
      document.querySelector('.atlas-nav a[href="/learn/history/"]')?.click();
      await wait();
      Array.from(document.querySelectorAll('.atlas-filters button')).find(b => b.textContent === '1990s')?.click();
      await wait();
      const years = Array.from(document.querySelectorAll('.atlas-line time'), t => Number(t.textContent));
      const era = years.includes(1991) && years.every(y => y >= 1990 && y < 2000);
      return {search,reader,citation,saved,era};
    })()`);
    if (!Object.values(atlasCheck).every(Boolean)) throw new Error('Atlas check failed '+JSON.stringify(atlasCheck));

    // 1A. Boot the Framework laptop, exercise the terminal and save a real switch requirement.
    await client.navigateAndWaitReady(`${BASE_URL}/`, 1200);
    await client.captureIfRequested('home-user-1440.png');
    const userHomeCheck = await client.evalJs(`(async () => {
      const model = document.querySelector('.studio-model');
      const lightweight = model?.dataset.renderer === 'idle' &&
        model.querySelector('img')?.src.endsWith('/framework.webp') &&
        !performance.getEntriesByType('resource').some(r => r.name.includes('/vendor-three') || r.name.endsWith('.glb'));
      document.querySelector('.scene-switch [aria-label="Plain background"]')?.click();
      await new Promise(r => setTimeout(r, 100));
      const plain = document.querySelector('.studio')?.dataset.scene === 'plain' &&
        !document.querySelector('.horizon img');
      document.querySelector('.scene-switch [aria-label="Moonrise"]')?.click();
      document.getElementById('boot')?.scrollIntoView({ behavior: 'instant' });
      const steps = document.querySelectorAll('.step-list button');
      steps[2]?.click();
      for (let i = 0; i < 100; i++) {
        if (model?.dataset.renderer === 'live' && model.dataset.phase === '3') break;
        await new Promise(r => setTimeout(r, 80));
      }
      const kernelView = performance.getEntriesByType('resource').some(r => r.name.endsWith('.glb')) &&
        steps.length === 4 && model?.dataset.phase === '3' &&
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
      const hasUserView = Boolean(document.querySelector('[data-testid="home-user-view"]'));
      const primary = document.querySelector('.hero-actions a')?.getAttribute('href');
      const exams = document.querySelector('[data-choice="exam-tools"]');
      exams?.click();
      await new Promise(r => setTimeout(r, 250));
      const stored = JSON.parse(localStorage.getItem('linux-unlocked-state-v1') || '{}');
      const switchCheck = Boolean(document.querySelector('.fit-result[data-warning="true"] a[href*="migration?step=3"]')) &&
        stored.migration?.selectedSoftware?.includes('exam-tools') && exams?.getAttribute('aria-pressed') === 'true';
      document.getElementById('fit')?.scrollIntoView({ behavior:'instant' });
      const translatorInput = document.querySelector('input[aria-label="Translate Windows or macOS app to Linux equivalent"]');
      if (translatorInput) {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
        setter.call(translatorInput, 'diskmgmt');
        translatorInput.dispatchEvent(new Event('input', { bubbles: true }));
      }
      await new Promise(r => setTimeout(r, 80));
      const translatorHasLsblk = document.body.textContent.includes('GParted / GNOME Disks');
      return {
        lightweight, plain, kernelView, finishedPractice, ranCommand, pathCount: paths.length, hasUserView,
        primary, switchCheck, translatorHasLsblk,
      };
    })()`);
    await client.captureIfRequested('switch-1440.png');
    if (
      !userHomeCheck.lightweight || !userHomeCheck.plain ||
      !userHomeCheck.kernelView || !userHomeCheck.finishedPractice || !userHomeCheck.ranCommand ||
      userHomeCheck.pathCount !== 4 || !userHomeCheck.hasUserView || !userHomeCheck.switchCheck ||
      userHomeCheck.primary !== '/try' || !userHomeCheck.translatorHasLsblk
    ) throw new Error(`Home user mode check failed: ${JSON.stringify(userHomeCheck)}`);

    // 1B. The developer tools work without loading the virtual machine.
    const homeCheck = await client.evalJs(`(async () => {
      const delay=ms=>new Promise(r=>setTimeout(r,ms));
      window.scrollTo({top:0, behavior:'instant'});
      document.querySelector('[data-testid="site-mode-switcher"] button:last-child')?.click();
      for(let i=0;i<100&&!document.querySelector('[data-testid="home-dev-view"]');i++)await delay(80);
      const options=document.querySelectorAll('[aria-label="7-layer operating system stack"] [role="option"]');
      options[3]?.click();
      document.querySelector('[data-testid="run-browser-probe-btn"]')?.click();
      document.querySelector('[data-testid="toggle-all-graphics-btn"]')?.click();
      Array.from(document.querySelectorAll('button')).find(b=>b.textContent.trim()==='fastfetch')?.click();
      for(let i=0;i<60&&!document.querySelector('[data-testid="browser-probe-results"]');i++)await delay(100);
      await delay(200);
      const probe=document.querySelector('[data-testid="browser-probe-results"]')?.textContent || '';
      const graphics=document.querySelector('[data-testid="graphics-lab-panel"]')?.textContent || '';
      return {
        hasStack: options.length===7 && options[3]?.getAttribute('aria-selected')==='true',
        hasGraphicsLab: graphics.includes('PlayCanvas') && graphics.includes('WebXR'),
        hasBrowserProbe: probe.includes('sum=1250025000') && probe.includes('WebGPU'),
        hasTerminal: document.body.textContent.includes('Linux Unlocked Sandbox 2026'),
        hasManifest: !!document.querySelector('link[rel="manifest"]')?.href,
        noSnapshot: !performance.getEntriesByType('resource').some(r=>r.name.includes('desktop.zst')),
      };
    })()`);
    if(!Object.values(homeCheck).every(Boolean))throw new Error('Developer tools: '+JSON.stringify(homeCheck));
    await client.captureIfRequested('home-dev-1440.png');

    // 1C. An opaque-origin guest must actually modify the file. No mock shell
    // or access to the contents of the guest's memory from the test runner.
    await client.navigateAndWaitReady(BASE_URL+'/try',250);
    const machineCheck=await client.evalJs(`(async () => {
      const delay=ms=>new Promise(r=>setTimeout(r,ms));
      const button=label=>Array.from(document.querySelectorAll('main button')).find(b=>b.textContent.trim()===label);
      const idle=!document.querySelector('iframe')&&!performance.getEntriesByType('resource').some(r=>r.name.includes('desktop.zst'));
      button('Start Linux')?.click();
      for(let i=0;i<400&&!document.querySelector('[data-phase="running"]');i++)await delay(150);
      const kernel=document.querySelector('.machine-status')?.textContent;
      const sandbox=document.querySelector('iframe')?.getAttribute('sandbox');
      if(!kernel?.includes('Linux 6.'))return {error:document.querySelector('main').innerText.slice(0,340)};
      button('Check save')?.click();
      for(let i=0;i<60&&!document.querySelector('.save-result')?.textContent;i++)await delay(100);
      const clean=document.querySelector('.save-result')?.textContent.includes('unchanged');
      button('Terminal')?.click();
      await delay(6000);
      document.querySelector('[aria-label="On-screen typing"]')?.click();
      await delay(150);
      const input=document.querySelector('.machine-keys input');
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'echo chromium >> Documents/hello.txt');
      input.dispatchEvent(new Event('input',{bubbles:true}));
      await delay(150);
      button('Type')?.click();
      button('Enter')?.click();
      for(let i=0;i<40;i++){
        await delay(500);
        if(document.querySelector('.save-result')?.textContent.includes('saved your change'))break;
        button('Check save')?.click();
      }
      const wrote=document.querySelector('.save-result')?.textContent.includes('saved your change');
      const saveStep = document.querySelector('.lab-guide li')?.dataset.done === 'true';
      button('Show files')?.click();
      await delay(150);
      button('Read note')?.click();
      await delay(150);
      const shortcuts = document.querySelectorAll('.lab-guide li[data-done="true"]').length === 3;
      document.querySelector('[aria-label="Pause Linux"]')?.click();
      await delay(200);
      const paused=!!document.querySelector('.machine-cover')&&button('Terminal')?.disabled;
      document.querySelector('[aria-label="Resume Linux"]')?.click();
      await delay(500);
      return {idle,kernel,sandbox,clean,wrote,saveStep,shortcuts,paused,resumed:!document.querySelector('.machine-cover')};
    })()`);
    if(machineCheck.error||machineCheck.sandbox!=='allow-scripts'||!Object.values(machineCheck).every(Boolean))
      throw new Error('Live Linux check: '+JSON.stringify(machineCheck));
    await client.captureIfRequested('tiny-core-1440.png');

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
    const resumeHref = await client.evalJs(`document.querySelector('.path-book')?.getAttribute('href')`);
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

    // Community reference. Only a click can submit a reviewed command.
    const examplesCheck = await client.evalJs(`(async () => {
      const ref = document.querySelector('#command-reference');
      const delay = () => new Promise(resolve => setTimeout(resolve,150));
      Array.from(ref.querySelectorAll('.reference-chips button')).find(b => b.textContent === 'grep')?.click();
      await delay();
      const output = document.querySelector('[data-testid="terminal-output"]');
      const before = output.innerText;
      ref.querySelector('.command-example button[title]')?.click();
      await delay();
      const editing = document.querySelector('[aria-label="Terminal command input"]').value.includes('/etc/os-release') && output.innerText === before;
      ref.querySelector('.run-example')?.click();
      await delay();
      return {editing, ran: output.innerText.includes('PRETTY_NAME') && output.innerText !== before};
    })()`);
    if (!examplesCheck.editing || !examplesCheck.ran) throw Error('Example check failed ' + JSON.stringify(examplesCheck));

    await client.navigateAndWaitReady(`${BASE_URL}/games/?q=cs2`, 550);
    const reportsCheck = await client.evalJs(`(async () => {
      const delay = () => new Promise(resolve => setTimeout(resolve,200));
      const game = () => document.querySelector('.report-name')?.textContent;
      const variants = game() === 'Counter-Strike 2' && document.querySelectorAll('.report').length > 1;
      document.querySelector('.report-toggle')?.click();
      document.querySelector('.game-save')?.click();
      await delay();
      const opened = !!document.querySelector('.report-details:not([hidden]) a[href^="https://areweanticheatyet.com/game/"]');
      document.querySelector('.my-games')?.click();
      await delay();
      const saved = game() === 'Counter-Strike 2' && document.querySelectorAll('.report').length === 1;
      document.querySelector('.game-save')?.click();
      await delay();
      return {variants, opened, saved, removed: !!document.querySelector('.game-empty')};
    })()`);
    if (!Object.values(reportsCheck).every(Boolean)) throw Error('Game reports failed ' + JSON.stringify(reportsCheck));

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
        hasTestGuide: resultsText.includes('What to test'),
        hasLinuxHwLookup: resultsText.includes('linux-hardware.org [10de:2882]'),
      };
    })()`);
    await client.captureIfRequested('compatibility-1440.png');
    if (
      !compatCheck.hasNvidia ||
      !compatCheck.hasRealtek ||
      !compatCheck.hasKnownIssues ||
      !compatCheck.hasTestGuide ||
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
          atlasCheck,
          userHomeCheck,
          homeCheck,
          machineCheck,
          discoverCheck,
          terminalCheck,
          examplesCheck,
          reportsCheck,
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
