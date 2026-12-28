import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type {
  DesktopPreferences,
  ExplanationDepth,
  MigrationPlanState,
  PersistedStoreState,
  SiteMode,
  TerminalResult,
  VfsNode,
} from '../types';
import { DEFAULT_MIGRATION_STATE } from '../data/migration';
import {
  createDirInVfs,
  createInitialVfs,
  executeShellCommand,
  GUIDED_TUTORIAL_STEPS,
  INTERMEDIATE_MISSIONS,
  writeFileInVfs,
} from '../engines/vfs';

export const STORAGE_KEY = 'linux-unlocked-state-v1';

export const DEFAULT_PERSISTED_STATE: PersistedStoreState = {
  version: 1,
  siteMode: 'user',
  preferredDepth: 'beginner',
  completedDiscoverIds: [],
  bookmarkedAtlasIds: [],
  savedGames: [],
  recentAtlasIds: [],
  completedTutorialSteps: [],
  completedMissionIds: [],
  quizAnswers: {},
  compareDistroIds: ['linux-mint', 'fedora', 'ubuntu'],
  migration: DEFAULT_MIGRATION_STATE,
  desktopPrefs: {
    wallpaper: 'alpine-dusk',
    accent: 'blue',
    taskbarPosition: 'bottom',
    layoutPreset: 'cinnamon',
    installedPackages: ['firefox', 'libreoffice', 'vscode', 'vlc'],
  },
};

function mergePersistedState(parsed: Partial<PersistedStoreState>): PersistedStoreState {
  return {
    ...DEFAULT_PERSISTED_STATE,
    ...parsed,
    savedGames: Array.isArray(parsed.savedGames)
      ? [...new Set(parsed.savedGames.filter((slug) => typeof slug === 'string'))]
      : [],
    completedTutorialSteps: Array.isArray(parsed.completedTutorialSteps)
      ? parsed.completedTutorialSteps
      : DEFAULT_PERSISTED_STATE.completedTutorialSteps,
    completedMissionIds: Array.isArray(parsed.completedMissionIds)
      ? parsed.completedMissionIds
      : DEFAULT_PERSISTED_STATE.completedMissionIds,
    migration: {
      ...DEFAULT_MIGRATION_STATE,
      ...(parsed.migration ?? {}),
      backupChecklist: {
        ...DEFAULT_MIGRATION_STATE.backupChecklist,
        ...(parsed.migration?.backupChecklist ?? {}),
      },
      readinessChecklist: {
        ...DEFAULT_MIGRATION_STATE.readinessChecklist,
        ...(parsed.migration?.readinessChecklist ?? {}),
      },
    },
    desktopPrefs: {
      ...DEFAULT_PERSISTED_STATE.desktopPrefs,
      ...(parsed.desktopPrefs ?? {}),
    },
  };
}

function readPersistedState(): PersistedStoreState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PERSISTED_STATE;
    const parsed = JSON.parse(raw) as Partial<PersistedStoreState>;
    return mergePersistedState(parsed);
  } catch {
    return DEFAULT_PERSISTED_STATE;
  }
}

interface AppStoreContextValue {
  state: PersistedStoreState;
  setSiteMode: (mode: SiteMode) => void;
  setPreferredDepth: (depth: ExplanationDepth) => void;
  toggleDiscoverComplete: (moduleId: string) => void;
  toggleAtlasBookmark: (articleId: string) => void;
  toggleGame: (slug: string) => void;
  recordAtlasView: (articleId: string) => void;
  setQuizAnswer: (questionId: string, optionId: string) => void;
  resetQuizAnswers: () => void;
  toggleCompareDistro: (distroId: string) => void;
  updateMigration: (patch: Partial<MigrationPlanState>) => void;
  toggleBackupItem: (id: string) => void;
  toggleReadinessItem: (id: string) => void;
  resetMigration: () => void;
  updateDesktopPrefs: (patch: Partial<DesktopPreferences>) => void;
  toggleSoftwarePackage: (pkgId: string) => void;
  vfs: VfsNode;
  cwd: string;
  terminalHistory: string[];
  runCommand: (raw: string) => TerminalResult;
  saveVfsFile: (absPath: string, content: string) => { ok: boolean; error?: string };
  createVfsFolder: (absPath: string) => { ok: boolean; error?: string };
  resetVfs: () => void;
  searchOpen: boolean;
  setSearchOpen: React.Dispatch<React.SetStateAction<boolean>>;
  mentorOpen: boolean;
  setMentorOpen: React.Dispatch<React.SetStateAction<boolean>>;
  mentorSeedPrompt: string | null;
  mentorContextHint: string | null;
  setMentorContextHint: (hint: string | null) => void;
  askMentor: (prompt: string) => void;
  clearMentorSeed: () => void;
  resetAllLocalData: () => void;
  exportStateJson: () => string;
  importStateJson: (raw: string) => { ok: boolean; error?: string };
}

