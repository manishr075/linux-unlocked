import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApiApp, formatMigrationPlanSummary, resolveDistDir } from '../../server';

test('formatMigrationPlanSummary accepts both planSummary string and structured plan object', () => {
  assert.equal(formatMigrationPlanSummary({ planSummary: '  My custom summary  ' }), 'My custom summary');

  const formatted = formatMigrationPlanSummary({
    plan: {
      currentOs: 'Windows 11',
      primaryWorkflow: 'Software Development',
      hardwareFormFactor: 'Laptop',
      gpuVendor: 'NVIDIA GeForce / RTX',
      wifiChipset: 'Intel AX / BE',
      selectedSoftware: ['Adobe Creative Cloud (Blocker / Trade-off)'],
      targetDistro: 'Fedora Workstation',
      installMethod: 'Dual Boot',
      backupsCompleted: '2/5',
      readinessCompleted: '1/5',
    },
  });
  assert.ok(formatted?.includes('Windows 11'));
  assert.ok(formatted?.includes('NVIDIA GeForce / RTX'));
  assert.ok(formatted?.includes('Fedora Workstation'));
  assert.equal(formatMigrationPlanSummary({}), null);
});

test('API endpoints return 503 when Gemini client is unconfigured and 200 on /api/health', async () => {
  const app = createApiApp(null);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const healthRes = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthRes.status, 200);
    const healthJson = (await healthRes.json()) as { ok: boolean };
    assert.equal(healthJson.ok, true);

    const chatRes = await fetch(`${baseUrl}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: [{ role: 'user', text: 'hello' }] }),
    });
    assert.equal(chatRes.status, 503);

    const migRes = await fetch(`${baseUrl}/api/ai/analyze-migration`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: { currentOs: 'Windows 11' } }),
    });
    assert.equal(migRes.status, 503);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('API /api/ai/analyze-migration accepts structured plan payload when mocked Gemini client is present', async () => {
  const fakeAi = {
    models: {
      generateContent: async () => ({ text: '### Top Risks\n- Verify BitLocker key.' }),
    },
  } as unknown as Parameters<typeof createApiApp>[0];

  const app = createApiApp(fakeAi);
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const address = server.address() as { port: number };
  const baseUrl = `http://127.0.0.1:${address.port}`;

  try {
    const res = await fetch(`${baseUrl}/api/ai/analyze-migration`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        plan: {
          currentOs: 'Windows 11',
          primaryWorkflow: 'PC Gaming',
          hardwareFormFactor: 'Desktop PC',
          gpuVendor: 'AMD Radeon',
          wifiChipset: 'Intel AX / BE',
          selectedSoftware: ['Steam Single-Player & Indie Library (Strong Alternative)'],
          targetDistro: 'Pop!_OS',
          installMethod: 'Live USB',
          backupsCompleted: '5/5',
          readinessCompleted: '5/5',
        },
      }),
    });
    assert.equal(res.status, 200);
    const data = (await res.json()) as { text: string; thinkingLevel: string };
    assert.ok(data.text.includes('BitLocker'));
    assert.equal(data.thinkingLevel, 'HIGH');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('resolveDistDir handles both repo root execution and bundled dist/server.js execution', () => {
  assert.equal(resolveDistDir('/app'), '/app/dist');
  assert.equal(resolveDistDir('/app/dist'), '/app/dist');
});

