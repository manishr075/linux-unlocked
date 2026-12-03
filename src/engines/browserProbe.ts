export interface WasmBenchResult {
  ok: boolean;
  bytes: number;
  inputN: number;
  result: number;
  durationUs: number;
  error?: string;
}

export interface BrowserGraphicsCapabilityReport {
  webgpuSupported: boolean;
  webgpuAdapterInfo: string;
  webxrInlineSupported: boolean;
  webxrImmersiveVrSupported: boolean;
  wasmSupported: boolean;
  webAudioHrtfSupported: boolean;
  cssScrollDrivenSupported: boolean;
}

/**
 * Valid 68-byte hand-encoded WebAssembly binary computing sum(0..n) iteratively.
 * Demonstrates near-native instant instantiation with zero external .wasm fetch dependencies.
 */
export const INLINE_SUM_WASM_BYTES = new Uint8Array([
  0x00, 0x61, 0x73, 0x6d, 0x01, 0x00, 0x00, 0x00,
  0x01, 0x06, 0x01, 0x60, 0x01, 0x7f, 0x01, 0x7f,
  0x03, 0x02, 0x01, 0x00,
  0x07, 0x07, 0x01, 0x03, 0x73, 0x75, 0x6d, 0x00, 0x00,
  0x0a, 0x25, 0x01, 0x23, 0x01, 0x02, 0x7f,
  0x02, 0x40,
  0x03, 0x40,
  0x20, 0x02, 0x20, 0x00, 0x4a, 0x0d, 0x01,
  0x20, 0x01, 0x20, 0x02, 0x6a, 0x21, 0x01,
  0x20, 0x02, 0x41, 0x01, 0x6a, 0x21, 0x02,
  0x0c, 0x00,
  0x0b,
  0x0b,
  0x20, 0x01,
  0x0b,
]);

export async function runInlineWasmSumBench(n = 50000): Promise<WasmBenchResult> {
  if (typeof WebAssembly === 'undefined') {
    return {
      ok: false,
      bytes: INLINE_SUM_WASM_BYTES.byteLength,
      inputN: n,
      result: 0,
      durationUs: 0,
      error: 'WebAssembly unavailable',
    };
  }
  const t0 = performance.now();
  const instantiated = await WebAssembly.instantiate(INLINE_SUM_WASM_BYTES);
  const instance =
    instantiated instanceof WebAssembly.Instance ? instantiated : instantiated.instance;
  const sumFn = instance.exports.sum as (v: number) => number;
  const result = sumFn(n);
  const t1 = performance.now();
  return {
    ok: true,
    bytes: INLINE_SUM_WASM_BYTES.byteLength,
    inputN: n,
    result,
    durationUs: Math.max(1, Math.round((t1 - t0) * 1000)),
  };
}

export async function probeBrowserGraphicsCapabilities(): Promise<BrowserGraphicsCapabilityReport> {
  const nav = typeof navigator !== 'undefined' ? (navigator as unknown as Record<string, unknown>) : {};
  const gpuApi = nav.gpu as { requestAdapter?: () => Promise<{ info?: { architecture?: string; vendor?: string; description?: string } } | null> } | undefined;

  let webgpuSupported = false;
  let webgpuAdapterInfo = 'Unavailable (check --enable-unsafe-webgpu on Linux)';
  if (gpuApi && typeof gpuApi.requestAdapter === 'function') {
    try {
      const adapter = await gpuApi.requestAdapter();
      if (adapter) {
        webgpuSupported = true;
        const info = adapter.info;
        webgpuAdapterInfo =
          [info?.vendor, info?.architecture, info?.description].filter(Boolean).join(' · ') ||
          'WebGPU Adapter Ready';
      } else {
        webgpuAdapterInfo = 'navigator.gpu present, no hardware/Vulkan adapter returned';
      }
    } catch {
      webgpuAdapterInfo = 'WebGPU probe blocked or unsupported in sandbox';
    }
  }

  const xrApi = nav.xr as { isSessionSupported?: (mode: string) => Promise<boolean> } | undefined;
  let webxrInlineSupported = false;
  let webxrImmersiveVrSupported = false;
  if (xrApi && typeof xrApi.isSessionSupported === 'function') {
    try {
      webxrInlineSupported = await xrApi.isSessionSupported('inline');
    } catch {
      webxrInlineSupported = false;
    }
    try {
      webxrImmersiveVrSupported = await xrApi.isSessionSupported('immersive-vr');
    } catch {
      webxrImmersiveVrSupported = false;
    }
  }

  const win = typeof window !== 'undefined' ? (window as unknown as Record<string, unknown>) : {};
  const webAudioHrtfSupported = Boolean(win.AudioContext || win.webkitAudioContext);
  const cssScrollDrivenSupported =
    typeof CSS !== 'undefined' && typeof CSS.supports === 'function'
      ? CSS.supports('animation-timeline: view()')
      : false;

  return {
    webgpuSupported,
    webgpuAdapterInfo,
    webxrInlineSupported,
    webxrImmersiveVrSupported,
    wasmSupported: typeof WebAssembly !== 'undefined',
    webAudioHrtfSupported,
    cssScrollDrivenSupported,
  };
}
