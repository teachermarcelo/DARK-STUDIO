export type ModuleId =
  | 'dashboard'
  | 'opportunities'
  | 'viral-radar'
  | 'channel-radar'
  | 'channel-spy'
  | 'niche-finder'
  | 'idea-generator'
  | 'script-studio'
  | 'thumbnail-lab'
  | 'seo-lab'
  | 'content-factory'
  | 'video-studio'
  | 'strategist'
  | 'analytics'
  | 'monetization'
  | 'channels'
  | 'alerts'
  | 'admin';

export type PlanTier = 'free' | 'starter' | 'pro' | 'agency';

export type KanbanStage =
  | 'ideias'
  | 'pesquisa'
  | 'roteiro'
  | 'narracao'
  | 'imagens'
  | 'edicao'
  | 'revisao'
  | 'agendado'
  | 'publicado';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string;
  plan: PlanTier;
  activeChannelId?: string;
  aiCreditsUsed: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface WorkspaceChannel {
  id: string;
  ownerId: string;
  name: string;
  handle?: string;
  niche: string;
  language: string;
  country: string;
  audience?: string;
  goal?: string;
  subscribers: number;
  monthlyViews: number;
  watchHours: number;
  yppEligible: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CompetitorChannel {
  id: string;
  ownerId?: string;
  workspaceChannelId?: string;
  youtubeChannelId?: string;
  name: string;
  handle?: string;
  niche: string;
  country: string;
  language: string;
  subscribers: number;
  totalViews: number;
  videoCount: number;
  avgViews: number;
  postingFrequency?: string;
  channelUrl?: string;
  thumbnailUrl?: string;
  notes?: string;
  publishedAt?: string;
  recentGrowthPct?: number;
  isDemo: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TrackedVideo {
  id: string;
  ownerId?: string;
  workspaceChannelId?: string;
  youtubeVideoId?: string;
  title: string;
  channelName: string;
  niche: string;
  country?: string;
  language?: string;
  durationSeconds?: number;
  isShort?: boolean;
  publishedAt?: string;
  views: number;
  likes?: number;
  comments?: number;
  channelSubscribers?: number;
  channelMedianViews?: number;
  viewsPerHour?: number;
  viewsPerDay?: number;
  viralScore: number;
  outlierScore: number;
  opportunityScore: number;
  classification: string;
  thumbnailUrl?: string;
  dataOrigin: 'youtube_api_v3' | 'manual_entry' | 'demo_dataset';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedIdea {
  id: string;
  ownerId: string;
  workspaceChannelId?: string;
  title: string;
  niche: string;
  language: string;
  format?: string;
  hook?: string;
  structure?: string;
  seoDescription?: string;
  thumbnailConcept?: string;
  alternativeTitles?: string[];
  keywords?: string[];
  hashtags?: string[];
  potentialNotes?: string;
  status: 'saved' | 'in_script' | 'in_production' | 'archived';
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ScriptDoc {
  id: string;
  ownerId: string;
  workspaceChannelId?: string;
  title: string;
  niche: string;
  language: string;
  audience?: string;
  targetMinutes?: number;
  style?: string;
  tone?: string;
  videoType?: string;
  fullText: string;
  wordCount: number;
  estimatedMinutes: number;
  version: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ThumbnailAsset {
  id: string;
  ownerId: string;
  workspaceChannelId?: string;
  title: string;
  headlineText: string;
  subText?: string;
  backgroundUrl: string;
  prompt?: string;
  textColor?: string;
  accentColor?: string;
  fontFamily?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ContentProject {
  id: string;
  ownerId: string;
  workspaceChannelId?: string;
  title: string;
  channelName?: string;
  niche: string;
  stage: KanbanStage;
  dueDate?: string;
  assignee?: string;
  scriptId?: string;
  thumbnailUrl?: string;
  notes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface MonetizationProduct {
  id: string;
  ownerId: string;
  workspaceChannelId?: string;
  kind: 'digital' | 'affiliate';
  name: string;
  category: string;
  price: number;
  checkoutUrl?: string;
  description?: string;
  clicks: number;
  conversions: number;
  revenueReported: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AlertRule {
  id: string;
  ownerId: string;
  channelName: string;
  triggerType: 'new_video' | 'topic_surge' | 'viral_spike' | 'cadence_change';
  threshold?: string;
  frequency: 'realtime' | 'daily' | 'weekly';
  message?: string;
  read: boolean;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StrategyPlan {
  id: string;
  ownerId: string;
  workspaceChannelId?: string;
  title: string;
  goal: string;
  summary: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface NicheIntelligenceItem {
  id: string;
  name: string;
  subNiches: string[];
  volumeVideos: number;
  relevantChannels: number;
  competitionLevel: 'Baixa' | 'Média' | 'Alta';
  trendScore: number; // 0..1
  outlierFrequency: number; // 0..1
  competitiveOpportunity: number; // 0..1 (higher = less saturated)
  observedDemand: number; // 0..1
  monetizationPotential: number; // 0..1 qualitative
  productionDifficulty: 'Baixa' | 'Média' | 'Alta';
  digitalProductIdeas: string[];
  languagesStrong: string[];
  isDemo: boolean;
}
