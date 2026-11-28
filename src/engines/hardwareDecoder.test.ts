import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeHardwareProbe,
  SAMPLE_LSPCI_AMD_INTEL,
  SAMPLE_LSPCI_NVIDIA_REALTEK,
} from './hardwareDecoder';

test('decodeHardwareProbe parses AMD GPU, Intel Wi-Fi, Samsung NVMe, and Goodix Fingerprint', () => {
  const items = decodeHardwareProbe(SAMPLE_LSPCI_AMD_INTEL);
  assert.equal(items.length, 4);

  const nvme = items.find((i) => i.subsystem.includes('NVMe'));
  assert.equal(nvme?.status, 'Verified compatible');
  assert.equal(nvme?.vendorId, '144d');

  const amd = items.find((i) => i.subsystem.includes('AMD'));
  assert.equal(amd?.status, 'Verified compatible');
  assert.ok(amd?.kernelDriver.includes('amdgpu'));

  const wifi = items.find((i) => i.subsystem.includes('Wi-Fi'));
  assert.equal(wifi?.status, 'Verified compatible');
  assert.ok(wifi?.kernelDriver.includes('iwlwifi'));

  const fp = items.find((i) => i.subsystem.includes('Fingerprint'));
  assert.equal(fp?.status, 'Unknown / insufficient evidence');
});

test('decodeHardwareProbe flags NVIDIA, Realtek Wi-Fi, and Intel VMD RAID alongside Windows Hardware IDs', () => {
  const items = decodeHardwareProbe(
    `${SAMPLE_LSPCI_NVIDIA_REALTEK}\nPCI\\VEN_14E4&DEV_43A0 Broadcom Wireless Network Adapter`,
  );
  assert.ok(items.some((i) => i.subsystem.includes('NVIDIA') && i.status === 'Reported compatible'));
  assert.ok(items.some((i) => i.subsystem.includes('Realtek') && i.status === 'Known issues'));
  assert.ok(items.some((i) => i.subsystem.includes('VMD') && i.status === 'Known issues'));
  assert.ok(items.some((i) => i.subsystem.includes('Broadcom') && i.status === 'Known issues'));
});

