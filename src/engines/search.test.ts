import test from 'node:test';
import assert from 'node:assert/strict';
import { searchAllDomains } from './search';

test('An exact command opens help before lessons and never runs a reset', () => {
  for (const command of ['grep', 'reset', 'rm']) {
    const results = searchAllDomains(command);
    assert.equal(Object.keys(results)[0], 'Terminal Commands');
    assert.equal(results['Terminal Commands'][0].route, '/terminal?run=help%20' + command);
  }
});

test('Search results target the relevant section instead of the page introduction', () => {
  assert.ok(searchAllDomains('fedora').Distributions.some(item =>
    item.route === '/distributions?inspect=fedora#details'));
  assert.ok(searchAllDomains('fat32 partition')['Migration Resources'].some(item =>
    item.route === '/migration?step=6'));
});
