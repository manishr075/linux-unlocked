import type { CommandBreakdown, TerminalResult, VfsNode } from '../types';

export const TERMINAL_COMMANDS_LIST = [
  'help',
  'pwd',
  'ls',
  'cd',
  'mkdir',
  'touch',
  'cat',
  'echo',
  'grep',
  'head',
  'tail',
  'wc',
  'tree',
  'cp',
  'mv',
  'rm',
  'chmod',
  'whoami',
  'uname',
  'history',
  'fastfetch',
  'lspci',
  'lsusb',
  'lscpu',
  'lsblk',
  'free',
  'ps',
  'dmesg',
  'apt',
  'dnf',
  'flatpak',
  'systemctl',
  'clear',
  'reset',
] as const;

export const TERMINAL_COMMAND_DOCS: Record<
  string,
  { usage: string; description: string; safety: string }
> = {
  help: {
    usage: 'help [command]',
    description: 'Lists all supported safe simulated shell commands and how to use them.',
    safety: 'Read-only command.',
  },
  pwd: {
    usage: 'pwd',
    description: 'Shows the full path to the current folder (working directory).',
    safety: 'Read-only command.',
  },
  ls: {
    usage: 'ls [-a] [-l] [-la] [path]',
    description: 'List files in a folder. Use -a for hidden files and -l for owners and permissions.',
    safety: 'Read-only command.',
  },
  cd: {
    usage: 'cd [path]',
    description: 'Change directory. Try ~ for home, .. for the parent folder or / for the root.',
    safety: 'Navigation only; modifies no files.',
  },
  mkdir: {
    usage: 'mkdir [-p] <dir...>',
    description: 'Create a folder or several directories in one command.',
    safety: 'Safe in-memory creation.',
  },
  touch: {
    usage: 'touch <file...>',
    description: 'Create an empty file or update the timestamp of an existing one.',
    safety: 'Safe in-memory creation; does not erase existing file content.',
  },
  cat: {
    usage: 'cat <file...>',
    description: 'Read one or more text files or display input from a pipe.',
    safety: 'Read-only command.',
  },
  echo: {
    usage: 'echo <text> [> file | >> file]',
    description: 'Prints text (expanding $USER, $HOME, $PWD), or writes (>) / appends (>>) into a virtual file.',
    safety: 'Note: > overwrites the target file; >> appends cleanly to the end.',
  },
  grep: {
    usage: 'grep [-i] [-n] [-v] [-E] [-c] <pattern> [file...]',
    description: 'Search a file or piped output for lines that match text or a pattern.',
    safety: 'Read-only search filter.',
  },
  head: {
    usage: 'head [-n N] [file...]',
    description: 'Prints the first N lines (default 10) of a file or piped input.',
    safety: 'Read-only command.',
  },
  tail: {
    usage: 'tail [-n N] [file...]',
    description: 'Prints the last N lines (default 10) of a file or piped input.',
    safety: 'Read-only command.',
  },
  wc: {
    usage: 'wc [-l] [-w] [-c] [file...]',
    description: 'Counts lines, words, and characters in files or piped input.',
    safety: 'Read-only command.',
  },
  chmod: {
    usage: 'chmod <+x|-x|755|644> <path>',
    description: 'Change file permissions to control who can read, write or execute a file.',
    safety: 'Affects only in-memory VFS permissions.',
  },
  whoami: {
    usage: 'whoami',
    description: 'Displays the current simulated Linux username (learner).',
    safety: 'Read-only command.',
  },
  uname: {
    usage: 'uname [-a | -r | -m | -s | -o]',
    description: 'Prints kernel name, version, and machine architecture information.',
    safety: 'Read-only command.',
  },
  fastfetch: {
    usage: 'fastfetch',
    description: 'Displays a clean summary of simulated OS, kernel, shell, CPU, memory, and uptime.',
    safety: 'Read-only system summary.',
  },
  lspci: {
    usage: 'lspci [-nnk]',
    description: 'List PCI devices including the GPU, NVMe storage and Wi-Fi. Use -k to see kernel drivers.',
    safety: 'Read-only simulated hardware probe.',
  },
  lsusb: {
    usage: 'lsusb',
    description: 'Lists the USB controllers and peripherals on the simulated computer.',
    safety: 'Read-only simulated hardware probe.',
  },
  lscpu: {
    usage: 'lscpu',
    description: 'Displays simulated CPU architecture, cores, cache sizes, and virtualization flags.',
    safety: 'Read-only simulated hardware probe.',
  },
  lsblk: {
    usage: 'lsblk [-f]',
    description: 'List disks, partitions and mount points. Use -f to see filesystem types.',
    safety: 'Read-only simulated storage probe.',
  },
  free: {
    usage: 'free [-h]',
    description: 'Shows memory use, available RAM, cache and swap on the simulated computer.',
    safety: 'Read-only memory telemetry.',
  },
  ps: {
    usage: 'ps',
    description: 'Lists simulated running Linux processes (systemd, wayland-compositor, pipewire, bash).',
    safety: 'Read-only process telemetry.',
  },
  clear: {
    usage: 'clear',
    description: 'Clears the visible terminal scrollback output.',
    safety: 'Display-only; does not affect files or command history.',
  },
  history: {
    usage: 'history',
    description: 'Displays previously executed commands from this session.',
    safety: 'Read-only command.',
  },
  tree: {
    usage: 'tree [path]',
    description: 'Displays a hierarchical ASCII directory tree of folders and files.',
    safety: 'Read-only command.',
  },
  cp: {
    usage: 'cp [-r] <source> <destination>',
    description: 'Copy a file to a new path. Use -r to copy a folder and its contents.',
    safety: 'Creates a duplicate; source remains untouched.',
  },
  mv: {
    usage: 'mv <source> <destination>',
    description: 'Move or rename a file or folder in the virtual filesystem.',
    safety: 'Renames or relocates the target node inside the in-memory VFS.',
  },
  rm: {
    usage: 'rm [-r] [-f] <path...>',
    description: 'Delete files or remove a folder and its contents with -r. System roots are protected.',
    safety: 'In real Linux, rm permanently unlinks files with no Trash bin — always verify paths.',
  },
  reset: {
    usage: 'reset',
    description: 'Restores the in-memory virtual filesystem back to its clean initial state.',
    safety: 'Resets only this browser sandbox.',
  },
  dmesg: {
    usage: 'dmesg',
    description: 'Read kernel log messages from early boot and driver initialization.',
    safety: 'Read-only simulated kernel boot log.',
  },
  apt: {
    usage: 'apt <search|list|install|remove> [package]',
    description: 'Search, install or remove packages with the Debian and Ubuntu package manager.',
    safety: 'Safe in-memory simulation; installs zero files on your host.',
  },
  dnf: {
    usage: 'dnf <search|list|install|remove> [package]',
    description: 'Search, install or remove packages with the Fedora package manager.',
    safety: 'Safe in-memory simulation; modifies only browser sandbox state.',
  },
  flatpak: {
    usage: 'flatpak <search|list|install|uninstall> [package]',
    description: 'Search, install or remove apps from the simulated Flathub catalog.',
    safety: 'Safe in-memory simulation highlighting sandboxed app isolation.',
  },
  systemctl: {
    usage: 'systemctl <list-units|status|restart|enable> [unit]',
    description: 'Inspects and toggles simulated systemd services such as pipewire and NetworkManager.',
    safety: 'Safe simulation of Linux PID 1 service management.',
  },
};

export interface TutorialStep {
  id: string;
  number: number;
  title: string;
  instruction: string;
  hintCommand: string;
  verify: (state: { history: string[]; cwd: string; vfs: VfsNode }) => boolean;
}

export const GUIDED_TUTORIAL_STEPS: TutorialStep[] = [
  {
    id: 'tut-1-pwd',
    number: 1,
    title: 'Find where you are',
    instruction: 'Run pwd to print your current working directory in the filesystem.',
    hintCommand: 'pwd',
    verify: ({ history }) => history.some((cmd) => cmd.trim() === 'pwd'),
  },
  {
    id: 'tut-2-ls',
    number: 2,
    title: 'Reveal hidden dotfiles',
    instruction: 'List all files — including hidden dotfiles like .bashrc — using ls -la.',
    hintCommand: 'ls -la',
    verify: ({ history }) =>
      history.some((cmd) => /^ls\s+(-[a-z]*a[a-z]*|-a\s+-l|-l\s+-a)/i.test(cmd.trim())),
  },
  {
    id: 'tut-3-cat',
    number: 3,
    title: 'Read a system or welcome file',
    instruction: 'Use cat welcome.txt (or cat /etc/os-release | grep PRETTY) to inspect files.',
    hintCommand: 'cat welcome.txt',
    verify: ({ history }) => history.some((cmd) => /\bcat\s+\S+/.test(cmd.trim())),
  },
  {
    id: 'tut-4-mkdir',
    number: 4,
    title: 'Create a workspace folder',
    instruction: 'Create a new directory named lab inside your home folder using mkdir lab.',
    hintCommand: 'mkdir lab',
    verify: ({ vfs }) => Boolean(resolveNode(vfs, '/home/learner/lab')?.type === 'dir'),
  },
  {
    id: 'tut-5-echo',
    number: 5,
    title: 'Write text into a file',
    instruction: 'Redirect text into a file using echo "Linux unlocked" > lab/note.txt.',
    hintCommand: 'echo "Linux unlocked" > lab/note.txt',
    verify: ({ vfs }) => {
      const node = resolveNode(vfs, '/home/learner/lab/note.txt');
      return Boolean(node && node.type === 'file' && (node.content ?? '').trim().length > 0);
    },
  },
  {
    id: 'tut-6-tree',
    number: 6,
    title: 'Visualize the directory tree',
    instruction: 'Run tree to see how your new folder and file sit inside the hierarchy.',
    hintCommand: 'tree',
    verify: ({ history }) => history.some((cmd) => /\btree(\s|$)/.test(cmd.trim())),
  },
];