const AppStoreContext = createContext<AppStoreContextValue | null>(null);

export const AppStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<PersistedStoreState>(() => readPersistedState());
  const [vfs, setVfs] = useState<VfsNode>(() => createInitialVfs());
  const [cwd, setCwd] = useState<string>('/home/learner');
  const [terminalHistory, setTerminalHistory] = useState<string[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [mentorOpen, setMentorOpen] = useState(false);
  const [mentorSeedPrompt, setMentorSeedPrompt] = useState<string | null>(null);
  const [mentorContextHint, setMentorContextHint] = useState<string | null>(null);

  const vfsRef = useRef(vfs);
  const cwdRef = useRef(cwd);
  const historyRef = useRef(terminalHistory);
  const installedPkgsRef = useRef(state.desktopPrefs.installedPackages);

  useEffect(() => {
    vfsRef.current = vfs;
    cwdRef.current = cwd;
    historyRef.current = terminalHistory;
    installedPkgsRef.current = state.desktopPrefs.installedPackages;
  }, [vfs, cwd, terminalHistory, state.desktopPrefs.installedPackages]);

  useEffect(() => {
    document.documentElement.dataset.siteMode = state.siteMode;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Gracefully ignore storage quota / private-mode write failures
    }
  }, [state]);

  // Global Ctrl+K / Cmd+K and Alt+M mode switcher
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setMentorOpen(false);
        setSearchOpen((prev) => !prev);
      } else if (e.altKey && e.key.toLowerCase() === 'm') {
        e.preventDefault();
        setState((prev) => ({
          ...prev,
          siteMode: prev.siteMode === 'user' ? 'dev' : 'user',
          preferredDepth: prev.siteMode === 'user' ? 'technical' : 'beginner',
        }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const setSiteMode = useCallback((mode: SiteMode) => {
    setState((prev) => ({
      ...prev,
      siteMode: mode,
      preferredDepth: mode === 'dev' ? 'technical' : 'beginner',
    }));
  }, []);

  const setPreferredDepth = useCallback((depth: ExplanationDepth) => {
    setState((prev) => ({ ...prev, preferredDepth: depth }));
  }, []);

  const toggleDiscoverComplete = useCallback((moduleId: string) => {
    setState((prev) => {
      const exists = prev.completedDiscoverIds.includes(moduleId);
      const completedDiscoverIds = exists
        ? prev.completedDiscoverIds.filter((id) => id !== moduleId)
        : [...prev.completedDiscoverIds, moduleId];
      return { ...prev, completedDiscoverIds };
    });
  }, []);

  const toggleAtlasBookmark = useCallback((articleId: string) => {
    setState((prev) => {
      const exists = prev.bookmarkedAtlasIds.includes(articleId);
      const bookmarkedAtlasIds = exists
        ? prev.bookmarkedAtlasIds.filter((id) => id !== articleId)
        : [...prev.bookmarkedAtlasIds, articleId];
      return { ...prev, bookmarkedAtlasIds };
    });
  }, []);

  const toggleGame = useCallback((slug: string) => {
    setState(prev => ({
      ...prev,
      savedGames: prev.savedGames.includes(slug)
        ? prev.savedGames.filter(id => id !== slug)
        : [...prev.savedGames, slug],
    }));
  }, []);

  const recordAtlasView = useCallback((articleId: string) => {
    setState((prev) => {
      if (prev.recentAtlasIds[0] === articleId) return prev;
      const filtered = prev.recentAtlasIds.filter((id) => id !== articleId);
      return { ...prev, recentAtlasIds: [articleId, ...filtered].slice(0, 6) };
    });
  }, []);

  const setQuizAnswer = useCallback((questionId: string, optionId: string) => {
    setState((prev) => ({
      ...prev,
      quizAnswers: { ...prev.quizAnswers, [questionId]: optionId },
    }));
  }, []);

  const resetQuizAnswers = useCallback(() => {
    setState((prev) => ({ ...prev, quizAnswers: {} }));
  }, []);

  const toggleCompareDistro = useCallback((distroId: string) => {
    setState((prev) => {
      if (prev.compareDistroIds.includes(distroId)) {
        return {
          ...prev,
          compareDistroIds: prev.compareDistroIds.filter((id) => id !== distroId),
        };
      }
      const next = [...prev.compareDistroIds, distroId].slice(-4);
      return { ...prev, compareDistroIds: next };
    });
  }, []);

  const updateMigration = useCallback((patch: Partial<MigrationPlanState>) => {
    setState((prev) => ({
      ...prev,
      migration: { ...prev.migration, ...patch },
    }));
  }, []);

  const toggleBackupItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      migration: {
        ...prev.migration,
        backupChecklist: {
          ...prev.migration.backupChecklist,
          [id]: !prev.migration.backupChecklist[id],
        },
      },
    }));
  }, []);

  const toggleReadinessItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      migration: {
        ...prev.migration,
        readinessChecklist: {
          ...prev.migration.readinessChecklist,
          [id]: !prev.migration.readinessChecklist[id],
        },
      },
    }));
  }, []);

  const resetMigration = useCallback(() => {
    setState((prev) => ({ ...prev, migration: DEFAULT_MIGRATION_STATE }));
  }, []);

  const updateDesktopPrefs = useCallback((patch: Partial<DesktopPreferences>) => {
    setState((prev) => ({
      ...prev,
      desktopPrefs: { ...prev.desktopPrefs, ...patch },
    }));
  }, []);

  const toggleSoftwarePackage = useCallback((pkgId: string) => {
    setState((prev) => {
      const installed = prev.desktopPrefs.installedPackages;
      const next = installed.includes(pkgId)
        ? installed.filter((id) => id !== pkgId)
        : [...installed, pkgId];
      return {
        ...prev,
        desktopPrefs: { ...prev.desktopPrefs, installedPackages: next },
      };
    });
  }, []);

  const runCommand = useCallback((raw: string): TerminalResult => {
    const trimmed = raw.trim();
    const prevHistory = historyRef.current;
    const nextHistory = trimmed ? [...prevHistory, trimmed] : prevHistory;
    const { result, nextVfs, nextCwd } = executeShellCommand(raw, {
      vfs: vfsRef.current,
      cwd: cwdRef.current,
      history: prevHistory,
      installedPackages: installedPkgsRef.current,
    });

    vfsRef.current = nextVfs;
    cwdRef.current = nextCwd;
    historyRef.current = nextHistory;
    if (result.packageChange) {
      const { action, pkgId } = result.packageChange;
      installedPkgsRef.current =
        action === 'install'
          ? Array.from(new Set([...installedPkgsRef.current, pkgId]))
          : installedPkgsRef.current.filter((id) => id !== pkgId);
    }

    setVfs(nextVfs);
    setCwd(nextCwd);
    if (trimmed) {
      setTerminalHistory(nextHistory);
    }

    // Keep failed attempts in recall history without awarding exercise credit for them.
    const evidence = { history: result.error ? [] : [trimmed], cwd: nextCwd, vfs: nextVfs };
    const newlyCompleted = GUIDED_TUTORIAL_STEPS.filter((step) =>
      step.verify(evidence),
    ).map((s) => s.id);
    const newlyCompletedMissions = INTERMEDIATE_MISSIONS.filter((mission) =>
      mission.verify(evidence),
    ).map((m) => m.id);

    if (newlyCompleted.length > 0 || newlyCompletedMissions.length > 0 || result.packageChange) {
      setState((prev) => {
        const mergedTutorials = Array.from(
          new Set([...prev.completedTutorialSteps, ...newlyCompleted]),
        );
        const prevMissions = prev.completedMissionIds ?? [];
        const mergedMissions = Array.from(new Set([...prevMissions, ...newlyCompletedMissions]));
        const nextPkgs = result.packageChange
          ? result.packageChange.action === 'install'
            ? Array.from(new Set([...prev.desktopPrefs.installedPackages, result.packageChange.pkgId]))
            : prev.desktopPrefs.installedPackages.filter((id) => id !== result.packageChange!.pkgId)
          : prev.desktopPrefs.installedPackages;

        if (
          mergedTutorials.length === prev.completedTutorialSteps.length &&
          mergedMissions.length === prevMissions.length &&
          nextPkgs.length === prev.desktopPrefs.installedPackages.length
        ) {
          return prev;
        }
        return {
          ...prev,
          completedTutorialSteps: mergedTutorials,
          completedMissionIds: mergedMissions,
          desktopPrefs: { ...prev.desktopPrefs, installedPackages: nextPkgs },
        };
      });
    }

    return result;
  }, []);

  const saveVfsFile = useCallback((absPath: string, content: string) => {
    const res = writeFileInVfs(vfsRef.current, absPath, content, false);
    if (res.ok) {
      vfsRef.current = res.vfs;
      setVfs(res.vfs);
    }
    return { ok: res.ok, error: res.error };
  }, []);

  const createVfsFolder = useCallback((absPath: string) => {
    const res = createDirInVfs(vfsRef.current, absPath, true);
    if (res.ok) {
      vfsRef.current = res.vfs;
      setVfs(res.vfs);
    }
    return { ok: res.ok, error: res.error };
  }, []);

  const resetVfs = useCallback(() => {
    const fresh = createInitialVfs();
    vfsRef.current = fresh;
    cwdRef.current = '/home/learner';
    setVfs(fresh);
    setCwd('/home/learner');
  }, []);

  const askMentor = useCallback((prompt: string) => {
    setMentorSeedPrompt(prompt);
    setMentorOpen(true);
  }, []);

  const clearMentorSeed = useCallback(() => {
    setMentorSeedPrompt(null);
  }, []);

  const resetAllLocalData = useCallback(() => {
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
    const fresh = createInitialVfs();
    vfsRef.current = fresh;
    cwdRef.current = '/home/learner';
    historyRef.current = [];
    setState(DEFAULT_PERSISTED_STATE);
    setVfs(fresh);
    setCwd('/home/learner');
    setTerminalHistory([]);
  }, []);

  const exportStateJson = useCallback(() => JSON.stringify(state, null, 2), [state]);

  const importStateJson = useCallback((raw: string) => {
    try {
      const parsed = JSON.parse(raw) as Partial<PersistedStoreState>;
      if (!parsed || typeof parsed !== 'object') {
        return { ok: false, error: 'Invalid JSON snapshot object.' };
      }
      setState(mergePersistedState(parsed));
      return { ok: true };
    } catch {
      return { ok: false, error: 'Could not parse JSON snapshot.' };
    }
  }, []);

  const value = useMemo<AppStoreContextValue>(
    () => ({
      state,
      setSiteMode,
      setPreferredDepth,
      toggleDiscoverComplete,
      toggleAtlasBookmark,
      toggleGame,
      recordAtlasView,
      setQuizAnswer,
      resetQuizAnswers,
      toggleCompareDistro,
      updateMigration,
      toggleBackupItem,
      toggleReadinessItem,
      resetMigration,
      updateDesktopPrefs,
      toggleSoftwarePackage,
      vfs,
      cwd,
      terminalHistory,
      runCommand,
      saveVfsFile,
      createVfsFolder,
      resetVfs,
      searchOpen,
      setSearchOpen,
      mentorOpen,
      setMentorOpen,
      mentorSeedPrompt,
      mentorContextHint,
      setMentorContextHint,
      askMentor,
      clearMentorSeed,
      resetAllLocalData,
      exportStateJson,
      importStateJson,
    }),
    [
      state,
      setSiteMode,
      setPreferredDepth,
      toggleDiscoverComplete,
      toggleAtlasBookmark,
      toggleGame,
      recordAtlasView,
      setQuizAnswer,
      resetQuizAnswers,
      toggleCompareDistro,
      updateMigration,
      toggleBackupItem,
      toggleReadinessItem,
      resetMigration,
      updateDesktopPrefs,
      toggleSoftwarePackage,
      vfs,
      cwd,
      terminalHistory,
      runCommand,
      saveVfsFile,
      createVfsFolder,
      resetVfs,
      searchOpen,
      mentorOpen,
      mentorSeedPrompt,
      mentorContextHint,
      askMentor,
      clearMentorSeed,
      resetAllLocalData,
      exportStateJson,
      importStateJson,
    ],
  );

  return <AppStoreContext.Provider value={value}>{children}</AppStoreContext.Provider>;
};

export function useAppStore(): AppStoreContextValue {
  const ctx = useContext(AppStoreContext);
  if (!ctx) {
    throw new Error('useAppStore must be used inside AppStoreProvider');
  }
  return ctx;
}
