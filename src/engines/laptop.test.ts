import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { decodeLaptop } from '../studio/renderer';
import { poses } from '../studio/poses';

test('the self-contained Framework model decodes with a hinged screen and fixed keyboard', async () => {
  const file = readFileSync(new URL('../studio/framework-13.glb', import.meta.url));
  const { hinge, display, keys } = await decodeLaptop(new Uint8Array(file).buffer);
  assert.equal(hinge.getObjectByName(display.name), display);
  assert.equal(hinge.getObjectByName(keys.name), undefined);
  for (const { geometry } of [display, keys]) {
    assert.ok(geometry.attributes.position.count > 0);
    assert.equal(geometry.attributes.uv.count, geometry.attributes.position.count);
  }
});

test('the landing view and every boot step have a WebP fallback', () => {
  for (const phase of poses.keys()) {
    const name = phase ? 'framework-' + phase : 'framework';
    const image = readFileSync(new URL('../../public/' + name + '.webp', import.meta.url));
    assert.equal(image.toString('ascii', 8, 12), 'WEBP');
  }
});
