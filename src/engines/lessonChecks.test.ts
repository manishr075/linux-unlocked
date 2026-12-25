import { test } from 'node:test';
import assert from 'node:assert/strict';
import { WINDOWS_TO_LINUX_TRANSLATOR } from '../data/appTranslator';
import { COMPONENT_SANDBOX_PROBES } from '../data/hardware';
import { DISCOVER_MODULES } from '../data/discover';
import { lessonChecks } from '../data/lessonChecks';
import { createInitialVfs, executeShellCommand } from './vfs';

test('each lesson has a matching scenario in reading order with three distinct, usable answers', () => {
  assert.deepEqual(Object.keys(lessonChecks), DISCOVER_MODULES.map((m) => m.id));
  for (const c of Object.values(lessonChecks)) {
    assert.equal(new Set(c.answers).size, 3);
    assert.ok(c.answers[c.correct]);
    assert.ok(c.why && c.observe);
  }
});

test('every lesson example produces the evidence described in its explanation', () => {
  const evidence: Record<string, RegExp> = {
    'what-is-linux': /^Linux 6\./,
    'what-is-an-os': /pipewire/,
    'linux-kernel': /nvme/,
    'linux-vs-windows-macos': /libreoffice/i,
    'linux-distributions': /PRETTY_NAME/,
    'desktop-environments': /compositor/,
    'file-systems': /projects[\s\S]*welcome\.txt/,
    'package-managers': /obs/i,
    'open-source-software': /Linux version/,
    'linux-in-servers': /active/i,
    'linux-in-embedded': /available/,
    'linux-in-development': /^\s*[1-9]\d*\s*$/,
  };
  for (const [id, { command }] of Object.entries(lessonChecks)) {
    const { result } = executeShellCommand(command, {
      cwd: '/home/learner',
      history: [],
      vfs: createInitialVfs(),
    });
    assert.ok(!result.error, id + ' returned an error');
    assert.match(result.output.join('\n'), evidence[id], id + ' missing expected output');
  }
});

test('hardware and app links run in a clean terminal without changing its contents', () => {
  const commands = [
    ...Object.values(COMPONENT_SANDBOX_PROBES),
    ...WINDOWS_TO_LINUX_TRANSLATOR.map((entry) => entry.runnableInSandbox),
  ];
  for (const command of new Set(commands)) {
    if (!command) continue;
    const state = { cwd: '/home/learner', history: [], vfs: createInitialVfs() };
    const { result, nextVfs, nextCwd } = executeShellCommand(command, state);
    assert.ok(!result.error && result.output.length, command);
    assert.equal(result.packageChange, undefined);
    assert.equal(nextCwd, state.cwd);
    assert.deepEqual(nextVfs, createInitialVfs());
  }
});
