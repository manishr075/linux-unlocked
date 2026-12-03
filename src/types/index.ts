export type ExplanationDepth = 'beginner' | 'practical' | 'technical';
export type SiteMode = 'user' | 'dev';

export interface SourceReference {
  id: string;
  name: string;
  publisher: string;
  domain:
    | 'Kernel & Core'
    | 'Distributions'
    | 'Desktop & Packaging'
    | 'Hardware & Firmware'
    | 'Gaming & Compatibility'
    | 'Ecosystem & Standards';
  url: string;
  scope: string;
}

export interface DepthContent {
  summary: string;
  paragraphs: string[];
  codeExample?: {
    title: string;
    language: string;
    snippet: string;
    caption: string;
  };
}

export interface DiscoverModule {
  id: string;
  number: number;
  slug: string;
  title: string;
  readMinutes: number;
  intro: string;
  analogy: {
    title: string;
    explanation: string;
  };
  depths: Record<ExplanationDepth, DepthContent>;
  diagramType:
    | 'kernel-vs-distro'
    | 'os-layers'
    | 'kernel-rings'
    | 'os-comparison'
    | 'distro-lineage'
    | 'desktop-stack'
    | 'fhs-tree'
    | 'package-flow'
    | 'foss-model'
    | 'cloud-containers'
    | 'embedded-stack'
    | 'dev-toolchain';
  realWorldExample: {
    title: string;
    detail: string;
  };
  keyConcepts: { term: string; definition: string }[];
  misconceptions: { myth: string; reality: string }[];
  relatedIds: string[];
  sourceIds: string[];
}

export type AtlasCategory =
  | 'Fundamentals'
  | 'OS Architecture'
  | 'Kernel'
  | 'Filesystem'
  | 'Terminal'
  | 'Shells'
  | 'Networking'
  | 'Security'
  | 'Package Management'
  | 'Desktop Environments'
  | 'Distributions'
  | 'Processes'
  | 'Permissions'
  | 'Open-Source Ecosystem';

export interface AtlasArticle {
  id: string;
  slug: string;
  title: string;
  category: AtlasCategory;
  readMinutes: number;
  summary: string;
  toc: { id: string; label: string }[];
  depths: Record<
    ExplanationDepth,
    {
      sections: {
        id: string;
        heading: string;
        body: string[];
        code?: string;
      }[];
    }
  >;
  keyTakeaways: string[];
  relatedIds: string[];
  sourceIds: string[];
}

export type DistroTag =
  | 'Beginner'
  | 'Developer'
  | 'Gaming'
  | 'Older Hardware'
  | 'General Desktop'
  | 'Customisation'
  | 'Stability';

export interface Distribution {
  id: string;
  name: string;
  tagline: string;
  lineage: string;
  audience: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  desktopEnvironments: string[];
  packageManager: string;
  packageFormats: string[];
  releaseModel: string;
  kernelPolicy: string;
  tags: DistroTag[];
  description: string;
  advantages: string[];
  limitations: string[];
  officialUrl: string;
  docsUrl: string;
  accentHex: string;
  weights: {
    easeOfUse: number;
    freshness: number;
    stability: number;
    gamingReady: number;
    lowResource: number;
    customization: number;
    devEcosystem: number;
  };
}

export interface QuizQuestion {
  id: string;
  prompt: string;
  helper: string;
  options: {
    id: string;
    label: string;
    detail: string;
    scores: Partial<Distribution['weights']>;
  }[];
}

export type CompatibilityCategory =
  | 'Laptops'
  | 'Desktop PCs'
  | 'Graphics cards'
  | 'Wi-Fi adapters'
  | 'Bluetooth'
  | 'Audio'
  | 'Printers'
  | 'Storage'
  | 'Peripherals'
  | 'Essential applications';

export type CompatibilityStatus =
  | 'Verified compatible'
  | 'Reported compatible'
  | 'Known issues'
  | 'Unknown / insufficient evidence';