export const INTERMEDIATE_MISSIONS: TutorialStep[] = [
  {
    id: 'mis-1-grep-pipewire',
    number: 1,
    title: 'Filter syslog with grep & pipes',
    instruction: 'Pipe /var/log/syslog into grep -i to find the PipeWire audio service entry.',
    hintCommand: 'cat /var/log/syslog | grep -i pipewire',
    verify: ({ history }) =>
      history.some(
        (cmd) =>
          /\/var\/log\/syslog/.test(cmd) &&
          /\|\s*grep\b/i.test(cmd) &&
          /pipewire/i.test(cmd),
      ),
  },
  {
    id: 'mis-2-hw-probe',
    number: 2,
    title: 'Probe PCIe drivers or block devices',
    instruction: 'Run lspci -nnk (or lsblk) to inspect kernel drivers and NVMe partitions.',
    hintCommand: 'lspci -nnk',
    verify: ({ history }) => history.some((cmd) => /\b(lspci|lsblk)(\s|$)/.test(cmd.trim())),
  },
  {
    id: 'mis-3-chmod',
    number: 3,
    title: 'Make a script executable',
    instruction: 'Grant execute permission on projects/check-usb.sh with chmod +x projects/check-usb.sh.',
    hintCommand: 'chmod +x projects/check-usb.sh',
    verify: ({ history, vfs }) =>
      history.some((cmd) => /\bchmod\b/.test(cmd)) &&
      Boolean(resolveNode(vfs, '/home/learner/projects/check-usb.sh')?.permissions.includes('x')),
  },
  {
    id: 'mis-4-wc',
    number: 4,
    title: 'Count metadata lines via pipe',
    instruction: 'Pipe /etc/os-release into wc -l to count how many lines are in the config.',
    hintCommand: 'cat /etc/os-release | wc -l',
    verify: ({ history }) =>
      history.some((cmd) => /os-release/.test(cmd) && /\|\s*wc(\s|$)/.test(cmd)),
  },
];

