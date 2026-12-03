export type FlatpakPermissionKey = 'network' | 'homeFiles' | 'webcamPipewire' | 'gpuAccel';

export type FlatpakPermissionsMap = Record<string, Record<FlatpakPermissionKey, boolean>>;

export const FLATPAK_PERMISSION_SPECS: Array<{
  key: FlatpakPermissionKey;
  label: string;
  flagOn: string;
  flagOff: string;
  portalNote: string;
}> = [
  {
    key: 'network',
    label: 'Network Socket',
    flagOn: '--share=network',
    flagOff: '--unshare=network',
    portalNote: 'Disconnect offline media tools (VLC, Blender) from outbound sockets cleanly.',
  },
  {
    key: 'homeFiles',
    label: 'Full Home Read/Write',
    flagOn: '--filesystem=home',
    flagOff: '--nofilesystem=home',
    portalNote: 'When OFF, XDG Portals expose ONLY individual files you pick in the Open dialog.',
  },
  {
    key: 'webcamPipewire',
    label: 'PipeWire Camera & Mic',
    flagOn: '--device=all',
    flagOff: '--nodevice=all',
    portalNote: 'Required for OBS capture and browser conferencing; revoked by default on media viewers.',
  },
  {
    key: 'gpuAccel',
    label: 'GPU / Vulkan DRI',
    flagOn: '--device=dri',
    flagOff: '--nodevice=dri',
    portalNote: 'Allows hardware video decode and OpenGL/Vulkan rendering without granting root.',
  },
];

export const DEFAULT_FLATPAK_PERMISSIONS: FlatpakPermissionsMap = {
  firefox: { network: true, homeFiles: false, webcamPipewire: true, gpuAccel: true },
  obs: { network: true, homeFiles: false, webcamPipewire: true, gpuAccel: true },
  vlc: { network: false, homeFiles: false, webcamPipewire: false, gpuAccel: true },
  blender: { network: false, homeFiles: true, webcamPipewire: false, gpuAccel: true },
};

export interface ExeInterceptAdvice {
  filename: string;
  verdict: 'Native Package Available' | 'Open Alternative / Bottles' | 'Blocker Warning';
  recommendedPkgId?: string;
  recommendedName: string;
  summary: string;
  commandHint: string;
}

/**
 * Explains how Linux handles a double-clicked Windows .exe installer and
 * recommends signed native/Flathub equivalents or sandboxed Wine/Bottles.
 */
export function resolveExeAdvice(filename: string): ExeInterceptAdvice {
  const lower = filename.toLowerCase();
  if (lower.includes('vlc')) {
    return {
      filename,
      verdict: 'Native Package Available',
      recommendedPkgId: 'vlc',
      recommendedName: 'VLC Media Player (Flathub)',
      summary:
        'Linux uses signed repositories instead of random .exe installers. VLC ships natively on Flathub with hardware decode built in.',
      commandHint: 'flatpak install flathub org.videolan.VLC',
    };
  }
  if (lower.includes('photoshop') || lower.includes('adobe')) {
    return {
      filename,
      verdict: 'Blocker Warning',
      recommendedName: 'Krita / GIMP / DaVinci Resolve (or Windows Dual-Boot)',
      summary:
        'Adobe CC .exe installers rely on DRM and Windows GPU frameworks that do not run reliably in Wine. Keep a dual-boot partition if Adobe files are mandatory.',
      commandHint: 'See /migration for dual-boot & No-USB setup',
    };
  }
  return {
    filename,
    verdict: 'Open Alternative / Bottles',
    recommendedPkgId: 'vscode',
    recommendedName: 'Check Software Center first, or isolate .exe via Bottles (Wine)',
    summary:
      'Windows PE (.exe) binaries are not executed natively by Linux for security. Prefer native Flathub/APT packages first, or wrap required Windows tools inside a sandboxed Bottles prefix.',
    commandHint: 'flatpak install flathub com.usebottles.bottles',
  };
}

