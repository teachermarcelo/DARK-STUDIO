import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
  getDocs,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType, signInWithGoogle, signOutUser } from '../lib/firebase';
import { api, ServerStatus } from '../lib/api';
import { computeOpportunityEngineScore, computeViralAndOutlier } from '../lib/intelligenceEngine';
import {
  AlertRule,
  CompetitorChannel,
  ContentProject,
  KanbanStage,
  ModuleId,
  MonetizationProduct,
  PlanTier,
  SavedIdea,
  ScriptDoc,
  StrategyPlan,
  ThumbnailAsset,
  TrackedVideo,
  UserProfile,
  WorkspaceChannel,
} from '../types/domain';

function makeSafeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 10);
  return `${prefix}_${Date.now()}_${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

function trunc(val: string | undefined, max: number): string {
  return (val || '').trim().slice(0, max);
}

export interface DraftNavigationPayload {
  title?: string;
  niche?: string;
  language?: string;
  hook?: string;
  thumbnailUrl?: string;
  scriptId?: string;
}

interface AppContextValue {
  user: User | null;
  profile: UserProfile | null;
  authReady: boolean;
  authLoading: boolean;
  authError: string | null;
  authErrorCode: string | null;
  isLocalMode: boolean;
  isAdmin: boolean;
  serverStatus: ServerStatus | null;
  refreshServerStatus: () => Promise<void>;
  liveYoutubeVideos: TrackedVideo[];
  loadingLiveYoutube: boolean;
  syncLiveYoutube: (queryText?: string, period?: '7d' | '30d' | '1y') => Promise<void>;
  activeModule: ModuleId;
  setActiveModule: (mod: ModuleId) => void;
  globalSearch: string;
  setGlobalSearch: (q: string) => void;
  activeChannelId: string; // 'all' or specific channelId
  setActiveChannelId: (id: string) => void;
  draftPayload: DraftNavigationPayload | null;
  navigateWithDraft: (mod: ModuleId, payload?: DraftNavigationPayload) => void;
  clearDraft: () => void;
  toast: { type: 'success' | 'error' | 'info'; message: string } | null;
  showToast: (message: string, type?: 'success' | 'error' | 'info') => void;

  // Collections
  channels: WorkspaceChannel[];
  competitors: CompetitorChannel[];
  trackedVideos: TrackedVideo[];
  ideas: SavedIdea[];
  scripts: ScriptDoc[];
  thumbnails: ThumbnailAsset[];
  projects: ContentProject[];
  products: MonetizationProduct[];
  alerts: AlertRule[];
  strategies: StrategyPlan[];
  allUsersAdmin: UserProfile[];

  // Auth actions
  loginGoogle: () => Promise<void>;
  logout: () => Promise<void>;
  enterLocalMode: () => void;
  exitLocalMode: () => void;

  // Mutations
  addChannel: (data: Omit<WorkspaceChannel, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateChannel: (id: string, patch: Partial<WorkspaceChannel>) => Promise<void>;
  deleteChannel: (id: string) => Promise<void>;

  saveCompetitor: (data: Omit<CompetitorChannel, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  deleteCompetitor: (id: string) => Promise<void>;

  saveTrackedVideo: (data: Omit<TrackedVideo, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  deleteTrackedVideo: (id: string) => Promise<void>;

  saveIdea: (data: Omit<SavedIdea, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateIdea: (id: string, patch: Partial<SavedIdea>) => Promise<void>;
  deleteIdea: (id: string) => Promise<void>;

  saveScript: (data: Omit<ScriptDoc, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateScript: (id: string, patch: Partial<ScriptDoc>) => Promise<void>;
  deleteScript: (id: string) => Promise<void>;

  saveThumbnail: (data: Omit<ThumbnailAsset, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  deleteThumbnail: (id: string) => Promise<void>;

  createProject: (data: Omit<ContentProject, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateProject: (id: string, patch: Partial<ContentProject>) => Promise<void>;
  moveProjectStage: (id: string, stage: KanbanStage) => Promise<void>;
  deleteProject: (id: string) => Promise<void>;

  saveProduct: (data: Omit<MonetizationProduct, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateProduct: (id: string, patch: Partial<MonetizationProduct>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;

  saveAlert: (data: Omit<AlertRule, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  updateAlert: (id: string, patch: Partial<AlertRule>) => Promise<void>;
  deleteAlert: (id: string) => Promise<void>;

  saveStrategy: (data: Omit<StrategyPlan, 'id' | 'ownerId' | 'createdAt' | 'updatedAt'>) => Promise<string>;
  deleteStrategy: (id: string) => Promise<void>;

  incrementAiCredit: (amount?: number) => Promise<void>;
  adminUpdateUserPlan: (uid: string, plan: PlanTier) => Promise<void>;
  refreshAdminUsers: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

const LOCAL_MODE_KEY = 'darkstudio_local_mode';
const LOCAL_DATA_KEY = 'darkstudio_local_v1';

interface LocalWorkspaceStore {
  channels: WorkspaceChannel[];
  competitors: CompetitorChannel[];
  trackedVideos: TrackedVideo[];
  ideas: SavedIdea[];
  scripts: ScriptDoc[];
  thumbnails: ThumbnailAsset[];
  projects: ContentProject[];
  products: MonetizationProduct[];
  alerts: AlertRule[];
  strategies: StrategyPlan[];
  aiCreditsUsed: number;
  activeChannelId: string;
}

const EMPTY_LOCAL_STORE: LocalWorkspaceStore = {
  channels: [],
  competitors: [],
  trackedVideos: [],
  ideas: [],
  scripts: [],
  thumbnails: [],
  projects: [],
  products: [],
  alerts: [],
  strategies: [],
  aiCreditsUsed: 0,
  activeChannelId: 'all',
};

function readLocalStore(): LocalWorkspaceStore {
  try {
    const raw = localStorage.getItem(LOCAL_DATA_KEY);
    if (!raw) return { ...EMPTY_LOCAL_STORE };
    const parsed = JSON.parse(raw) as Partial<LocalWorkspaceStore>;
    return {
      channels: Array.isArray(parsed.channels) ? parsed.channels : [],
      competitors: Array.isArray(parsed.competitors) ? parsed.competitors : [],
      trackedVideos: Array.isArray(parsed.trackedVideos) ? parsed.trackedVideos : [],
      ideas: Array.isArray(parsed.ideas) ? parsed.ideas : [],
      scripts: Array.isArray(parsed.scripts) ? parsed.scripts : [],
      thumbnails: Array.isArray(parsed.thumbnails) ? parsed.thumbnails : [],
      projects: Array.isArray(parsed.projects) ? parsed.projects : [],
      products: Array.isArray(parsed.products) ? parsed.products : [],
      alerts: Array.isArray(parsed.alerts) ? parsed.alerts : [],
      strategies: Array.isArray(parsed.strategies) ? parsed.strategies : [],
      aiCreditsUsed: Number(parsed.aiCreditsUsed) || 0,
      activeChannelId: typeof parsed.activeChannelId === 'string' ? parsed.activeChannelId : 'all',
    };
  } catch {
    return { ...EMPTY_LOCAL_STORE };
  }
}

function writeLocalStore(store: LocalWorkspaceStore) {
  try {
    localStorage.setItem(LOCAL_DATA_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage quota or private-mode errors
  }
}

function isLocalFlagEnabled(): boolean {
  try {
    return localStorage.getItem(LOCAL_MODE_KEY) === '1';
  } catch {
    return false;
  }
}

function buildLocalProfile(aiCreditsUsed: number, activeChannelId: string): UserProfile {
  return {
    uid: 'local',
    displayName: 'Workspace Local',
    email: 'Salvo no navegador',
    photoURL: '',
    plan: 'pro',
    activeChannelId,
    aiCreditsUsed,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
}

function formatGoogleAuthError(code: string, fallback?: string): string {
  switch (code) {
    case 'auth/unauthorized-domain':
      return 'O domínio atual ainda não está autorizado no Firebase Auth. Adicione este domínio em Authentication → Settings → Authorized domains no Firebase Console ou clique em "Acessar Agora (Workspace Local)" abaixo.';
    case 'auth/popup-blocked':
      return 'O navegador bloqueou o popup de login do Google. Libere popups para este site e tente novamente, ou entre pelo Workspace Local.';
    case 'auth/popup-closed-by-user':
      return 'A janela de login do Google foi fechada antes da conclusão. Tente novamente.';
    case 'auth/cancelled-popup-request':
      return 'Já existe uma solicitação de login aberta. Aguarde um instante e tente novamente.';
    case 'auth/network-request-failed':
      return 'Falha de rede ao conectar com o Google. Verifique sua conexão ou use o Workspace Local.';
    case 'auth/operation-not-allowed':
      return 'O provedor Google não está habilitado neste projeto Firebase. Ative Google Sign-In no Firebase Console ou use o Workspace Local.';
    default:
      return fallback
        ? `Não foi possível concluir o login com Google (${code || 'erro'}): ${fallback}`
        : 'Não foi possível concluir o login com Google. Tente novamente ou use o Workspace Local.';
  }
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authErrorCode, setAuthErrorCode] = useState<string | null>(null);
  const [isLocalMode, setIsLocalMode] = useState<boolean>(() => isLocalFlagEnabled());
  const [localHydrated, setLocalHydrated] = useState(false);
  const [serverStatus, setServerStatus] = useState<ServerStatus | null>(null);
  const [liveYoutubeVideos, setLiveYoutubeVideos] = useState<TrackedVideo[]>([]);
  const [loadingLiveYoutube, setLoadingLiveYoutube] = useState(false);
  const hasAutoSyncedYoutubeRef = useRef(false);

  const [activeModule, setActiveModule] = useState<ModuleId>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');
  const [activeChannelId, setActiveChannelIdState] = useState<string>('all');
  const [draftPayload, setDraftPayload] = useState<DraftNavigationPayload | null>(null);
  const [toast, setToast] = useState<{ type: 'success' | 'error' | 'info'; message: string } | null>(null);

  const [channels, setChannels] = useState<WorkspaceChannel[]>([]);
  const [competitors, setCompetitors] = useState<CompetitorChannel[]>([]);
  const [trackedVideos, setTrackedVideos] = useState<TrackedVideo[]>([]);
  const [ideas, setIdeas] = useState<SavedIdea[]>([]);
  const [scripts, setScripts] = useState<ScriptDoc[]>([]);
  const [thumbnails, setThumbnails] = useState<ThumbnailAsset[]>([]);
  const [projects, setProjects] = useState<ContentProject[]>([]);
  const [products, setProducts] = useState<MonetizationProduct[]>([]);
  const [alerts, setAlerts] = useState<AlertRule[]>([]);
  const [strategies, setStrategies] = useState<StrategyPlan[]>([]);
  const [allUsersAdmin, setAllUsersAdmin] = useState<UserProfile[]>([]);

  const isAdmin = useMemo(() => {
    return Boolean(user?.emailVerified && user?.email === 'marcellospropaganda@gmail.com');
  }, [user]);

  const showToast = useCallback((message: string, type: 'success' | 'error' | 'info' = 'success') => {
    setToast({ type, message });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4000);
  }, []);

  const navigateWithDraft = useCallback((mod: ModuleId, payload?: DraftNavigationPayload) => {
    if (payload) setDraftPayload(payload);
    setActiveModule(mod);
  }, []);

  const clearDraft = useCallback(() => setDraftPayload(null), []);

  const hydrateFromLocal = useCallback(() => {
    const store = readLocalStore();
    setChannels(store.channels);
    setCompetitors(store.competitors);
    setTrackedVideos(store.trackedVideos);
    setIdeas(store.ideas);
    setScripts(store.scripts);
    setThumbnails(store.thumbnails);
    setProjects(store.projects);
    setProducts(store.products);
    setAlerts(store.alerts);
    setStrategies(store.strategies);
    setActiveChannelIdState(store.activeChannelId || 'all');
    setProfile(buildLocalProfile(store.aiCreditsUsed, store.activeChannelId || 'all'));
    setLocalHydrated(true);
  }, []);

  const refreshServerStatus = useCallback(async () => {
    try {
      const st = await api.getStatus();
      setServerStatus(st);
    } catch {
      setServerStatus(null);
    }
  }, []);

  const syncLiveYoutube = useCallback(
    async (queryText = 'documentário mistérios curiosidades', period: '7d' | '30d' | '1y' = '30d') => {
      setLoadingLiveYoutube(true);
      try {
        const res = await api.searchYoutubeVideos({
          q: queryText,
          regionCode: 'BR',
          lang: 'pt',
          period,
        });
        if (res.source !== 'youtube_api_v3' || !Array.isArray(res.items)) return;
        const mapped: TrackedVideo[] = res.items.map((item: any) => {
          const calc = computeViralAndOutlier({
            views: item.views,
            publishedAt: item.publishedAt,
            channelSubscribers: item.channelSubscribers,
            channelMedianViews: item.channelMedianViews,
          });
          const opportunityScore = computeOpportunityEngineScore({
            trend: 80,
            viral: calc.viralScore,
            gap: 76,
            demand: 82,
            channelFit: 80,
            monetization: 75,
          });
          return {
            id: `yt_${item.youtubeVideoId}`,
            youtubeVideoId: item.youtubeVideoId,
            title: item.title,
            channelName: item.channelName,
            niche: 'YouTube Ao Vivo',
            country: item.country || 'BR',
            language: item.language || 'pt',
            durationSeconds: item.durationSeconds || 0,
            isShort: Boolean(item.isShort),
            publishedAt: item.publishedAt,
            views: item.views || 0,
            likes: item.likes || 0,
            comments: item.comments || 0,
            channelSubscribers: item.channelSubscribers || 0,
            channelMedianViews: item.channelMedianViews || 0,
            viewsPerHour: calc.viewsPerHour,
            viewsPerDay: calc.viewsPerDay,
            viralScore: calc.viralScore,
            outlierScore: calc.outlierScore,
            opportunityScore,
            classification: calc.videoClassification,
            thumbnailUrl: item.thumbnailUrl || '',
            dataOrigin: 'youtube_api_v3',
          };
        });
        setLiveYoutubeVideos(mapped);
      } catch {
        // Keep existing results if quota/network error occurs
      } finally {
        setLoadingLiveYoutube(false);
      }
    },
    []
  );

  // Load server integration status on mount & window focus
  useEffect(() => {
    refreshServerStatus();
    const onFocus = () => {
      refreshServerStatus();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [refreshServerStatus]);

  // Auto-sync live YouTube data once when YouTube API is connected
  useEffect(() => {
    if (serverStatus?.youtubeConfigured && !hasAutoSyncedYoutubeRef.current) {
      hasAutoSyncedYoutubeRef.current = true;
      syncLiveYoutube();
    }
  }, [serverStatus?.youtubeConfigured, syncLiveYoutube]);

  // Auth listener & user profile bootstrap
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      setUser(fbUser);
      if (!fbUser) {
        if (isLocalFlagEnabled()) {
          setIsLocalMode(true);
          hydrateFromLocal();
        } else {
          setProfile(null);
          setChannels([]);
          setCompetitors([]);
          setTrackedVideos([]);
          setIdeas([]);
          setScripts([]);
          setThumbnails([]);
          setProjects([]);
          setProducts([]);
          setAlerts([]);
          setStrategies([]);
          setLocalHydrated(false);
        }
        setAuthReady(true);
        return;
      }

      // Signed in with Google: exit local mode and sync Firestore
      try {
        localStorage.removeItem(LOCAL_MODE_KEY);
      } catch {
        // ignore
      }
      setIsLocalMode(false);
      setLocalHydrated(false);
      setAuthError(null);
      setAuthErrorCode(null);

      try {
        const userRef = doc(db, 'users', fbUser.uid);
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const initialPlan: PlanTier =
            fbUser.email === 'marcellospropaganda@gmail.com' && fbUser.emailVerified ? 'agency' : 'free';
          const newProfile = {
            uid: fbUser.uid,
            displayName: trunc(fbUser.displayName || 'Criador DarkStudio', 120),
            email: trunc(fbUser.email || '', 200),
            photoURL: trunc(fbUser.photoURL || '', 500),
            plan: initialPlan,
            activeChannelId: 'all',
            aiCreditsUsed: 0,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          setProfile({ ...newProfile, createdAt: new Date(), updatedAt: new Date() });
        } else {
          const data = snap.data() as UserProfile;
          setProfile(data);
          if (data.activeChannelId) setActiveChannelIdState(data.activeChannelId);
        }
      } catch (err: any) {
        console.error('Erro ao carregar perfil no Firestore:', err);
        setAuthError(
          err?.message || 'Autenticado no Google, mas houve um erro ao sincronizar seu perfil no Firestore.'
        );
      } finally {
        setAuthReady(true);
      }
    });
    return () => unsub();
  }, [hydrateFromLocal]);

  // Persist local workspace data automatically when in Local Mode
  useEffect(() => {
    if (!isLocalMode || user || !localHydrated) return;
    writeLocalStore({
      channels,
      competitors,
      trackedVideos,
      ideas,
      scripts,
      thumbnails,
      projects,
      products,
      alerts,
      strategies,
      aiCreditsUsed: profile?.aiCreditsUsed || 0,
      activeChannelId,
    });
  }, [
    isLocalMode,
    user,
    localHydrated,
    channels,
    competitors,
    trackedVideos,
    ideas,
    scripts,
    thumbnails,
    projects,
    products,
    alerts,
    strategies,
    profile?.aiCreditsUsed,
    activeChannelId,
  ]);

  // Real-time Firestore subscriptions (strictly gated on authReady && user)
  useEffect(() => {
    if (!authReady || !user) return;
    const uid = user.uid;

    const subscribe = <T extends { id: string }>(
      colName: string,
      setter: React.Dispatch<React.SetStateAction<T[]>>
    ) => {
      const q = query(collection(db, colName), where('ownerId', '==', uid));
      return onSnapshot(
        q,
        (snap) => {
          const rows = snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<T, 'id'>) })) as T[];
          setter(rows);
        },
        (err) => handleFirestoreError(err, OperationType.LIST, colName)
      );
    };

    const unsubs = [
      subscribe<WorkspaceChannel>('channels', setChannels),
      subscribe<CompetitorChannel>('competitors', setCompetitors),
      subscribe<TrackedVideo>('videos', setTrackedVideos),
      subscribe<SavedIdea>('ideas', setIdeas),
      subscribe<ScriptDoc>('scripts', setScripts),
      subscribe<ThumbnailAsset>('thumbnails', setThumbnails),
      subscribe<ContentProject>('projects', setProjects),
      subscribe<MonetizationProduct>('products', setProducts),
      subscribe<AlertRule>('alerts', setAlerts),
      subscribe<StrategyPlan>('strategies', setStrategies),
    ];

    const unsubProfile = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) setProfile(snap.data() as UserProfile);
      },
      (err) => handleFirestoreError(err, OperationType.GET, `users/${uid}`)
    );

    return () => {
      unsubs.forEach((u) => u());
      unsubProfile();
    };
  }, [authReady, user]);

  const setActiveChannelId = useCallback(
    (id: string) => {
      setActiveChannelIdState(id);
      if (user) {
        updateDoc(doc(db, 'users', user.uid), {
          activeChannelId: trunc(id, 128),
          updatedAt: serverTimestamp(),
        }).catch(() => {});
      }
    },
    [user]
  );

  const loginGoogle = useCallback(async () => {
    setAuthLoading(true);
    setAuthError(null);
    setAuthErrorCode(null);
    try {
      await signInWithGoogle();
      try {
        localStorage.removeItem(LOCAL_MODE_KEY);
      } catch {
        // ignore
      }
      setIsLocalMode(false);
      showToast('Sessão iniciada com Google.');
    } catch (err: any) {
      const code = typeof err?.code === 'string' ? err.code : '';
      const msg = formatGoogleAuthError(code, err?.message);
      setAuthErrorCode(code || null);
      setAuthError(msg);
      showToast(msg, 'error');
    } finally {
      setAuthLoading(false);
    }
  }, [showToast]);

  const enterLocalMode = useCallback(() => {
    try {
      localStorage.setItem(LOCAL_MODE_KEY, '1');
    } catch {
      // ignore
    }
    setAuthError(null);
    setAuthErrorCode(null);
    setIsLocalMode(true);
    hydrateFromLocal();
    showToast('Workspace Local ativado. Seus dados ficam salvos neste navegador.', 'info');
  }, [hydrateFromLocal, showToast]);

  const exitLocalMode = useCallback(() => {
    try {
      localStorage.removeItem(LOCAL_MODE_KEY);
    } catch {
      // ignore
    }
    setIsLocalMode(false);
    setLocalHydrated(false);
    setProfile(null);
    setActiveModule('dashboard');
  }, []);

  const logout = useCallback(async () => {
    if (!user && isLocalMode) {
      exitLocalMode();
      return;
    }
    await signOutUser();
    showToast('Sessão encerrada.', 'info');
  }, [user, isLocalMode, exitLocalMode, showToast]);

  const requireUid = () => {
    if (!user) throw new Error('Usuário não autenticado.');
    return user.uid;
  };

  const nowIso = () => new Date().toISOString();

  // --- CRUD Mutations ---
  const addChannel: AppContextValue['addChannel'] = async (data) => {
    const id = makeSafeId('ch');
    const payload = {
      name: trunc(data.name, 120) || 'Novo Canal',
      handle: trunc(data.handle, 80),
      niche: trunc(data.niche, 80) || 'Curiosidades',
      language: trunc(data.language, 20) || 'pt',
      country: trunc(data.country, 10) || 'BR',
      audience: trunc(data.audience, 200),
      goal: trunc(data.goal, 300),
      subscribers: Math.max(0, Number(data.subscribers) || 0),
      monthlyViews: Math.max(0, Number(data.monthlyViews) || 0),
      watchHours: Math.max(0, Number(data.watchHours) || 0),
      yppEligible: Boolean(data.yppEligible),
    };
    if (!user && isLocalMode) {
      const ts = nowIso();
      setChannels((prev) => [{ id, ownerId: 'local', ...payload, createdAt: ts, updatedAt: ts }, ...prev]);
      return id;
    }
    const uid = requireUid();
    const path = `channels/${id}`;
    try {
      await setDoc(doc(db, 'channels', id), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  };

  const updateChannel: AppContextValue['updateChannel'] = async (id, patch) => {
    const clean: Record<string, unknown> = {};
    if (patch.name !== undefined) clean.name = trunc(patch.name, 120);
    if (patch.handle !== undefined) clean.handle = trunc(patch.handle, 80);
    if (patch.niche !== undefined) clean.niche = trunc(patch.niche, 80);
    if (patch.language !== undefined) clean.language = trunc(patch.language, 20);
    if (patch.country !== undefined) clean.country = trunc(patch.country, 10);
    if (patch.audience !== undefined) clean.audience = trunc(patch.audience, 200);
    if (patch.goal !== undefined) clean.goal = trunc(patch.goal, 300);
    if (patch.subscribers !== undefined) clean.subscribers = Math.max(0, Number(patch.subscribers) || 0);
    if (patch.monthlyViews !== undefined) clean.monthlyViews = Math.max(0, Number(patch.monthlyViews) || 0);
    if (patch.watchHours !== undefined) clean.watchHours = Math.max(0, Number(patch.watchHours) || 0);
    if (patch.yppEligible !== undefined) clean.yppEligible = Boolean(patch.yppEligible);
    if (!user && isLocalMode) {
      setChannels((prev) =>
        prev.map((c) => (c.id === id ? { ...c, ...(clean as Partial<WorkspaceChannel>), updatedAt: nowIso() } : c))
      );
      return;
    }
    requireUid();
    const path = `channels/${id}`;
    try {
      await updateDoc(doc(db, 'channels', id), { ...clean, updatedAt: serverTimestamp() });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  };

  const deleteChannel = async (id: string) => {
    if (!user && isLocalMode) {
      setChannels((prev) => prev.filter((c) => c.id !== id));
      return;
    }
    requireUid();
    try {
      await deleteDoc(doc(db, 'channels', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `channels/${id}`);
    }
  };

  const saveCompetitor: AppContextValue['saveCompetitor'] = async (data) => {
    const id = makeSafeId('comp');
    const payload = {
      workspaceChannelId: trunc(data.workspaceChannelId || activeChannelId, 128),
      youtubeChannelId: trunc(data.youtubeChannelId, 128),
      name: trunc(data.name, 140) || 'Canal Concorrente',
      handle: trunc(data.handle, 100),
      niche: trunc(data.niche, 80) || 'Geral',
      country: trunc(data.country, 10) || 'BR',
      language: trunc(data.language, 20) || 'pt',
      subscribers: Math.max(0, Number(data.subscribers) || 0),
      totalViews: Math.max(0, Number(data.totalViews) || 0),
      videoCount: Math.max(0, Number(data.videoCount) || 0),
      avgViews: Math.max(0, Number(data.avgViews) || 0),
      postingFrequency: trunc(data.postingFrequency, 60),
      channelUrl: trunc(data.channelUrl, 300),
      thumbnailUrl: trunc(data.thumbnailUrl, 500),
      notes: trunc(data.notes, 1000),
      isDemo: Boolean(data.isDemo),
    };
    if (!user && isLocalMode) {
      const ts = nowIso();
      setCompetitors((prev) => [{ id, ownerId: 'local', ...payload, createdAt: ts, updatedAt: ts }, ...prev]);
      return id;
    }
    const uid = requireUid();
    try {
      await setDoc(doc(db, 'competitors', id), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `competitors/${id}`);
    }
  };

  const deleteCompetitor = async (id: string) => {
    if (!user && isLocalMode) {
      setCompetitors((prev) => prev.filter((c) => c.id !== id));
      return;
    }
    requireUid();
    try {
      await deleteDoc(doc(db, 'competitors', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `competitors/${id}`);
    }
  };

  const saveTrackedVideo: AppContextValue['saveTrackedVideo'] = async (data) => {
    const id = makeSafeId('vid');
    const payload = {
      workspaceChannelId: trunc(data.workspaceChannelId || activeChannelId, 128),
      youtubeVideoId: trunc(data.youtubeVideoId, 64),
      title: trunc(data.title, 220) || 'Vídeo sem título',
      channelName: trunc(data.channelName, 140) || 'Canal',
      niche: trunc(data.niche, 80) || 'Geral',
      country: trunc(data.country || 'BR', 10),
      language: trunc(data.language || 'pt', 20),
      durationSeconds: Math.max(0, Number(data.durationSeconds) || 0),
      isShort: Boolean(data.isShort),
      publishedAt: trunc(data.publishedAt || new Date().toISOString(), 64),
      views: Math.max(0, Number(data.views) || 0),
      likes: Math.max(0, Number(data.likes) || 0),
      comments: Math.max(0, Number(data.comments) || 0),
      channelSubscribers: Math.max(0, Number(data.channelSubscribers) || 0),
      channelMedianViews: Math.max(0, Number(data.channelMedianViews) || 0),
      viewsPerHour: Math.max(0, Number(data.viewsPerHour) || 0),
      viewsPerDay: Math.max(0, Number(data.viewsPerDay) || 0),
      viralScore: Math.min(100, Math.max(0, Number(data.viralScore) || 0)),
      outlierScore: Math.max(0, Number(data.outlierScore) || 0),
      opportunityScore: Math.min(100, Math.max(0, Number(data.opportunityScore) || 0)),
      classification: (trunc(data.classification, 60) || 'Em crescimento') as TrackedVideo['classification'],
      thumbnailUrl: trunc(data.thumbnailUrl, 500),
      dataOrigin: data.dataOrigin || ('manual_entry' as const),
    };
    if (!user && isLocalMode) {
      const ts = nowIso();
      setTrackedVideos((prev) => [{ id, ownerId: 'local', ...payload, createdAt: ts, updatedAt: ts }, ...prev]);
      return id;
    }
    const uid = requireUid();
    try {
      await setDoc(doc(db, 'videos', id), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `videos/${id}`);
    }
  };

  const deleteTrackedVideo = async (id: string) => {
    if (!user && isLocalMode) {
      setTrackedVideos((prev) => prev.filter((v) => v.id !== id));
      return;
    }
    requireUid();
    try {
      await deleteDoc(doc(db, 'videos', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `videos/${id}`);
    }
  };

  const saveIdea: AppContextValue['saveIdea'] = async (data) => {
    const id = makeSafeId('idea');
    const payload = {
      workspaceChannelId: trunc(data.workspaceChannelId || activeChannelId, 128),
      title: trunc(data.title, 220) || 'Nova ideia',
      niche: trunc(data.niche, 80) || 'Geral',
      language: trunc(data.language, 20) || 'pt',
      format: trunc(data.format, 80),
      hook: trunc(data.hook, 600),
      structure: trunc(data.structure, 2000),
      seoDescription: trunc(data.seoDescription, 2000),
      thumbnailConcept: trunc(data.thumbnailConcept, 600),
      alternativeTitles: (data.alternativeTitles || []).slice(0, 15).map((s) => trunc(s, 200)),
      keywords: (data.keywords || []).slice(0, 30).map((s) => trunc(s, 100)),
      hashtags: (data.hashtags || []).slice(0, 20).map((s) => trunc(s, 80)),
      potentialNotes: trunc(data.potentialNotes, 2000),
      status: data.status || ('saved' as const),
    };
    if (!user && isLocalMode) {
      const ts = nowIso();
      setIdeas((prev) => [{ id, ownerId: 'local', ...payload, createdAt: ts, updatedAt: ts }, ...prev]);
      return id;
    }
    const uid = requireUid();
    try {
      await setDoc(doc(db, 'ideas', id), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `ideas/${id}`);
    }
  };

  const updateIdea: AppContextValue['updateIdea'] = async (id, patch) => {
    const clean: Record<string, unknown> = {};
    if (patch.title !== undefined) clean.title = trunc(patch.title, 220);
    if (patch.status !== undefined) clean.status = patch.status;
    if (patch.potentialNotes !== undefined) clean.potentialNotes = trunc(patch.potentialNotes, 2000);
    if (!user && isLocalMode) {
      setIdeas((prev) =>
        prev.map((i) => (i.id === id ? { ...i, ...(clean as Partial<SavedIdea>), updatedAt: nowIso() } : i))
      );
      return;
    }
    requireUid();
    try {
      await updateDoc(doc(db, 'ideas', id), { ...clean, updatedAt: serverTimestamp() });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `ideas/${id}`);
    }
  };

  const deleteIdea = async (id: string) => {
    if (!user && isLocalMode) {
      setIdeas((prev) => prev.filter((i) => i.id !== id));
      return;
    }
    requireUid();
    try {
      await deleteDoc(doc(db, 'ideas', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `ideas/${id}`);
    }
  };

  const saveScript: AppContextValue['saveScript'] = async (data) => {
    const id = makeSafeId('scr');
    const payload = {
      workspaceChannelId: trunc(data.workspaceChannelId || activeChannelId, 128),
      title: trunc(data.title, 220) || 'Roteiro sem título',
      niche: trunc(data.niche, 80) || 'Geral',
      language: trunc(data.language, 20) || 'pt',
      audience: trunc(data.audience, 200),
      targetMinutes: Math.min(180, Math.max(1, Number(data.targetMinutes) || 10)),
      style: trunc(data.style, 80),
      tone: trunc(data.tone, 80),
      videoType: trunc(data.videoType, 80),
      fullText: (data.fullText || '').slice(0, 40000),
      wordCount: Math.max(0, Number(data.wordCount) || 0),
      estimatedMinutes: Math.max(0, Number(data.estimatedMinutes) || 0),
      version: Math.max(1, Number(data.version) || 1),
    };
    if (!user && isLocalMode) {
      const ts = nowIso();
      setScripts((prev) => [{ id, ownerId: 'local', ...payload, createdAt: ts, updatedAt: ts }, ...prev]);
      return id;
    }
    const uid = requireUid();
    try {
      await setDoc(doc(db, 'scripts', id), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `scripts/${id}`);
    }
  };

  const updateScript: AppContextValue['updateScript'] = async (id, patch) => {
    const clean: Record<string, unknown> = {};
    if (patch.title !== undefined) clean.title = trunc(patch.title, 220);
    if (patch.fullText !== undefined) clean.fullText = patch.fullText.slice(0, 40000);
    if (patch.wordCount !== undefined) clean.wordCount = Math.max(0, Number(patch.wordCount) || 0);
    if (patch.estimatedMinutes !== undefined) clean.estimatedMinutes = Math.max(0, Number(patch.estimatedMinutes) || 0);
    if (patch.version !== undefined) clean.version = Math.max(1, Number(patch.version) || 1);
    if (!user && isLocalMode) {
      setScripts((prev) =>
        prev.map((s) => (s.id === id ? { ...s, ...(clean as Partial<ScriptDoc>), updatedAt: nowIso() } : s))
      );
      return;
    }
    requireUid();
    try {
      await updateDoc(doc(db, 'scripts', id), { ...clean, updatedAt: serverTimestamp() });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `scripts/${id}`);
    }
  };

  const deleteScript = async (id: string) => {
    if (!user && isLocalMode) {
      setScripts((prev) => prev.filter((s) => s.id !== id));
      return;
    }
    requireUid();
    try {
      await deleteDoc(doc(db, 'scripts', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `scripts/${id}`);
    }
  };

  const saveThumbnail: AppContextValue['saveThumbnail'] = async (data) => {
    const id = makeSafeId('thb');
    const payload = {
      workspaceChannelId: trunc(data.workspaceChannelId || activeChannelId, 128),
      title: trunc(data.title, 160) || 'Thumbnail sem título',
      headlineText: trunc(data.headlineText, 120),
      subText: trunc(data.subText, 120),
      backgroundUrl: trunc(data.backgroundUrl, 1000) || '/src/assets/images/thumb_blackout_survival_1796243451699.jpg',
      prompt: trunc(data.prompt, 1200),
      textColor: trunc(data.textColor || '#FFFFFF', 32),
      accentColor: trunc(data.accentColor || '#F97316', 32),
      fontFamily: trunc(data.fontFamily || 'Plus Jakarta Sans', 64),
      notes: trunc(data.notes, 800),
    };
    if (!user && isLocalMode) {
      const ts = nowIso();
      setThumbnails((prev) => [{ id, ownerId: 'local', ...payload, createdAt: ts, updatedAt: ts }, ...prev]);
      return id;
    }
    const uid = requireUid();
    try {
      await setDoc(doc(db, 'thumbnails', id), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `thumbnails/${id}`);
    }
  };

  const deleteThumbnail = async (id: string) => {
    if (!user && isLocalMode) {
      setThumbnails((prev) => prev.filter((t) => t.id !== id));
      return;
    }
    requireUid();
    try {
      await deleteDoc(doc(db, 'thumbnails', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `thumbnails/${id}`);
    }
  };

  const createProject: AppContextValue['createProject'] = async (data) => {
    const id = makeSafeId('prj');
    const payload = {
      workspaceChannelId: trunc(data.workspaceChannelId || activeChannelId, 128),
      title: trunc(data.title, 220) || 'Novo projeto de vídeo',
      channelName: trunc(data.channelName, 140),
      niche: trunc(data.niche, 80) || 'Geral',
      stage: data.stage || ('ideias' as KanbanStage),
      dueDate: trunc(data.dueDate, 40),
      assignee: trunc(data.assignee || user?.displayName || 'Equipe', 120),
      scriptId: trunc(data.scriptId, 128),
      thumbnailUrl: trunc(data.thumbnailUrl, 500),
      notes: trunc(data.notes, 2000),
    };
    if (!user && isLocalMode) {
      const ts = nowIso();
      setProjects((prev) => [{ id, ownerId: 'local', ...payload, createdAt: ts, updatedAt: ts }, ...prev]);
      return id;
    }
    const uid = requireUid();
    try {
      await setDoc(doc(db, 'projects', id), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `projects/${id}`);
    }
  };

  const updateProject: AppContextValue['updateProject'] = async (id, patch) => {
    const clean: Record<string, unknown> = {};
    if (patch.title !== undefined) clean.title = trunc(patch.title, 220);
    if (patch.stage !== undefined) clean.stage = patch.stage;
    if (patch.dueDate !== undefined) clean.dueDate = trunc(patch.dueDate, 40);
    if (patch.assignee !== undefined) clean.assignee = trunc(patch.assignee, 120);
    if (patch.notes !== undefined) clean.notes = trunc(patch.notes, 2000);
    if (patch.thumbnailUrl !== undefined) clean.thumbnailUrl = trunc(patch.thumbnailUrl, 500);
    if (!user && isLocalMode) {
      setProjects((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...(clean as Partial<ContentProject>), updatedAt: nowIso() } : p))
      );
      return;
    }
    requireUid();
    try {
      await updateDoc(doc(db, 'projects', id), { ...clean, updatedAt: serverTimestamp() });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `projects/${id}`);
    }
  };

  const moveProjectStage = async (id: string, stage: KanbanStage) => {
    await updateProject(id, { stage });
  };

  const deleteProject = async (id: string) => {
    if (!user && isLocalMode) {
      setProjects((prev) => prev.filter((p) => p.id !== id));
      return;
    }
    requireUid();
    try {
      await deleteDoc(doc(db, 'projects', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `projects/${id}`);
    }
  };

  const saveProduct: AppContextValue['saveProduct'] = async (data) => {
    const id = makeSafeId('prd');
    const payload = {
      workspaceChannelId: trunc(data.workspaceChannelId || activeChannelId, 128),
      kind: data.kind || ('digital' as const),
      name: trunc(data.name, 160) || 'Produto',
      category: trunc(data.category, 80) || 'E-book',
      price: Math.max(0, Number(data.price) || 0),
      checkoutUrl: trunc(data.checkoutUrl, 500),
      description: trunc(data.description, 1500),
      clicks: Math.max(0, Number(data.clicks) || 0),
      conversions: Math.max(0, Number(data.conversions) || 0),
      revenueReported: Math.max(0, Number(data.revenueReported) || 0),
    };
    if (!user && isLocalMode) {
      const ts = nowIso();
      setProducts((prev) => [{ id, ownerId: 'local', ...payload, createdAt: ts, updatedAt: ts }, ...prev]);
      return id;
    }
    const uid = requireUid();
    try {
      await setDoc(doc(db, 'products', id), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `products/${id}`);
    }
  };

  const updateProduct: AppContextValue['updateProduct'] = async (id, patch) => {
    const clean: Record<string, unknown> = {};
    if (patch.clicks !== undefined) clean.clicks = Math.max(0, Number(patch.clicks) || 0);
    if (patch.conversions !== undefined) clean.conversions = Math.max(0, Number(patch.conversions) || 0);
    if (patch.revenueReported !== undefined) clean.revenueReported = Math.max(0, Number(patch.revenueReported) || 0);
    if (patch.price !== undefined) clean.price = Math.max(0, Number(patch.price) || 0);
    if (!user && isLocalMode) {
      setProducts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, ...(clean as Partial<MonetizationProduct>), updatedAt: nowIso() } : p))
      );
      return;
    }
    requireUid();
    try {
      await updateDoc(doc(db, 'products', id), { ...clean, updatedAt: serverTimestamp() });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `products/${id}`);
    }
  };

  const deleteProduct = async (id: string) => {
    if (!user && isLocalMode) {
      setProducts((prev) => prev.filter((p) => p.id !== id));
      return;
    }
    requireUid();
    try {
      await deleteDoc(doc(db, 'products', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `products/${id}`);
    }
  };

  const saveAlert: AppContextValue['saveAlert'] = async (data) => {
    const id = makeSafeId('alr');
    const payload = {
      channelName: trunc(data.channelName, 140) || 'Canal Monitorado',
      triggerType: data.triggerType || ('new_video' as const),
      threshold: trunc(data.threshold, 120),
      frequency: data.frequency || ('daily' as const),
      message: trunc(data.message, 400),
      read: Boolean(data.read),
      active: data.active !== false,
    };
    if (!user && isLocalMode) {
      const ts = nowIso();
      setAlerts((prev) => [{ id, ownerId: 'local', ...payload, createdAt: ts, updatedAt: ts }, ...prev]);
      return id;
    }
    const uid = requireUid();
    try {
      await setDoc(doc(db, 'alerts', id), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `alerts/${id}`);
    }
  };

  const updateAlert: AppContextValue['updateAlert'] = async (id, patch) => {
    const clean: Record<string, unknown> = {};
    if (patch.read !== undefined) clean.read = Boolean(patch.read);
    if (patch.active !== undefined) clean.active = Boolean(patch.active);
    if (patch.frequency !== undefined) clean.frequency = patch.frequency;
    if (!user && isLocalMode) {
      setAlerts((prev) =>
        prev.map((a) => (a.id === id ? { ...a, ...(clean as Partial<AlertRule>), updatedAt: nowIso() } : a))
      );
      return;
    }
    requireUid();
    try {
      await updateDoc(doc(db, 'alerts', id), { ...clean, updatedAt: serverTimestamp() });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `alerts/${id}`);
    }
  };

  const deleteAlert = async (id: string) => {
    if (!user && isLocalMode) {
      setAlerts((prev) => prev.filter((a) => a.id !== id));
      return;
    }
    requireUid();
    try {
      await deleteDoc(doc(db, 'alerts', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `alerts/${id}`);
    }
  };

  const saveStrategy: AppContextValue['saveStrategy'] = async (data) => {
    const id = makeSafeId('str');
    const payload = {
      workspaceChannelId: trunc(data.workspaceChannelId || activeChannelId, 128),
      title: trunc(data.title, 200) || 'Plano Estratégico 30 Dias',
      goal: trunc(data.goal, 300),
      summary: (data.summary || '').slice(0, 8000),
    };
    if (!user && isLocalMode) {
      const ts = nowIso();
      setStrategies((prev) => [{ id, ownerId: 'local', ...payload, createdAt: ts, updatedAt: ts }, ...prev]);
      return id;
    }
    const uid = requireUid();
    try {
      await setDoc(doc(db, 'strategies', id), {
        ownerId: uid,
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `strategies/${id}`);
    }
  };

  const deleteStrategy = async (id: string) => {
    if (!user && isLocalMode) {
      setStrategies((prev) => prev.filter((s) => s.id !== id));
      return;
    }
    requireUid();
    try {
      await deleteDoc(doc(db, 'strategies', id));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `strategies/${id}`);
    }
  };

  const incrementAiCredit = async (amount = 1) => {
    if (!user && isLocalMode) {
      setProfile((prev) => (prev ? { ...prev, aiCreditsUsed: (prev.aiCreditsUsed || 0) + amount } : prev));
      return;
    }
    if (!user || !profile) return;
    try {
      await updateDoc(doc(db, 'users', user.uid), {
        aiCreditsUsed: (profile.aiCreditsUsed || 0) + amount,
        updatedAt: serverTimestamp(),
      });
    } catch {
      // non-fatal credit metric update
    }
  };

  const refreshAdminUsers = useCallback(async () => {
    if (!isAdmin) return;
    try {
      const snap = await getDocs(collection(db, 'users'));
      setAllUsersAdmin(snap.docs.map((d) => d.data() as UserProfile));
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, 'users');
    }
  }, [isAdmin]);

  const adminUpdateUserPlan = async (uid: string, plan: PlanTier) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'users', uid), {
        plan,
        updatedAt: serverTimestamp(),
      });
      await refreshAdminUsers();
      showToast(`Plano atualizado para ${plan.toUpperCase()}.`);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
    }
  };

  const value: AppContextValue = {
    user,
    profile,
    authReady,
    authLoading,
    authError,
    authErrorCode,
    isLocalMode,
    isAdmin,
    serverStatus,
    refreshServerStatus,
    liveYoutubeVideos,
    loadingLiveYoutube,
    syncLiveYoutube,
    activeModule,
    setActiveModule,
    globalSearch,
    setGlobalSearch,
    activeChannelId,
    setActiveChannelId,
    draftPayload,
    navigateWithDraft,
    clearDraft,
    toast,
    showToast,
    channels,
    competitors,
    trackedVideos,
    ideas,
    scripts,
    thumbnails,
    projects,
    products,
    alerts,
    strategies,
    allUsersAdmin,
    loginGoogle,
    logout,
    enterLocalMode,
    exitLocalMode,
    addChannel,
    updateChannel,
    deleteChannel,
    saveCompetitor,
    deleteCompetitor,
    saveTrackedVideo,
    deleteTrackedVideo,
    saveIdea,
    updateIdea,
    deleteIdea,
    saveScript,
    updateScript,
    deleteScript,
    saveThumbnail,
    deleteThumbnail,
    createProject,
    updateProject,
    moveProjectStage,
    deleteProject,
    saveProduct,
    updateProduct,
    deleteProduct,
    saveAlert,
    updateAlert,
    deleteAlert,
    saveStrategy,
    deleteStrategy,
    incrementAiCredit,
    adminUpdateUserPlan,
    refreshAdminUsers,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider');
  return ctx;
}