export function createInitialVfs(): VfsNode {
  const now = 'Nov 28 10:30';
  return {
    name: '/',
    type: 'dir',
    permissions: 'drwxr-xr-x',
    owner: 'root',
    group: 'root',
    modified: now,
    children: {
      home: {
        name: 'home',
        type: 'dir',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        group: 'root',
        modified: now,
        children: {
          learner: {
            name: 'learner',
            type: 'dir',
            permissions: 'drwxr-xr-x',
            owner: 'learner',
            group: 'learner',
            modified: now,
            children: {
              'welcome.txt': {
                name: 'welcome.txt',
                type: 'file',
                permissions: '-rw-r--r--',
                owner: 'learner',
                group: 'learner',
                modified: now,
                content: [
                  'Welcome to Linux Unlocked (Safe In-Memory Virtual Filesystem).',
                  '',
                  'Everything you run here stays strictly inside your browser memory.',
                  'Try these commands next:',
                  '  ls -la                              # See hidden dotfiles such as .bashrc',
                  '  cat /etc/os-release | grep NAME     # Filter metadata with pipes & grep',
                  '  lspci -nnk                          # Inspect simulated PCIe hardware & drivers',
                  '  fastfetch                           # View simulated desktop/kernel overview',
                  '  tree                                # Visualize your home directory',
                ].join('\n'),
              },
              '.bashrc': {
                name: '.bashrc',
                type: 'file',
                permissions: '-rw-r--r--',
                owner: 'learner',
                group: 'learner',
                modified: now,
                content: [
                  '# ~/.bashrc: executed by bash for interactive non-login shells',
                  'export EDITOR="nano"',
                  'export PS1="learner@linux-unlocked:\\w$ "',
                  'alias ll="ls -la"',
                  'alias gs="git status"',
                ].join('\n'),
              },
              Documents: {
                name: 'Documents',
                type: 'dir',
                permissions: 'drwxr-xr-x',
                owner: 'learner',
                group: 'learner',
                modified: now,
                children: {
                  'linux-notes.md': {
                    name: 'linux-notes.md',
                    type: 'file',
                    permissions: '-rw-r--r--',
                    owner: 'learner',
                    group: 'learner',
                    modified: now,
                    content: [
                      '# Linux Quick Reference',
                      '',
                      '- Root of the filesystem: /',
                      '- Personal files: /home/learner (~)',
                      '- System configuration: /etc',
                      '- Virtual kernel telemetry: /proc and /sys',
                      '- Always verify backups before partitioning any real drive.',
                    ].join('\n'),
                  },
                },
              },
              Downloads: {
                name: 'Downloads',
                type: 'dir',
                permissions: 'drwxr-xr-x',
                owner: 'learner',
                group: 'learner',
                modified: now,
                children: {
                  'vlc-setup.exe': {
                    name: 'vlc-setup.exe',
                    type: 'file',
                    permissions: '-rw-r--r--',
                    owner: 'learner',
                    group: 'learner',
                    modified: now,
                    content: 'Simulated Windows PE (.exe) installer placeholder inside Linux Unlocked VFS.',
                  },
                  'photoshop-cc.exe': {
                    name: 'photoshop-cc.exe',
                    type: 'file',
                    permissions: '-rw-r--r--',
                    owner: 'learner',
                    group: 'learner',
                    modified: now,
                    content: 'Simulated Adobe Creative Cloud installer placeholder (Linux incompatibility example).',
                  },
                },
              },
              projects: {
                name: 'projects',
                type: 'dir',
                permissions: 'drwxr-xr-x',
                owner: 'learner',
                group: 'learner',
                modified: now,
                children: {
                  'hello.sh': {
                    name: 'hello.sh',
                    type: 'file',
                    permissions: '-rwxr-xr-x',
                    owner: 'learner',
                    group: 'learner',
                    modified: now,
                    content: [
                      '#!/usr/bin/env bash',
                      'echo "Hello from Linux Unlocked sandbox!"',
                      'uname -sr',
                    ].join('\n'),
                  },
                  'check-usb.sh': {
                    name: 'check-usb.sh',
                    type: 'file',
                    permissions: '-rw-r--r--',
                    owner: 'learner',
                    group: 'learner',
                    modified: now,
                    content: [
                      '#!/usr/bin/env bash',
                      'echo "Verifying Live USB readiness..."',
                      'lsblk',
                    ].join('\n'),
                  },
                },
              },
            },
          },
        },
      },
      etc: {
        name: 'etc',
        type: 'dir',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        group: 'root',
        modified: now,
        children: {
          'os-release': {
            name: 'os-release',
            type: 'file',
            permissions: '-rw-r--r--',
            owner: 'root',
            group: 'root',
            modified: now,
            content: [
              'PRETTY_NAME="Linux Unlocked Educational Sandbox 2026"',
              'NAME="Linux Unlocked Sandbox"',
              'ID=linux-unlocked',
              'ID_LIKE=posix',
              'VERSION_ID="2026.1"',
              'HOME_URL="https://kernel.org/"',
              'NOTE="Browser-based in-memory virtual filesystem simulation"',
            ].join('\n'),
          },
          fstab: {
            name: 'fstab',
            type: 'file',
            permissions: '-rw-r--r--',
            owner: 'root',
            group: 'root',
            modified: now,
            content: [
              '# /etc/fstab: static file system information (simulated)',
              'UUID=7e77-2438-a101  /          ext4   errors=remount-ro  0  1',
              'UUID=7e77-2438-b202  /home      ext4   defaults,noatime   0  2',
              'UUID=EFA1-9901       /boot/efi  vfat   umask=0077         0  1',
            ].join('\n'),
          },
        },
      },
      proc: {
        name: 'proc',
        type: 'dir',
        permissions: 'dr-xr-xr-x',
        owner: 'root',
        group: 'root',
        modified: now,
        children: {
          version: {
            name: 'version',
            type: 'file',
            permissions: '-r--r--r--',
            owner: 'root',
            group: 'root',
            modified: now,
            content:
              'Linux version 6.12.8-unlocked (sandbox@linux-unlocked) (gcc 14.2.0) #1 SMP PREEMPT_DYNAMIC',
          },
          cpuinfo: {
            name: 'cpuinfo',
            type: 'file',
            permissions: '-r--r--r--',
            owner: 'root',
            group: 'root',
            modified: now,
            content: [
              'processor       : 0',
              'vendor_id       : EducationalSimCPU',
              'model name      : Open Architecture x86_64 8-Core @ 3.80GHz',
              'cpu cores       : 8',
              'cache size      : 16384 KB',
              'flags           : fpu vme pae sse4_2 avx2 aes syscall nx lm',
            ].join('\n'),
          },
          meminfo: {
            name: 'meminfo',
            type: 'file',
            permissions: '-r--r--r--',
            owner: 'root',
            group: 'root',
            modified: now,
            content: [
              'MemTotal:       16384000 kB',
              'MemFree:        10420000 kB',
              'MemAvailable:   14890000 kB',
              'Buffers:          312000 kB',
              'Cached:          4158000 kB',
              'SwapTotal:       8192000 kB',
            ].join('\n'),
          },
          interrupts: {
            name: 'interrupts',
            type: 'file',
            permissions: '-r--r--r--',
            owner: 'root',
            group: 'root',
            modified: now,
            content: [
              '           CPU0       CPU1       CPU2       CPU3',
              '  1:         42          0          0          0  IR-IO-APIC   1-edge      i8042',
              ' 24:          0      18421          0          0  PCI-MSI-0000:01:00.0  nvme0q1',
              ' 25:          0          0       9204          0  PCI-MSI-0000:03:00.0  amdgpu',
              ' 26:       4112          0          0          0  PCI-MSI-0000:04:00.0  iwlwifi',
            ].join('\n'),
          },
        },
      },
      sys: {
        name: 'sys',
        type: 'dir',
        permissions: 'dr-xr-xr-x',
        owner: 'root',
        group: 'root',
        modified: now,
        children: {
          class: {
            name: 'class',
            type: 'dir',
            permissions: 'dr-xr-xr-x',
            owner: 'root',
            group: 'root',
            modified: now,
            children: {
              hwmon: {
                name: 'hwmon',
                type: 'dir',
                permissions: 'dr-xr-xr-x',
                owner: 'root',
                group: 'root',
                modified: now,
                children: {
                  hwmon0: {
                    name: 'hwmon0',
                    type: 'dir',
                    permissions: 'dr-xr-xr-x',
                    owner: 'root',
                    group: 'root',
                    modified: now,
                    children: {
                      name: {
                        name: 'name',
                        type: 'file',
                        permissions: '-r--r--r--',
                        owner: 'root',
                        group: 'root',
                        modified: now,
                        content: 'k10temp',
                      },
                    },
                  },
                },
              },
              thermal: {
                name: 'thermal',
                type: 'dir',
                permissions: 'dr-xr-xr-x',
                owner: 'root',
                group: 'root',
                modified: now,
                children: {
                  thermal_zone0: {
                    name: 'thermal_zone0',
                    type: 'dir',
                    permissions: 'dr-xr-xr-x',
                    owner: 'root',
                    group: 'root',
                    modified: now,
                    children: {
                      temp: {
                        name: 'temp',
                        type: 'file',
                        permissions: '-r--r--r--',
                        owner: 'root',
                        group: 'root',
                        modified: now,
                        content: '44200',
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
      var: {
        name: 'var',
        type: 'dir',
        permissions: 'drwxr-xr-x',
        owner: 'root',
        group: 'root',
        modified: now,
        children: {
          log: {
            name: 'log',
            type: 'dir',
            permissions: 'drwxr-xr-x',
            owner: 'root',
            group: 'root',
            modified: now,
            children: {
              syslog: {
                name: 'syslog',
                type: 'file',
                permissions: '-rw-r-----',
                owner: 'root',
                group: 'adm',
                modified: now,
                content: [
                  'Nov 28 10:00:01 sandbox kernel: [    0.000000] Linux version 6.12.8-unlocked',
                  'Nov 28 10:00:01 sandbox kernel: [    0.412104] nvme0n1: p1 p2 p3',
                  'Nov 28 10:00:02 sandbox systemd[1]: Mounted /home.',
                  'Nov 28 10:00:02 sandbox systemd[1]: Started PipeWire Multimedia Service.',
                  'Nov 28 10:00:03 sandbox wayland-compositor[412]: Display session initialized.',
                  'Nov 28 10:00:03 sandbox sandbox-guard[500]: In-memory browser VFS isolation active.',
                ].join('\n'),
              },
            },
          },
        },
      },
    },
  };
}

export function cloneVfs(node: VfsNode): VfsNode {
  return structuredClone(node);
}

export function normalizePath(cwd: string, target: string): string {
  let raw = target.trim();
  if (!raw || raw === '~') return '/home/learner';
  if (raw.startsWith('~/')) {
    raw = `/home/learner/${raw.slice(2)}`;
  }
  const combined = raw.startsWith('/') ? raw : `${cwd === '/' ? '' : cwd}/${raw}`;
  const parts = combined.split('/').filter(Boolean);
  const stack: string[] = [];
  for (const part of parts) {
    if (part === '.') continue;
    if (part === '..') {
      stack.pop();
    } else {
      stack.push(part);
    }
  }
  return `/${stack.join('/')}`;
}

export function splitParentAndName(absPath: string): { parentPath: string; name: string } {
  const clean = absPath.endsWith('/') && absPath.length > 1 ? absPath.slice(0, -1) : absPath;
  const idx = clean.lastIndexOf('/');
  if (idx <= 0) {
    return { parentPath: '/', name: clean.slice(1) };
  }
  return {
    parentPath: clean.slice(0, idx),
    name: clean.slice(idx + 1),
  };
}

export function resolveNode(root: VfsNode, absPath: string): VfsNode | null {
  const clean = normalizePath('/', absPath);
  if (clean === '/') return root;
  const parts = clean.split('/').filter(Boolean);
  let curr: VfsNode = root;
  for (const part of parts) {
    if (curr.type !== 'dir' || !curr.children || !curr.children[part]) {
      return null;
    }
    curr = curr.children[part];
  }
  return curr;
}

export function writeFileInVfs(
  root: VfsNode,
  absPath: string,
  content: string,
  append = false,
): { ok: boolean; vfs: VfsNode; error?: string } {
  const nextRoot = cloneVfs(root);
  const clean = normalizePath('/', absPath);
  if (clean === '/') {
    return { ok: false, vfs: root, error: 'Cannot write directly to root directory /.' };
  }
  const { parentPath, name } = splitParentAndName(clean);
  const parent = resolveNode(nextRoot, parentPath);
  if (!parent || parent.type !== 'dir' || !parent.children) {
    return { ok: false, vfs: root, error: `No such parent directory: ${parentPath}` };
  }
  const existing = parent.children[name];
  if (existing && existing.type === 'dir') {
    return { ok: false, vfs: root, error: `${clean}: Is a directory` };
  }
  const nextContent =
    append && existing?.content !== undefined
      ? existing.content.length > 0
        ? `${existing.content}\n${content}`
        : content
      : content;

  parent.children[name] = {
    name,
    type: 'file',
    permissions: existing?.permissions ?? '-rw-r--r--',
    owner: 'learner',
    group: 'learner',
    modified: 'Nov 28 10:45',
    content: nextContent,
  };
  return { ok: true, vfs: nextRoot };
}

export function createDirInVfs(
  root: VfsNode,
  absPath: string,
  recursive = false,
): { ok: boolean; vfs: VfsNode; error?: string } {
  const nextRoot = cloneVfs(root);
  const clean = normalizePath('/', absPath);
  if (clean === '/') {
    return { ok: false, vfs: root, error: 'mkdir: cannot create directory /: File exists' };
  }
  const parts = clean.split('/').filter(Boolean);
  let curr = nextRoot;
  for (let i = 0; i < parts.length; i++) {
    const seg = parts[i];
    const isLast = i === parts.length - 1;
    if (!curr.children) curr.children = {};
    const existing = curr.children[seg];
    if (existing) {
      if (existing.type !== 'dir') {
        return { ok: false, vfs: root, error: `mkdir: cannot create directory '${clean}': File exists` };
      }
      if (isLast && !recursive) {
        return { ok: false, vfs: root, error: `mkdir: cannot create directory '${clean}': File exists` };
      }
      curr = existing;
    } else {
      if (!isLast && !recursive) {
        return {
          ok: false,
          vfs: root,
          error: `mkdir: cannot create directory '${clean}': No such file or directory (try mkdir -p)`,
        };
      }
      const newDir: VfsNode = {
        name: seg,
        type: 'dir',
        permissions: 'drwxr-xr-x',
        owner: 'learner',
        group: 'learner',
        modified: 'Nov 28 10:45',
        children: {},
      };
      curr.children[seg] = newDir;
      curr = newDir;
    }
  }
  return { ok: true, vfs: nextRoot };
}

interface ParsedToken {
  value: string;
  quote: '"' | "'" | null;
}

function tokenizeShell(input: string): ParsedToken[] {
  const tokens: ParsedToken[] = [];
  let current = '';
  let quote: '"' | "'" | null = null;
  let tokenQuote: '"' | "'" | null = null;

  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
    } else if (ch === '"' || ch === "'") {
      quote = ch;
      tokenQuote = ch;
    } else if (/\s/.test(ch)) {
      if (current.length > 0 || tokenQuote !== null) {
        tokens.push({ value: current, quote: tokenQuote });
        current = '';
        tokenQuote = null;
      }
    } else if (ch === '>' || ch === '|' || (ch === '&' && input[i + 1] === '&')) {
      if (current.length > 0 || tokenQuote !== null) {
        tokens.push({ value: current, quote: tokenQuote });
        current = '';
        tokenQuote = null;
      }
      if (ch === '>' && input[i + 1] === '>') {
        tokens.push({ value: '>>', quote: null });
        i++;
      } else if (ch === '&' && input[i + 1] === '&') {
        tokens.push({ value: '&&', quote: null });
        i++;
      } else {
        tokens.push({ value: ch, quote: null });
      }
    } else {
      current += ch;
    }
  }
  if (current.length > 0 || tokenQuote !== null) {
    tokens.push({ value: current, quote: tokenQuote });
  }
  return tokens;
}

function splitTokenGroups(tokens: ParsedToken[], separator: string): ParsedToken[][] {
  const groups: ParsedToken[][] = [];
  let curr: ParsedToken[] = [];
  for (const tok of tokens) {
    if (tok.quote === null && tok.value === separator) {
      groups.push(curr);
      curr = [];
    } else {
      curr.push(tok);
    }
  }
  groups.push(curr);
  return groups;
}

function expandEnvVars(token: ParsedToken, cwd: string): string {
  if (token.quote === "'") return token.value;
  return token.value
    .replace(/\$USER\b/g, 'learner')
    .replace(/\$HOME\b/g, '/home/learner')
    .replace(/\$SHELL\b/g, '/bin/bash')
    .replace(/\$PWD\b/g, cwd);
}

function buildTreeLines(node: VfsNode, prefix = ''): string[] {
  if (node.type !== 'dir' || !node.children) return [];
  const entries = Object.values(node.children)
    .filter((c) => !c.name.startsWith('.'))
    .sort((a, b) => a.name.localeCompare(b.name));
  const lines: string[] = [];
  entries.forEach((child, idx) => {
    const isLast = idx === entries.length - 1;
    const connector = isLast ? '└── ' : '├── ';
    const suffix = child.type === 'dir' ? '/' : '';
    lines.push(`${prefix}${connector}${child.name}${suffix}`);
    if (child.type === 'dir') {
      const nextPrefix = prefix + (isLast ? '    ' : '│   ');
      lines.push(...buildTreeLines(child, nextPrefix));
    }
  });
  return lines;
}

function makeBreakdown(
  raw: string,
  command: string,
  flags: string[],
  args: string[],
  overrideSummary?: string,
): CommandBreakdown {
  const doc = TERMINAL_COMMAND_DOCS[command];
  return {
    raw,
    command,
    flags,
    args,
    summary:
      overrideSummary ??
      doc?.description ??
      `Unrecognized command "${command}". Run "help" to list supported commands.`,
    safetyNote: doc?.safety ?? 'Browser-only in-memory simulation.',
  };
}

function parseLineCountFlag(flags: string[], nonFlagArgs: string[]): { count: number; files: string[] } {
  let count = 10;
  const files = [...nonFlagArgs];
  for (const f of flags) {
    const m = /^-(?:n)?(\d+)$/.exec(f);
    if (m) {
      count = Math.max(0, Number(m[1]));
    }
  }
  if (flags.includes('-n') && files.length > 0 && /^\d+$/.test(files[0])) {
    count = Math.max(0, Number(files.shift()));
  }
  return { count, files };
}

function isSelfContainedPath(srcAbs: string, destAbs: string): boolean {
  return destAbs === srcAbs || destAbs.startsWith(`${srcAbs}/`);
}

const SIMULATED_SOFTWARE_REPO: Record<
  string,
  { id: string; label: string; origin: string; size: string; summary: string }
> = {
  firefox: { id: 'firefox', label: 'Firefox Web Browser', origin: 'Flathub / Repo', size: '94 MB', summary: 'Open-source privacy-focused web browser' },
  libreoffice: { id: 'libreoffice', label: 'LibreOffice Suite', origin: 'Native Repo', size: '210 MB', summary: 'Writer, Calc, and Impress productivity suite' },
  vscode: { id: 'vscode', label: 'Visual Studio Code', origin: 'Official Repo', size: '132 MB', summary: 'Code editor & systems debugger' },
  vlc: { id: 'vlc', label: 'VLC Media Player', origin: 'Flathub', size: '52 MB', summary: 'Cross-format media player' },
  blender: { id: 'blender', label: 'Blender 3D Studio', origin: 'Flathub', size: '318 MB', summary: '3D modeling, Sculpting & Cycles rendering' },
  obs: { id: 'obs', label: 'OBS Studio', origin: 'Flathub', size: '112 MB', summary: 'PipeWire screen capture & live streaming' },
};

const SIMULATED_SYSTEMD_UNITS = [
  { unit: 'systemd-journald.service', active: 'active (running)', sub: 'Flush & structured logging daemon' },
  { unit: 'NetworkManager.service', active: 'active (running)', sub: 'Wi-Fi (iwlwifi) & wired link orchestration' },
  { unit: 'pipewire.service', active: 'active (running)', sub: 'Low-latency multimedia audio & screen-cast graph' },
  { unit: 'wayland-compositor.service', active: 'active (running)', sub: 'Desktop display compositor' },
  { unit: 'bluetooth.service', active: 'active (running)', sub: 'BlueZ wireless peripheral stack' },
  { unit: 'firewalld.service', active: 'active (running)', sub: 'Dynamic nftables packet filter' },
];

const PROTECTED_PATHS = new Set([
  '/',
  '/home',
  '/home/learner',
  '/etc',
  '/proc',
  '/sys',
  '/var',
  '/var/log',
]);

function executeSingleSegment(
  tokens: ParsedToken[],
  rawSegment: string,
  state: {
    vfs: VfsNode;
    cwd: string;
    history: string[];
    stdin?: string[];
    installedPackages?: string[];
  },
): { result: TerminalResult; nextVfs: VfsNode; nextCwd: string } {
  if (tokens.length === 0) {
    return {
      result: {
        output: [],
        breakdown: makeBreakdown(rawSegment, '', [], [], 'Enter a command such as pwd, ls -la, or help.'),
      },
      nextVfs: state.vfs,
      nextCwd: state.cwd,
    };
  }

  const cmd = tokens[0].value;
  const restTokens = tokens.slice(1);
  const rest = restTokens.map((t) => t.value);
  const flags = restTokens
    .filter((t) => t.quote === null && t.value.startsWith('-') && t.value.length > 1)
    .map((t) => t.value);
  const nonFlagArgs = restTokens
    .filter((t) => t.quote !== null || !t.value.startsWith('-') || t.value === '-')
    .map((t) => t.value);

  const nextVfs = state.vfs;
  let nextCwd = state.cwd;

  switch (cmd) {
    case 'help': {
      const target = nonFlagArgs[0];
      if (target && TERMINAL_COMMAND_DOCS[target]) {
        const d = TERMINAL_COMMAND_DOCS[target];
        return {
          result: {
            output: [`${target} — ${d.usage}`, `  ${d.description}`, `  Safety: ${d.safety}`],
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      const lines = [
        `Linux Unlocked Safe Sandbox — ${TERMINAL_COMMANDS_LIST.length} Supported Commands:`,
        ...TERMINAL_COMMANDS_LIST.map(
          (name) => `  ${name.padEnd(11)} ${TERMINAL_COMMAND_DOCS[name].description}`,
        ),
        '',
        'Supports pipes (|), chaining (&&), and redirection (> / >>).',
        'Tip: Press Tab to autocomplete, ArrowUp/ArrowDown for history, or try "fastfetch".',
      ];
      return {
        result: { output: lines, breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
        nextVfs,
        nextCwd,
      };
    }

    case 'pwd':
      return {
        result: { output: [state.cwd], breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
        nextVfs,
        nextCwd,
      };

    case 'whoami':
      return {
        result: { output: ['learner'], breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
        nextVfs,
        nextCwd,
      };

    case 'clear':
      return {
        result: {
          output: [],
          clear: true,
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs,
        nextCwd,
      };

    case 'reset':
      return {
        result: {
          output: ['Virtual filesystem restored to initial clean snapshot (/home/learner).'],
          reset: true,
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs: createInitialVfs(),
        nextCwd: '/home/learner',
      };

    case 'history': {
      const items = [...state.history, rawSegment];
      const output = items.map((entry, idx) => `  ${String(idx + 1).padStart(3)}  ${entry}`);
      return {
        result: { output, breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
        nextVfs,
        nextCwd,
      };
    }

    case 'uname': {
      const joinedFlags = flags.join('');
      let line = 'Linux';
      if (joinedFlags.includes('a')) {
        line = 'Linux linux-unlocked-sandbox 6.12.8-unlocked #1 SMP PREEMPT_DYNAMIC x86_64 GNU/Linux';
      } else if (joinedFlags.includes('r')) {
        line = (joinedFlags.includes('s') ? 'Linux ' : '') + '6.12.8-unlocked';
      } else if (joinedFlags.includes('m')) {
        line = 'x86_64';
      } else if (joinedFlags.includes('o')) {
        line = 'GNU/Linux';
      }
      return {
        result: { output: [line], breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
        nextVfs,
        nextCwd,
      };
    }

    case 'fastfetch': {
      const lines = [
        '        .--.        learner@linux-unlocked',
        '       |o_o |       ----------------------',
        '       |:_/ |       OS: Linux Unlocked Sandbox 2026 x86_64',
        '      //   \\ \\      Kernel: 6.12.8-unlocked (PREEMPT_DYNAMIC)',
        '     (|     | )     Shell: sandbox-bash (in-memory VFS)',
        "    /'\\_   _/`\\     DE / Compositor: Wayland Sim + PipeWire",
        '    \\___)=(___/     CPU: Open Architecture 8-Core @ 3.80GHz',
        '                    Memory: 1.44 GiB / 16.00 GiB (Simulated)',
      ];
      return {
        result: { output: lines, breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
        nextVfs,
        nextCwd,
      };
    }

    case 'lspci': {
      const detailed = flags.some((f) => f.includes('k') || f.includes('n'));
      const lines = detailed
        ? [
            '00:00.0 Host bridge [0600]: Open Architecture Root Complex [1022:14d8]',
            '01:00.0 Non-Volatile memory controller [0108]: NVMe PCIe Gen4 SSD [144d:a80a]',
            '        Kernel driver in use: nvme',
            '03:00.0 VGA compatible controller [0300]: Radeon Graphics PCIe x16 [1002:744c]',
            '        Kernel driver in use: amdgpu',
            '04:00.0 Network controller [0280]: Intel Wi-Fi 6E AX210 [8086:2725]',
            '        Kernel driver in use: iwlwifi',
            '05:00.3 Audio device [0403]: High Definition Audio Controller [1022:15e3]',
            '        Kernel driver in use: snd_hda_intel',
          ]
        : [
            '00:00.0 Host bridge: Open Architecture Root Complex',
            '01:00.0 Non-Volatile memory controller: NVMe PCIe Gen4 SSD',
            '03:00.0 VGA compatible controller: Radeon Graphics PCIe x16',
            '04:00.0 Network controller: Intel Wi-Fi 6E AX210',
            '05:00.3 Audio device: High Definition Audio Controller',
          ];
      return {
        result: { output: lines, breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
        nextVfs,
        nextCwd,
      };
    }

    case 'lsusb':
      return {
        result: {
          output: [
            'Bus 001 Device 001: ID 1d6b:0002 Linux Foundation 2.0 root hub',
            'Bus 001 Device 002: ID 1209:0001 LU-01 Keyboard (simulated)',
            'Bus 002 Device 001: ID 1d6b:0003 Linux Foundation 3.0 root hub',
          ],
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs,
        nextCwd,
      };

    case 'lscpu':
      return {
        result: {
          output: [
            'Architecture:             x86_64',
            'CPU op-mode(s):           32-bit, 64-bit',
            'CPU(s):                   8',
            'Model name:               Open Architecture x86_64 8-Core @ 3.80GHz',
            'L3 cache:                 16 MiB',
            'Virtualization:           AMD-V / VT-x',
          ],
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs,
        nextCwd,
      };

    case 'lsblk':
      return {
        result: {
          output: [
            'NAME        FSTYPE FSVER LABEL     SIZE MOUNTPOINTS',
            'nvme0n1                           512G',
            '├─nvme0n1p1 vfat   FAT32 EFI       512M /boot/efi',
            '├─nvme0n1p2 ext4   1.0   rootfs    120G /',
            '└─nvme0n1p3 ext4   1.0   home    391.5G /home',
          ],
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs,
        nextCwd,
      };

    case 'free': {
      const human = flags.some((f) => f.includes('h'));
      const lines = human
        ? [
            '               total        used        free      shared  buff/cache   available',
            'Mem:            15Gi       1.4Gi       9.9Gi       128Mi       4.2Gi        14Gi',
            'Swap:          8.0Gi          0B       8.0Gi',
          ]
        : [
            '               total        used        free      shared  buff/cache   available',
            'Mem:        16384000     1494000    10420000      131072     4470000    14890000',
            'Swap:        8192000           0     8192000',
          ];
      return {
        result: { output: lines, breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
        nextVfs,
        nextCwd,
      };
    }

    case 'ps':
      return {
        result: {
          output: [
            '  PID USER     %CPU %MEM COMMAND',
            '    1 root      0.2  0.1 systemd --system',
            '  412 learner   2.1  0.8 wayland-compositor',
            '  488 learner   0.4  0.2 pipewire',
            '  615 root      0.1  0.1 NetworkManager',
            '  890 learner   0.1  0.1 bash',
          ],
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs,
        nextCwd,
      };

    case 'ls': {
      const flagChars = flags.join('');
      const showAll = flagChars.includes('a');
      const longFormat = flagChars.includes('l');
      const targetArg = nonFlagArgs[0] ?? '.';
      const targetPath = normalizePath(state.cwd, targetArg);
      const node = resolveNode(state.vfs, targetPath);
      if (!node) {
        return {
          result: {
            output: [`ls: cannot access '${targetArg}': No such file or directory`],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      if (node.type === 'file') {
        const size = (node.content ?? '').length;
        const line = longFormat
          ? `${node.permissions} 1 ${node.owner} ${node.group} ${String(size).padStart(5)} ${node.modified} ${node.name}`
          : node.name;
        return {
          result: { output: [line], breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
          nextVfs,
          nextCwd,
        };
      }
      const children = Object.values(node.children ?? {})
        .filter((c) => showAll || !c.name.startsWith('.'))
        .sort((a, b) => a.name.localeCompare(b.name));

      if (longFormat) {
        const lines: string[] = [`total ${children.length * 4}`];
        if (showAll) {
          lines.push(`drwxr-xr-x 2 ${node.owner} ${node.group}  4096 ${node.modified} .`);
          lines.push(`drwxr-xr-x 2 root root  4096 ${node.modified} ..`);
        }
        for (const c of children) {
          const size = c.type === 'dir' ? 4096 : (c.content ?? '').length;
          const label = c.type === 'dir' ? `${c.name}/` : c.name;
          lines.push(
            `${c.permissions} 1 ${c.owner.padEnd(7)} ${c.group.padEnd(7)} ${String(size).padStart(5)} ${c.modified} ${label}`,
          );
        }
        return {
          result: { output: lines, breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
          nextVfs,
          nextCwd,
        };
      }

      const names = children.map((c) => (c.type === 'dir' ? `${c.name}/` : c.name));
      return {
        result: {
          output: names.length > 0 ? [names.join('   ')] : ['(empty directory)'],
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs,
        nextCwd,
      };
    }

    case 'cd': {
      const targetArg = nonFlagArgs[0] ?? '~';
      const targetPath = normalizePath(state.cwd, targetArg);
      const node = resolveNode(state.vfs, targetPath);
      if (!node) {
        return {
          result: {
            output: [`cd: ${targetArg}: No such file or directory`],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      if (node.type !== 'dir') {
        return {
          result: {
            output: [`cd: ${targetArg}: Not a directory`],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      nextCwd = targetPath;
      return {
        result: {
          output: [],
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs, `Changed working directory to ${targetPath}.`),
        },
        nextVfs,
        nextCwd,
      };
    }

    case 'mkdir': {
      if (nonFlagArgs.length === 0) {
        return {
          result: {
            output: ['mkdir: missing operand. Usage: mkdir [-p] <directory>'],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      const recursive = flags.some((f) => f.includes('p'));
      let workingVfs = state.vfs;
      const errors: string[] = [];
      for (const dirArg of nonFlagArgs) {
        const abs = normalizePath(state.cwd, dirArg);
        const res = createDirInVfs(workingVfs, abs, recursive);
        if (res.ok) {
          workingVfs = res.vfs;
        } else if (res.error) {
          errors.push(res.error);
        }
      }
      return {
        result: {
          output: errors,
          error: errors.length > 0,
          breakdown: makeBreakdown(
            rawSegment,
            cmd,
            flags,
            nonFlagArgs,
            errors.length === 0
              ? `Created directory ${nonFlagArgs.join(', ')} in the virtual filesystem.`
              : errors[0],
          ),
        },
        nextVfs: workingVfs,
        nextCwd,
      };
    }

    case 'touch': {
      if (nonFlagArgs.length === 0) {
        return {
          result: {
            output: ['touch: missing file operand. Usage: touch <filename>'],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      let workingVfs = state.vfs;
      const errors: string[] = [];
      for (const arg of nonFlagArgs) {
        const abs = normalizePath(state.cwd, arg);
        const existing = resolveNode(workingVfs, abs);
        if (existing && existing.type === 'file') {
          continue;
        }
        const res = writeFileInVfs(workingVfs, abs, '', false);
        if (res.ok) {
          workingVfs = res.vfs;
        } else if (res.error) {
          errors.push(res.error);
        }
      }
      return {
        result: {
          output: errors,
          error: errors.length > 0,
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs: workingVfs,
        nextCwd,
      };
    }

    case 'cat': {
      if (nonFlagArgs.length === 0) {
        if (state.stdin) {
          return {
            result: { output: state.stdin, breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
            nextVfs,
            nextCwd,
          };
        }
        return {
          result: {
            output: ['cat: missing file operand. Try: cat welcome.txt'],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      const out: string[] = [];
      let hadError = false;
      for (const arg of nonFlagArgs) {
        const abs = normalizePath(state.cwd, arg);
        const node = resolveNode(state.vfs, abs);
        if (!node) {
          out.push(`cat: ${arg}: No such file or directory`);
          hadError = true;
        } else if (node.type === 'dir') {
          out.push(`cat: ${arg}: Is a directory`);
          hadError = true;
        } else {
          out.push(...(node.content ?? '').split('\n'));
        }
      }
      return {
        result: {
          output: out,
          error: hadError,
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs,
        nextCwd,
      };
    }

    case 'echo': {
      const redirectIdx = restTokens.findIndex((t) => t.quote === null && (t.value === '>' || t.value === '>>'));
      if (redirectIdx !== -1) {
        const op = restTokens[redirectIdx].value;
        const text = restTokens
          .slice(0, redirectIdx)
          .map((t) => expandEnvVars(t, state.cwd))
          .join(' ');
        const targetToken = restTokens[redirectIdx + 1];
        if (!targetToken) {
          return {
            result: {
              output: ['bash: syntax error near unexpected token `newline` (missing filename after redirection)'],
              error: true,
              breakdown: makeBreakdown(rawSegment, cmd, [], rest),
            },
            nextVfs,
            nextCwd,
          };
        }
        const targetArg = expandEnvVars(targetToken, state.cwd);
        const abs = normalizePath(state.cwd, targetArg);
        const res = writeFileInVfs(state.vfs, abs, text, op === '>>');
        if (!res.ok) {
          return {
            result: {
              output: [`echo: ${res.error}`],
              error: true,
              breakdown: makeBreakdown(rawSegment, cmd, [], rest),
            },
            nextVfs,
            nextCwd,
          };
        }
        return {
          result: {
            output: [],
            breakdown: makeBreakdown(
              rawSegment,
              cmd,
              [op],
              [targetArg],
              op === '>>'
                ? `Appended text to ${abs} inside the virtual filesystem.`
                : `Wrote text to ${abs} (creating or overwriting the file).`,
            ),
          },
          nextVfs: res.vfs,
          nextCwd,
        };
      }
      const printed = restTokens.map((t) => expandEnvVars(t, state.cwd)).join(' ');
      return {
        result: {
          output: [printed],
          breakdown: makeBreakdown(rawSegment, cmd, [], rest),
        },
        nextVfs,
        nextCwd,
      };
    }

    case 'grep': {
      const flagChars = flags.join('');
      const ignoreCase = flagChars.includes('i');
      const showLineNum = flagChars.includes('n');
      const invert = flagChars.includes('v');
      const countOnly = flagChars.includes('c');
      const pattern = nonFlagArgs[0];
      if (!pattern) {
        return {
          result: {
            output: ['grep: missing search pattern. Usage: grep [-i] [-n] [-v] <pattern> [file...]'],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      let matcher: RegExp;
      try {
        matcher = new RegExp(pattern, ignoreCase ? 'i' : '');
      } catch {
        const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        matcher = new RegExp(escaped, ignoreCase ? 'i' : '');
      }

      const fileArgs = nonFlagArgs.slice(1);
      if (fileArgs.length === 0) {
        if (!state.stdin) {
          return {
            result: {
              output: ['grep: specify a file or pipe output (e.g., cat welcome.txt | grep Linux)'],
              error: true,
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        const matched = state.stdin
          .map((line, idx) => ({ line, num: idx + 1 }))
          .filter(({ line }) => (invert ? !matcher.test(line) : matcher.test(line)));
        return {
          result: {
            output: countOnly
              ? [String(matched.length)]
              : matched.map(({ line, num }) => (showLineNum ? `${num}:${line}` : line)),
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }

      const out: string[] = [];
      let hadError = false;
      const prefixName = fileArgs.length > 1;
      for (const arg of fileArgs) {
        const abs = normalizePath(state.cwd, arg);
        const node = resolveNode(state.vfs, abs);
        if (!node) {
          out.push(`grep: ${arg}: No such file or directory`);
          hadError = true;
          continue;
        }
        if (node.type === 'dir') {
          out.push(`grep: ${arg}: Is a directory`);
          hadError = true;
          continue;
        }
        const lines = (node.content ?? '').split('\n');
        const matched = lines
          .map((line, idx) => ({ line, num: idx + 1 }))
          .filter(({ line }) => (invert ? !matcher.test(line) : matcher.test(line)));
        if (countOnly) {
          out.push(prefixName ? `${arg}:${matched.length}` : String(matched.length));
        } else {
          for (const m of matched) {
            const head = prefixName ? `${arg}:` : '';
            out.push(`${head}${showLineNum ? `${m.num}:` : ''}${m.line}`);
          }
        }
      }
      return {
        result: { output: out, error: hadError, breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
        nextVfs,
        nextCwd,
      };
    }

    case 'head':
    case 'tail': {
      const { count, files } = parseLineCountFlag(flags, nonFlagArgs);
      let sourceLines: string[];
      if (files.length === 0) {
        if (!state.stdin) {
          return {
            result: {
              output: [`${cmd}: specify a file or pipe output (e.g., cat /proc/cpuinfo | ${cmd} -n 3)`],
              error: true,
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        sourceLines = state.stdin;
      } else {
        const abs = normalizePath(state.cwd, files[0]);
        const node = resolveNode(state.vfs, abs);
        if (!node || node.type === 'dir') {
          return {
            result: {
              output: [`${cmd}: cannot open '${files[0]}': ${node ? 'Is a directory' : 'No such file or directory'}`],
              error: true,
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        sourceLines = (node.content ?? '').split('\n');
      }
      const sliced = cmd === 'head' ? sourceLines.slice(0, count) : count === 0 ? [] : sourceLines.slice(-count);
      return {
        result: { output: sliced, breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
        nextVfs,
        nextCwd,
      };
    }

    case 'wc': {
      const flagChars = flags.join('');
      let text: string;
      let label = '';
      if (nonFlagArgs.length === 0) {
        if (!state.stdin) {
          return {
            result: {
              output: ['wc: specify a file or pipe output (e.g., cat welcome.txt | wc -l)'],
              error: true,
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        text = state.stdin.join('\n');
      } else {
        const abs = normalizePath(state.cwd, nonFlagArgs[0]);
        const node = resolveNode(state.vfs, abs);
        if (!node || node.type === 'dir') {
          return {
            result: {
              output: [`wc: ${nonFlagArgs[0]}: ${node ? 'Is a directory' : 'No such file or directory'}`],
              error: true,
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        text = node.content ?? '';
        label = ` ${nonFlagArgs[0]}`;
      }
      const lineCount = text.length === 0 ? 0 : text.split('\n').length;
      const wordCount = text.trim() ? text.trim().split(/\s+/).length : 0;
      const byteCount = text.length;
      const outStr = flagChars.includes('l')
        ? `${lineCount}${label}`
        : flagChars.includes('w')
          ? `${wordCount}${label}`
          : flagChars.includes('c')
            ? `${byteCount}${label}`
            : `  ${lineCount}  ${wordCount}  ${byteCount}${label}`;
      return {
        result: { output: [outStr], breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
        nextVfs,
        nextCwd,
      };
    }

    case 'chmod': {
      if (rest.length < 2) {
        return {
          result: {
            output: ['chmod: missing mode or target. Usage: chmod +x <file> or chmod 644 <file>'],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      const mode = rest[0];
      const targetArg = rest[1];
      const abs = normalizePath(state.cwd, targetArg);
      const working = cloneVfs(state.vfs);
      const node = resolveNode(working, abs);
      if (!node) {
        return {
          result: {
            output: [`chmod: cannot access '${targetArg}': No such file or directory`],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      const prefix = node.type === 'dir' ? 'd' : '-';
      if (mode === '+x') {
        node.permissions = `${prefix}rwxr-xr-x`;
      } else if (mode === '-x') {
        node.permissions = `${prefix}rw-r--r--`;
      } else if (/^[0-7]{3}$/.test(mode)) {
        const triad = (digit: string) => {
          const n = Number(digit);
          return `${n & 4 ? 'r' : '-'}${n & 2 ? 'w' : '-'}${n & 1 ? 'x' : '-'}`;
        };
        node.permissions = `${prefix}${triad(mode[0])}${triad(mode[1])}${triad(mode[2])}`;
      } else {
        return {
          result: {
            output: [`chmod: invalid mode '${mode}' (try +x, -x, 755, or 644)`],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      return {
        result: {
          output: [],
          breakdown: makeBreakdown(
            rawSegment,
            cmd,
            flags,
            nonFlagArgs,
            `Updated permissions of ${abs} to ${node.permissions}.`,
          ),
        },
        nextVfs: working,
        nextCwd,
      };
    }

    case 'tree': {
      const targetArg = nonFlagArgs[0] ?? '.';
      const abs = normalizePath(state.cwd, targetArg);
      const node = resolveNode(state.vfs, abs);
      if (!node) {
        return {
          result: {
            output: [`tree: '${targetArg}': No such file or directory`],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      if (node.type !== 'dir') {
        return {
          result: {
            output: [node.name],
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      const lines = [targetArg === '.' ? state.cwd : abs, ...buildTreeLines(node)];
      return {
        result: { output: lines, breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
        nextVfs,
        nextCwd,
      };
    }

    case 'cp': {
      if (nonFlagArgs.length < 2) {
        return {
          result: {
            output: ['cp: missing source or destination. Usage: cp [-r] <src> <dest>'],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      const recursive = flags.some((f) => f.includes('r') || f.includes('R'));
      const srcAbs = normalizePath(state.cwd, nonFlagArgs[0]);
      const destAbs = normalizePath(state.cwd, nonFlagArgs[1]);
      const srcNode = resolveNode(state.vfs, srcAbs);
      if (!srcNode) {
        return {
          result: {
            output: [`cp: cannot stat '${nonFlagArgs[0]}': No such file or directory`],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      if (srcNode.type === 'dir' && !recursive) {
        return {
          result: {
            output: [`cp: -r not specified; omitting directory '${nonFlagArgs[0]}'`],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      if (srcNode.type === 'dir' && isSelfContainedPath(srcAbs, destAbs)) {
        return {
          result: {
            output: [`cp: cannot copy a directory, '${nonFlagArgs[0]}', into itself, '${nonFlagArgs[1]}'`],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      const working = cloneVfs(state.vfs);
      const destExisting = resolveNode(working, destAbs);
      if (destExisting && destExisting.type === 'dir' && destExisting.children) {
        const cloned = cloneVfs(srcNode);
        destExisting.children[cloned.name] = cloned;
      } else {
        const { parentPath, name } = splitParentAndName(destAbs);
        const parent = resolveNode(working, parentPath);
        if (!parent || parent.type !== 'dir' || !parent.children) {
          return {
            result: {
              output: [`cp: cannot create '${nonFlagArgs[1]}': No such directory`],
              error: true,
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        const cloned = cloneVfs(srcNode);
        cloned.name = name;
        parent.children[name] = cloned;
      }
      return {
        result: {
          output: [],
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs, `Copied ${srcAbs} to ${destAbs}.`),
        },
        nextVfs: working,
        nextCwd,
      };
    }

    case 'mv': {
      if (nonFlagArgs.length < 2) {
        return {
          result: {
            output: ['mv: missing source or destination. Usage: mv <src> <dest>'],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      const srcAbs = normalizePath(state.cwd, nonFlagArgs[0]);
      const destAbs = normalizePath(state.cwd, nonFlagArgs[1]);
      if (PROTECTED_PATHS.has(srcAbs)) {
        return {
          result: {
            output: [`mv: guardrail blocked moving protected system directory '${srcAbs}'.`],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      if (isSelfContainedPath(srcAbs, destAbs)) {
        return {
          result: {
            output: [`mv: cannot move '${nonFlagArgs[0]}' to a subdirectory of itself, '${nonFlagArgs[1]}'`],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      const working = cloneVfs(state.vfs);
      const srcNode = resolveNode(working, srcAbs);
      if (!srcNode) {
        return {
          result: {
            output: [`mv: cannot stat '${nonFlagArgs[0]}': No such file or directory`],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      const { parentPath: srcParentPath, name: srcName } = splitParentAndName(srcAbs);
      const srcParent = resolveNode(working, srcParentPath);
      const destExisting = resolveNode(working, destAbs);
      let finalDestAbs = destAbs;
      if (destExisting && destExisting.type === 'dir' && destExisting.children) {
        destExisting.children[srcNode.name] = srcNode;
        finalDestAbs = normalizePath(destAbs, srcNode.name);
      } else {
        const { parentPath: destParentPath, name: destName } = splitParentAndName(destAbs);
        const destParent = resolveNode(working, destParentPath);
        if (!destParent || destParent.type !== 'dir' || !destParent.children) {
          return {
            result: {
              output: [`mv: cannot move to '${nonFlagArgs[1]}': No such directory`],
              error: true,
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        srcNode.name = destName;
        destParent.children[destName] = srcNode;
      }
      if (srcParent?.children) {
        delete srcParent.children[srcName];
      }
      if (nextCwd === srcAbs) {
        nextCwd = finalDestAbs;
      } else if (nextCwd.startsWith(`${srcAbs}/`)) {
        nextCwd = `${finalDestAbs}${nextCwd.slice(srcAbs.length)}`;
      }
      return {
        result: {
          output: [],
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs, `Moved ${srcAbs} -> ${finalDestAbs}.`),
        },
        nextVfs: working,
        nextCwd,
      };
    }

    case 'rm': {
      if (nonFlagArgs.length === 0) {
        return {
          result: {
            output: ['rm: missing operand. Usage: rm [-r] <path>'],
            error: true,
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }
      const recursive = flags.some((f) => f.includes('r') || f.includes('R'));
      const force = flags.some((f) => f.includes('f'));
      const working = cloneVfs(state.vfs);
      const errors: string[] = [];

      for (const arg of nonFlagArgs) {
        const abs = normalizePath(state.cwd, arg);
        if (PROTECTED_PATHS.has(abs) || abs === '/') {
          errors.push(
            `rm: safety guardrail blocked removing protected directory '${abs}'. (Real Linux warns with --preserve-root!)`,
          );
          continue;
        }
        const target = resolveNode(working, abs);
        if (!target) {
          if (!force) errors.push(`rm: cannot remove '${arg}': No such file or directory`);
          continue;
        }
        if (target.type === 'dir' && !recursive) {
          errors.push(`rm: cannot remove '${arg}': Is a directory (use rm -r)`);
          continue;
        }
        const { parentPath, name } = splitParentAndName(abs);
        const parent = resolveNode(working, parentPath);
        if (parent?.children) {
          delete parent.children[name];
        }
        if (nextCwd === abs || nextCwd.startsWith(`${abs}/`)) {
          nextCwd = '/home/learner';
        }
      }
      return {
        result: {
          output: errors,
          error: errors.length > 0,
          breakdown: makeBreakdown(
            rawSegment,
            cmd,
            flags,
            nonFlagArgs,
            errors.length === 0
              ? `Removed ${nonFlagArgs.join(', ')} from the virtual filesystem.`
              : errors[0],
          ),
        },
        nextVfs: working,
        nextCwd,
      };
    }

    case 'dmesg': {
      return {
        result: {
          output: [
            '[    0.000000] Linux version 6.12.8-unlocked (gcc 14.2.0) #1 SMP PREEMPT_DYNAMIC',
            '[    0.194210] DMI: ATX Motherboard Educational Hardware Sim/OpenBoard v2.4',
            '[    0.412104] nvme nvme0: pci function 0000:01:00.0 (Samsung NVMe PM9A1)',
            '[    0.628910] [drm] amdgpu 0000:03:00.0: RADV Vulkan / KMS display ready',
            '[    0.845220] iwlwifi 0000:04:00.0: loaded firmware iwlwifi-ty-a0-gf-a0-89.ucode',
            '[    1.024110] systemd[1]: Mounted /home & started PipeWire Multimedia Service.',
          ],
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs,
        nextCwd,
      };
    }

    case 'apt':
    case 'dnf':
    case 'flatpak': {
      const action = (nonFlagArgs[0] || '').toLowerCase();
      const rawPkg = (nonFlagArgs[1] || '').toLowerCase().replace(/^org\.|^com\./, '');
      const installed = state.installedPackages ?? ['firefox', 'libreoffice', 'vscode', 'vlc'];
      const entries = Object.values(SIMULATED_SOFTWARE_REPO);

      if (!action || action === 'list') {
        const lines = [
          `Listing installed packages (${cmd} simulated view):`,
          ...entries
            .filter((e) => installed.includes(e.id))
            .map((e) => `  ${e.id.padEnd(14)} ${e.origin.padEnd(16)} ${e.size.padEnd(9)} [installed]`),
        ];
        return {
          result: { output: lines, breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs) },
          nextVfs,
          nextCwd,
        };
      }

      if (action === 'search') {
        const needle = (nonFlagArgs[1] || '').toLowerCase();
        const matches = entries.filter(
          (e) =>
            !needle ||
            e.id.includes(needle) ||
            e.label.toLowerCase().includes(needle) ||
            e.summary.toLowerCase().includes(needle),
        );
        return {
          result: {
            output:
              matches.length > 0
                ? matches.map(
                    (e) =>
                      `${e.id.padEnd(14)} ${e.origin.padEnd(16)} ${installed.includes(e.id) ? '[installed] ' : ''}${e.summary}`,
                  )
                : [`No repository matches found for '${needle}' in simulated catalog.`],
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }

      if (action === 'install' || action === 'remove' || action === 'uninstall') {
        const pkg = SIMULATED_SOFTWARE_REPO[rawPkg];
        if (!pkg) {
          return {
            result: {
              output: [
                `${cmd}: package '${rawPkg || '(missing)'}' not in simulated desktop catalog.`,
                `Available packages: ${Object.keys(SIMULATED_SOFTWARE_REPO).join(', ')}`,
              ],
              error: true,
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        const normalizedAction: 'install' | 'remove' = action === 'install' ? 'install' : 'remove';
        const already = installed.includes(pkg.id);
        if (normalizedAction === 'install' && already) {
          return {
            result: {
              output: [`${pkg.id} (${pkg.label}) is already installed at latest sandbox version.`],
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        if (normalizedAction === 'remove' && !already) {
          return {
            result: {
              output: [`Package '${pkg.id}' is not currently installed.`],
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        return {
          result: {
            output:
              normalizedAction === 'install'
                ? [
                    `Fetching ${pkg.label} (${pkg.size}) from signed ${pkg.origin} metadata...`,
                    `Verifying SHA-256 signature [OK]`,
                    `Installed ${pkg.id}. Desktop Software Center & System Monitor updated.`,
                  ]
                : [`Removed ${pkg.id} cleanly from simulated system packages.`],
            packageChange: { action: normalizedAction, pkgId: pkg.id },
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }

      return {
        result: {
          output: [`Usage: ${cmd} <search|list|install|remove> [package] (try: ${cmd} search obs)`],
          error: true,
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs,
        nextCwd,
      };
    }

    case 'systemctl': {
      const subCmd = (nonFlagArgs[0] || 'list-units').toLowerCase();
      const targetUnitRaw = (nonFlagArgs[1] || '').toLowerCase();

      if (subCmd === 'list-units') {
        return {
          result: {
            output: [
              'UNIT                         LOAD   ACTIVE SUB       DESCRIPTION',
              ...SIMULATED_SYSTEMD_UNITS.map(
                (u) => `${u.unit.padEnd(29)} loaded active running   ${u.sub}`,
              ),
            ],
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }

      if (subCmd === 'status') {
        if (!targetUnitRaw) {
          return {
            result: {
              output: [
                '● linux-unlocked-sandbox (PID 1 systemd · Wayland session)',
                '    State: running',
                '    Units: 6 simulated services loaded & active (try: systemctl status pipewire)',
              ],
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        const match = SIMULATED_SYSTEMD_UNITS.find((u) =>
          u.unit.toLowerCase().includes(targetUnitRaw),
        );
        if (!match) {
          return {
            result: {
              output: [
                `Unit ${targetUnitRaw}.service could not be found in simulated systemd.`,
                `Available units: ${SIMULATED_SYSTEMD_UNITS.map((u) => u.unit).join(', ')}`,
              ],
              error: true,
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        return {
          result: {
            output: [
              `● ${match.unit} — ${match.sub}`,
              `     Loaded: loaded (/usr/lib/systemd/system/${match.unit}; enabled)`,
              `     Active: ${match.active}`,
            ],
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }

      if (subCmd === 'restart' || subCmd === 'enable') {
        const match = SIMULATED_SYSTEMD_UNITS.find((u) =>
          u.unit.toLowerCase().includes(targetUnitRaw),
        );
        if (!match) {
          return {
            result: {
              output: [`systemctl ${subCmd}: specify a simulated unit (e.g. pipewire, NetworkManager)`],
              error: true,
              breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
            },
            nextVfs,
            nextCwd,
          };
        }
        return {
          result: {
            output: [`[sandbox] Simulated systemctl ${subCmd} ${match.unit}: OK (active).`],
            breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
          },
          nextVfs,
          nextCwd,
        };
      }

      return {
        result: {
          output: ['Usage: systemctl <list-units|status|restart|enable> [unit]'],
          error: true,
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs,
        nextCwd,
      };
    }

    default:
      return {
        result: {
          output: [
            `bash: ${cmd}: command not found in safe sandbox.`,
            'Run "help" to view all supported educational commands.',
          ],
          error: true,
          breakdown: makeBreakdown(rawSegment, cmd, flags, nonFlagArgs),
        },
        nextVfs,
        nextCwd,
      };
  }
}

export function executeShellCommand(
  rawInput: string,
  state: { vfs: VfsNode; cwd: string; history: string[]; installedPackages?: string[] },
): { result: TerminalResult; nextVfs: VfsNode; nextCwd: string } {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      result: {
        output: [],
        breakdown: makeBreakdown('', '', [], [], 'Enter a command such as pwd, ls -la, or help.'),
      },
      nextVfs: state.vfs,
      nextCwd: state.cwd,
    };
  }

  const allTokens = tokenizeShell(trimmed);
  const chainedGroups = splitTokenGroups(allTokens, '&&');

  let currentVfs = state.vfs;
  let currentCwd = state.cwd;
  let currentPackages = state.installedPackages
    ? [...state.installedPackages]
    : ['firefox', 'libreoffice', 'vscode', 'vlc'];
  let lastPackageChange: TerminalResult['packageChange'];
  const combinedOut: string[] = [];
  let lastResult: TerminalResult = {
    output: [],
    breakdown: makeBreakdown(trimmed, '', [], []),
  };

  for (const chainGroup of chainedGroups) {
    const pipelineSegments = splitTokenGroups(chainGroup, '|');
    let pipeBuffer: string[] | undefined = undefined;
    let segmentFailed = false;

    for (let i = 0; i < pipelineSegments.length; i++) {
      const segTokens = pipelineSegments[i];
      const segRaw = segTokens.map((t) => t.value).join(' ');
      const stepRes = executeSingleSegment(segTokens, segRaw, {
        vfs: currentVfs,
        cwd: currentCwd,
        history: state.history,
        stdin: pipeBuffer,
        installedPackages: currentPackages,
      });

      currentVfs = stepRes.nextVfs;
      currentCwd = stepRes.nextCwd;
      lastResult = stepRes.result;
      if (stepRes.result.packageChange) {
        lastPackageChange = stepRes.result.packageChange;
        const { action, pkgId } = stepRes.result.packageChange;
        if (action === 'install' && !currentPackages.includes(pkgId)) {
          currentPackages = [...currentPackages, pkgId];
        } else if (action === 'remove') {
          currentPackages = currentPackages.filter((id) => id !== pkgId);
        }
      }

      if (stepRes.result.clear || stepRes.result.reset) {
        return {
          result: stepRes.result,
          nextVfs: currentVfs,
          nextCwd: currentCwd,
        };
      }

      if (stepRes.result.error) {
        combinedOut.push(...stepRes.result.output);
        segmentFailed = true;
        break;
      }

      if (i < pipelineSegments.length - 1) {
        pipeBuffer = stepRes.result.output;
      } else {
        combinedOut.push(...stepRes.result.output);
      }
    }

    if (segmentFailed) {
      return {
        result: {
          output: combinedOut,
          error: true,
          breakdown: {
            ...lastResult.breakdown,
            raw: trimmed,
          },
        },
        nextVfs: currentVfs,
        nextCwd: currentCwd,
      };
    }
  }

  return {
    result: {
      output: combinedOut,
      error: lastResult.error,
      packageChange: lastPackageChange,
      breakdown: {
        ...lastResult.breakdown,
        raw: trimmed,
        summary:
          chainedGroups.length > 1 || trimmed.includes('|')
            ? `Pipeline / chained execution completed (${lastResult.breakdown.command}): ${lastResult.breakdown.summary}`
            : lastResult.breakdown.summary,
      },
    },
    nextVfs: currentVfs,
    nextCwd: currentCwd,
  };
}

function longestCommonPrefix(strings: string[]): string {
  if (strings.length === 0) return '';
  let prefix = strings[0];
  for (let i = 1; i < strings.length; i++) {
    while (!strings[i].startsWith(prefix)) {
      prefix = prefix.slice(0, -1);
      if (!prefix) return '';
    }
  }
  return prefix;
}

export function autocompleteInput(input: string, vfs: VfsNode, cwd: string): string {
  const lastPipe = input.lastIndexOf('|');
  const lastAnd = input.lastIndexOf('&&');
  const lastSep = Math.max(lastPipe, lastAnd);
  const sepLen = lastSep === lastAnd && lastAnd !== -1 ? 2 : 1;
  const beforeCmd = lastSep >= 0 ? input.slice(0, lastSep + sepLen) : '';
  const tail = lastSep >= 0 ? input.slice(lastSep + sepLen) : input;
  const leadingSpace = tail.match(/^\s*/)?.[0] ?? '';
  const trimmedTail = tail.slice(leadingSpace.length);

  if (!trimmedTail.includes(' ')) {
    const matches = TERMINAL_COMMANDS_LIST.filter((c) => c.startsWith(trimmedTail));
    if (matches.length === 1) return `${beforeCmd}${leadingSpace}${matches[0]} `;
    const lcp = longestCommonPrefix([...matches]);
    if (lcp.length > trimmedTail.length) return `${beforeCmd}${leadingSpace}${lcp}`;
    return input;
  }

  const lastSpace = input.lastIndexOf(' ');
  const prefix = input.slice(0, lastSpace + 1);
  const partial = input.slice(lastSpace + 1);
  const slashIdx = partial.lastIndexOf('/');
  const dirPart = slashIdx >= 0 ? partial.slice(0, slashIdx + 1) : '';
  const namePart = slashIdx >= 0 ? partial.slice(slashIdx + 1) : partial;
  const searchDir = normalizePath(cwd, dirPart || '.');
  const dirNode = resolveNode(vfs, searchDir);
  if (!dirNode || dirNode.type !== 'dir' || !dirNode.children) return input;
  const candidates = Object.values(dirNode.children).filter((c) => c.name.startsWith(namePart));
  if (candidates.length === 1) {
    const match = candidates[0];
    return `${prefix}${dirPart}${match.name}${match.type === 'dir' ? '/' : ''}`;
  }
  const lcp = longestCommonPrefix(candidates.map((c) => c.name));
  if (lcp.length > namePart.length) {
    return `${prefix}${dirPart}${lcp}`;
  }
  return input;
}