export interface CompatibilityEntry {
  id: string;
  name: string;
  category: CompatibilityCategory;
  status: CompatibilityStatus;
  notes: string;
  workaround?: string;
  verifiedDate: string;
  sourceLabel: string;
  sourceUrl: string;
}

export interface MigrationPlanState {
  currentStep: number;
  currentOs: 'Windows 11' | 'Windows 10' | 'macOS' | 'ChromeOS' | 'Other Linux';
  primaryWorkflow: 'Everyday & Office' | 'Software Development' | 'Creative & Media' | 'PC Gaming' | 'Older Hardware Revival';
  hardwareFormFactor: 'Laptop' | 'Desktop PC' | 'Mini PC / NUC';
  gpuVendor: 'AMD Radeon' | 'Intel Integrated / Arc' | 'NVIDIA GeForce / RTX' | 'Apple Silicon / Unknown';
  wifiChipset: 'Intel AX / BE' | 'AMD / MediaTek' | 'Realtek / Broadcom' | 'Unsure';
  selectedSoftware: string[];
  targetDistroId: string;
  backupChecklist: Record<string, boolean>;
  installMethod:
    | 'Live USB'
    | 'Virtual Machine'
    | 'No-USB Partition Install'
    | 'Dual Boot'
    | 'Full Clean Install';
  readinessChecklist: Record<string, boolean>;
}

export type VfsNodeType = 'dir' | 'file';

export interface VfsNode {
  name: string;
  type: VfsNodeType;
  permissions: string;
  owner: string;
  group: string;
  modified: string;
  content?: string;
  children?: Record<string, VfsNode>;
}

export interface CommandBreakdown {
  raw: string;
  command: string;
  flags: string[];
  args: string[];
  summary: string;
  safetyNote: string;
}

export interface TerminalResult {
  output: string[];
  clear?: boolean;
  reset?: boolean;
  breakdown: CommandBreakdown;
  error?: boolean;
  packageChange?: { action: 'install' | 'remove'; pkgId: string };
}

export interface HardwareComponentSpec {
  id: string;
  name: string;
  shortLabel: string;
  subsystem: string;
  kernelInterface: string;
  busPath: string;
  role: string;
  linuxCommand: string;
  cameraOffset: [number, number, number];
  explodedY: number;
  anchor: [number, number, number];
}

export interface DesktopWindowState {
  id: string;
  appId: 'files' | 'terminal' | 'editor' | 'monitor' | 'software' | 'settings';
  title: string;
  x: number;
  y: number;
  width: number;
  height: number;
  minimized: boolean;
  maximized: boolean;
  zIndex: number;
  workspace?: 1 | 2;
  payload?: { filePath?: string };
}

export interface DesktopPreferences {
  wallpaper: 'graphite-grid' | 'kernel-slate' | 'alpine-dusk' | 'blueprint-navy';
  accent: 'blue' | 'violet' | 'emerald' | 'cyan';
  taskbarPosition: 'bottom' | 'top';
  layoutPreset?: 'cinnamon' | 'gnome' | 'kde' | 'tiling';
  installedPackages: string[];
}

export interface PersistedStoreState {
  version: number;
  siteMode: SiteMode;
  preferredDepth: ExplanationDepth;
  completedDiscoverIds: string[];
  bookmarkedAtlasIds: string[];
  recentAtlasIds: string[];
  completedTutorialSteps: string[];
  completedMissionIds?: string[];
  quizAnswers: Record<string, string>;
  compareDistroIds: string[];
  migration: MigrationPlanState;
  desktopPrefs: DesktopPreferences;
}

export interface SearchDocument {
  id: string;
  domain:
    | 'Discover Lessons'
    | 'Linux Atlas'
    | 'Distributions'
    | 'Terminal Commands'
    | 'Compatibility'
    | 'Migration Resources';
  title: string;
  subtitle: string;
  keywords: string;
  route: string;
}
