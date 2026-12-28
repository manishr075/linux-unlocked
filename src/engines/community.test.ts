import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import data from '../data/commandExamples.json';
import { gameMatches, games, reportSource, statusInfo } from './gameReports';
import { createInitialVfs, executeShellCommand, TERMINAL_COMMAND_DOCS } from './vfs';
import { searchAllDomains } from './search';

test('reports are unique, dated and link only to an upstream entry or a Steam app', () => {
  assert.ok(games.length > 1000);
  assert.equal(new Set(games.map((game) => game.slug)).size, games.length);
  for (const game of games) {
    assert.ok(game.name && Object.hasOwn(statusInfo, game.status));
    assert.match(game.changed, /^\d{4}-\d{2}-\d{2}$/);
    assert.match(game.steam, /^\d*$/);
    assert.doesNotMatch(game.slug, /[/\\?#]/);
    assert.ok(new URL(game.slug, 'https://areweanticheatyet.com/game/').pathname.startsWith('/game/'));
  }
});

test('title search keeps different queues separate and respects the saved list', () => {
  const results = gameMatches('cs2');
  const faceit = results.find((game) => game.slug === 'cs2-faceit');
  assert.equal(results[0].slug, 'cstrike2');
  assert.ok(faceit);
  assert.deepEqual(gameMatches('Counter Strike 2', new Set([faceit.slug])), [faceit]);
  assert.equal(
    gameMatches('vanguard').some((game) => game.slug === 'valorant'),
    true,
  );
  assert.deepEqual(gameMatches('no-such-game-xxxx'), []);
  assert.deepEqual(gameMatches('   ', new Set()), []);
});

test('global search opens the exact report or the terminal reference', () => {
  assert.equal(searchAllDomains('Valorant').Compatibility[0].route, '/games/?q=Valorant');
  assert.equal(searchAllDomains('CS2').Compatibility[0].route, '/games/?q=Counter-Strike%202');
  assert.equal(searchAllDomains('tldr')['Terminal Commands'][0].route, '/terminal/#command-reference');
});

test('every adapted command produces output and leaves the practice files unchanged', () => {
  const seen = new Set();
  for (const { name, command, task, source } of data.examples) {
    assert.ok(TERMINAL_COMMAND_DOCS[name] && task && !seen.has(command));
    seen.add(command);
    assert.match(source, /^(common|linux)\/[a-z0-9-]+\.md#L\d+$/);
    assert.equal(command.split(' ')[0], name);
    assert.doesNotMatch(command, /[<>&|;$\n]/);
    for (const cwd of ['/home/learner', '/']) {
      const { result, nextCwd, nextVfs } = executeShellCommand(command, {
        cwd,
        vfs: createInitialVfs(),
        history: [],
      });
      assert.ok(!result.error && result.output.join('').trim(), command);
      assert.equal(result.packageChange, undefined);
      assert.equal(nextCwd, cwd);
      assert.deepEqual(nextVfs, createInitialVfs());
    }
  }
  assert.ok(seen.size >= 24);
});

test('distributed credits identify both imported revisions and licences', () => {
  const credits = readFileSync(new URL('../../public/community-credits.txt', import.meta.url), 'utf8');
  for (const term of [
    data.commit,
    reportSource,
    'MIT License',
    'Starz0r, Curve',
    'creativecommons.org/licenses/by/4.0/',
  ]) {
    assert.ok(credits.includes(term));
  }
});
