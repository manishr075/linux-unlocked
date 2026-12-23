import test from 'node:test';
import assert from 'node:assert/strict';
import {
  decodeHardwareProbe,
  mapDecodedItemToGuide,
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
  const nv = items.find((i) => i.subsystem.includes('NVIDIA'));
  assert.equal(nv?.status, 'Reported compatible');
  assert.equal(nv?.probeLookupUrl, 'https://linux-hardware.org/?id=pci:10de-2882');
  const scarlett = items.find((i) => i.vendorId === '1235');
  assert.equal(scarlett?.probeLookupUrl, 'https://linux-hardware.org/?id=usb:1235-8211');
  assert.ok(items.some((i) => i.subsystem.includes('Realtek') && i.status === 'Known issues'));
  assert.ok(items.some((i) => i.subsystem.includes('VMD') && i.status === 'Known issues'));
  assert.ok(items.some((i) => i.subsystem.includes('Broadcom') && i.status === 'Known issues'));
});

test('decodeHardwareProbe detects Intel IPU6 webcams, Qualcomm Wi-Fi, and DisplayLink docks', () => {
  const items = decodeHardwareProbe(
    `00:05.0 Multimedia controller [0480]: Intel Corporation IPU6 Imaging Unit [8086:465d]
02:00.0 Network controller [0280]: Qualcomm Technologies, Inc WCN785x Wi-Fi 7 [17cb:1107]
Bus 002 Device 005: ID 17e9:6006 DisplayLink USB3.0 Dual Dock`,
  );
  assert.ok(items.some((i) => i.subsystem.includes('IPU6') && i.status === 'Known issues'));
  assert.ok(items.some((i) => i.subsystem.includes('Qualcomm') && i.status === 'Reported compatible'));
  assert.ok(items.some((i) => i.subsystem.includes('DisplayLink') && i.kernelDriver.includes('evdi')));
});

test('decodeHardwareProbe distinguishes Realtek RTL8922AE PCIe native from RTL8922AU USB DKMS', () => {
  const pcie = decodeHardwareProbe('03:00.0 Network controller [0280]: Realtek RTL8922AE Wi-Fi 7 [10ec:8922]');
  assert.equal(pcie[0]?.status, 'Reported compatible');
  assert.ok(pcie[0]?.kernelDriver.includes('rtw89_8922ae'));

  const usb = decodeHardwareProbe('Bus 003 Device 002: ID 0b05:1b7d ASUS ROG USB-BE92 RTL8922AU');
  assert.equal(usb[0]?.status, 'Known issues');
  assert.ok(usb[0]?.guidance.includes('RTL8922AU'));
});

test('mapDecodedItemToGuide maps NVIDIA, Intel VMD, and Realtek probes to relevant compatibility guidance', () => {
  const items = decodeHardwareProbe(SAMPLE_LSPCI_NVIDIA_REALTEK);
  const nv = items.find((i) => i.subsystem.includes('NVIDIA'))!;
  const vmd = items.find((i) => i.subsystem.includes('VMD'))!;
  const realtek = items.find((i) => i.subsystem.includes('Realtek'))!;
  assert.equal(mapDecodedItemToGuide(nv), '/compatibility#comp-gpu-nvidia');
  assert.equal(mapDecodedItemToGuide(vmd), '/compatibility#comp-storage-intel-rst');
  assert.equal(mapDecodedItemToGuide(realtek), '/compatibility#comp-wifi-realtek');
});

