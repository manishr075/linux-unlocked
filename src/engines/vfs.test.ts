import test from 'node:test';
import assert from 'node:assert/strict';
import {
  autocompleteInput,
  createInitialVfs,
  executeShellCommand,
  INTERMEDIATE_MISSIONS,
  resolveNode,
} from './vfs';

test('VFS initializes expected directories and files', () => {
  const vfs = createInitialVfs();
  assert.ok(resolveNode(vfs, '/home/learner/welcome.txt'));
  assert.ok(resolveNode(vfs, '/home/learner/.bashrc'));
  assert.ok(resolveNode(vfs, '/etc/os-release'));
  assert.ok(resolveNode(vfs, '/proc/version'));
  assert.ok(resolveNode(vfs, '/proc/meminfo'));
  assert.ok(resolveNode(vfs, '/sys/class/hwmon/hwmon0/name'));
  assert.ok(resolveNode(vfs, '/var/log/syslog'));
});

test('Terminal executes mkdir, echo redirection (> and >>), cat, tree, cp, mv, rm, and reset', () => {
  let vfs = createInitialVfs();
  let cwd = '/home/learner';
  const history: string[] = [];

  const run = (cmd: string) => {
    const res = executeShellCommand(cmd, { vfs, cwd, history });
    vfs = res.nextVfs;
    cwd = res.nextCwd;
    history.push(cmd);
    return res.result;
  };

  assert.deepEqual(run('pwd').output, ['/home/learner']);

  const mk = run('mkdir lab');
  assert.equal(mk.error, false);
  assert.equal(resolveNode(vfs, '/home/learner/lab')?.type, 'dir');

  const w1 = run('echo "Line 1" > lab/note.txt');
  assert.equal(w1.error, undefined);

  const w2 = run('echo "Line 2" >> lab/note.txt');
  assert.equal(w2.error, undefined);

  const catRes = run('cat lab/note.txt');
  assert.deepEqual(catRes.output, ['Line 1', 'Line 2']);

  const cpRes = run('cp lab/note.txt lab/copy.txt');
  assert.equal(cpRes.error, undefined);
  assert.ok(resolveNode(vfs, '/home/learner/lab/copy.txt'));

  const mvRes = run('mv lab/copy.txt lab/renamed.txt');
  assert.equal(mvRes.error, undefined);
  assert.equal(resolveNode(vfs, '/home/learner/lab/copy.txt'), null);
  assert.ok(resolveNode(vfs, '/home/learner/lab/renamed.txt'));

  const treeRes = run('tree lab');
  assert.ok(treeRes.output.some((line) => line.includes('note.txt')));
  assert.ok(treeRes.output.some((line) => line.includes('renamed.txt')));

  const rmRes = run('rm -r lab');
  assert.equal(rmRes.error, false);
  assert.equal(resolveNode(vfs, '/home/learner/lab'), null);

  // Guardrail test: never allow deleting root or protected directories
  const blocked = run('rm -rf /');
  assert.equal(blocked.error, true);
  assert.ok(blocked.output[0].includes('guardrail'));
  assert.ok(resolveNode(vfs, '/etc/os-release'));

  const resetRes = run('reset');
  assert.equal(resetRes.reset, true);
  assert.equal(cwd, '/home/learner');
});

test('Terminal supports grep, pipes (|), && chaining, hardware probes, and mv self-nesting protection', () => {
  let vfs = createInitialVfs();
  let cwd = '/home/learner';
  const history: string[] = [];

  const run = (cmd: string) => {
    const res = executeShellCommand(cmd, { vfs, cwd, history });
    vfs = res.nextVfs;
    cwd = res.nextCwd;
    history.push(cmd);
    return res.result;
  };

  const piped = run('cat /etc/os-release | grep -i pretty');
  assert.equal(piped.error, undefined);
  assert.equal(piped.output.length, 1);
  assert.ok(piped.output[0].includes('Linux Unlocked'));

  const lspciRes = run('lspci -nnk | grep -i amdgpu');
  assert.ok(lspciRes.output[0].includes('amdgpu'));

  const envRedir = run('echo "$USER:$PWD" > env.txt && cat env.txt');
  assert.deepEqual(envRedir.output, ['learner:/home/learner']);

  run('mkdir -p box/inner');
  const selfMv = run('mv box box/inner');
  assert.equal(selfMv.error, true);
  assert.ok(resolveNode(vfs, '/home/learner/box/inner'));
});

test('Tab autocomplete resolves commands, pipeline commands, and local filenames', () => {
  const vfs = createInitialVfs();
  assert.equal(autocompleteInput('whoa', vfs, '/home/learner'), 'whoami ');
  assert.equal(autocompleteInput('cat wel', vfs, '/home/learner'), 'cat welcome.txt');
  assert.equal(autocompleteInput('cat /etc/os-release | gr', vfs, '/home/learner'), 'cat /etc/os-release | grep ');
});

test('INTERMEDIATE_MISSIONS verify grep, hardware probes, chmod +x, and wc -l pipelines', () => {
  let vfs = createInitialVfs();
  let cwd = '/home/learner';
  const history: string[] = [];

  const run = (cmd: string) => {
    const res = executeShellCommand(cmd, { vfs, cwd, history });
    vfs = res.nextVfs;
    cwd = res.nextCwd;
    history.push(cmd);
    return res.result;
  };

  assert.equal(INTERMEDIATE_MISSIONS.every((m) => !m.verify({ history, cwd, vfs })), true);

  const pipewireOut = run('cat /var/log/syslog | grep -i pipewire');
  assert.ok(pipewireOut.output.some((line) => line.includes('PipeWire')));
  run('lspci -nnk');
  run('chmod +x projects/check-usb.sh');
  const wcOut = run('cat /etc/os-release | wc -l');
  assert.equal(Number(wcOut.output[0].trim()) > 0, true);

  for (const mission of INTERMEDIATE_MISSIONS) {
    assert.equal(
      mission.verify({ history, cwd, vfs }),
      true,
      `Expected mission ${mission.id} to verify cleanly`,
    );
  }
});

test('Simulated apt/flatpak, systemctl, and dmesg execute cleanly and emit packageChange events', () => {
  let vfs = createInitialVfs();
  let cwd = '/home/learner';
  const history: string[] = [];
  let pkgs = ['firefox', 'libreoffice', 'vscode', 'vlc'];

  const run = (cmd: string) => {
    const res = executeShellCommand(cmd, { vfs, cwd, history, installedPackages: pkgs });
    vfs = res.nextVfs;
    cwd = res.nextCwd;
    if (res.result.packageChange) {
      const { action, pkgId } = res.result.packageChange;
      pkgs = action === 'install' ? [...pkgs, pkgId] : pkgs.filter((id) => id !== pkgId);
    }
    history.push(cmd);
    return res.result;
  };

  const searchRes = run('apt search obs');
  assert.ok(searchRes.output[0].includes('obs'));

  const installRes = run('flatpak install obs');
  assert.deepEqual(installRes.packageChange, { action: 'install', pkgId: 'obs' });
  assert.ok(pkgs.includes('obs'));

  const listRes = run('apt list');
  assert.ok(listRes.output.some((l) => l.includes('obs')));

  const sysRes = run('systemctl status pipewire');
  assert.ok(sysRes.output.some((l) => l.includes('active (running)')));

  const dmesgRes = run('dmesg | grep -i amdgpu');
  assert.ok(dmesgRes.output[0].includes('amdgpu'));
});
