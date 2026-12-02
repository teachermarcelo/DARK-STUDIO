import { NicheIntelligenceItem } from '../types/domain';

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(1, value));
}

export interface ViralScoreInput {
  views: number;
  publishedAt: string;
  channelSubscribers: number;
  channelMedianViews: number;
  previousSnapshotViews?: number;
  snapshotHoursDelta?: number;
}

export interface ViralScoreResult {
  viralScore: number; // 0..100
  band: string;
  videoClassification: 'Em crescimento' | 'Alto desempenho' | 'Tendência emergente' | 'Vídeo consolidado';
  viewsPerHour: number;
  viewsPerDay: number;
  outlierScore: number;
  outlierBand: string;
  components: {
    V: number; // Normalized velocity
    R: number; // Relative to channel size
    A: number; // Acceleration
    P: number; // Performance vs channel history (median)
    N: number; // Recency factor
  };
}

/**
 * DARK INTELLIGENCE ENGINE — Fórmula oficial do Viral Score:
 * VS = 100 * (0.30*V + 0.25*R + 0.20*A + 0.15*P + 0.10*N)
 * E Outlier Score:
 * OS = V_video / Mediana das views comparáveis
 */
export function computeViralAndOutlier(input: ViralScoreInput): ViralScoreResult {
  const nowMs = Date.now();
  const pubMs = new Date(input.publishedAt).getTime();
  const ageHours = Math.max((nowMs - (Number.isFinite(pubMs) ? pubMs : nowMs - 86400_000)) / 3600_000, 1);
  const ageDays = ageHours / 24;

  const views = Math.max(input.views || 0, 0);
  const subs = Math.max(input.channelSubscribers || 1000, 100);
  const median = Math.max(input.channelMedianViews || 1000, 100);

  const viewsPerHour = Math.round(views / ageHours);
  const viewsPerDay = Math.round(views / Math.max(ageDays, 0.1));

  // Outlier Score = Views / Channel Median
  const outlierScore = Number((views / median).toFixed(2));

  // Normalized dimensions [0, 1] using log curves for realistic YouTube scale
  // V: velocity (views/day normalized against 50,000/day benchmark)
  const V = clamp01(Math.log10(viewsPerDay + 1) / Math.log10(50000 + 1));

  // R: relative performance vs channel subscriber size (views / subs ratio, capped at 5x)
  const viewsToSubs = views / subs;
  const R = clamp01(Math.log10(viewsToSubs * 10 + 1) / Math.log10(51));

  // A: growth acceleration (if snapshot exists, compare recent slope vs lifetime slope; else derive from age-weighted velocity)
  let A = 0.5;
  if (input.previousSnapshotViews !== undefined && input.snapshotHoursDelta && input.snapshotHoursDelta > 0) {
    const recentVph = Math.max(views - input.previousSnapshotViews, 0) / input.snapshotHoursDelta;
    A = clamp01(recentVph / Math.max(viewsPerHour * 1.8, 1));
  } else {
    // High views on very young video indicates strong acceleration
    A = clamp01((V * 0.65) + (ageDays <= 7 ? 0.35 : ageDays <= 30 ? 0.2 : 0.05));
  }

  // P: performance vs historical median (Outlier Score normalized against 10x)
  const P = clamp01(Math.log10(outlierScore + 1) / Math.log10(11));

  // N: recency factor (peaks <= 3 days, decays smoothly over 365 days)
  const N = clamp01(1 - Math.log10(ageDays + 1) / Math.log10(366));

  const viralScore = Math.round(100 * (0.3 * V + 0.25 * R + 0.2 * A + 0.15 * P + 0.1 * N));

  let band = 'Baixa oportunidade';
  if (viralScore >= 85) band = 'Oportunidade excepcional';
  else if (viralScore >= 70) band = 'Alta oportunidade';
  else if (viralScore >= 50) band = 'Boa oportunidade';
  else if (viralScore >= 30) band = 'Oportunidade moderada';

  let outlierBand = 'Desempenho normal';
  if (outlierScore > 10) outlierBand = 'Outlier excepcional';
  else if (outlierScore >= 5) outlierBand = 'Grande destaque';
  else if (outlierScore >= 2) outlierBand = 'Destaque';
  else if (outlierScore > 1) outlierBand = 'Acima da média';

  let videoClassification: ViralScoreResult['videoClassification'] = 'Vídeo consolidado';
  if (ageDays <= 14 && outlierScore >= 3) videoClassification = 'Tendência emergente';
  else if (ageDays <= 30 && viewsPerDay >= 5000) videoClassification = 'Em crescimento';
  else if (outlierScore >= 2 || viralScore >= 70) videoClassification = 'Alto desempenho';

  return {
    viralScore,
    band,
    videoClassification,
    viewsPerHour,
    viewsPerDay,
    outlierScore,
    outlierBand,
    components: {
      V: Number(V.toFixed(2)),
      R: Number(R.toFixed(2)),
      A: Number(A.toFixed(2)),
      P: Number(P.toFixed(2)),
      N: Number(N.toFixed(2)),
    },
  };
}

/**
 * Trend Velocity: TV = (Mt - Mt-1) / max(Mt-1, epsilon)
 */
export function computeTrendVelocity(currentVolume: number, previousVolume: number, epsilon = 1): number {
  const denom = Math.max(previousVolume, epsilon);
  return Number((((currentVolume - previousVolume) / denom) * 100).toFixed(1));
}

/**
 * Niche Opportunity Score:
 * NOS = 100 * (0.25*T + 0.25*O + 0.20*C + 0.15*D + 0.15*M)
 */
export function computeNicheOpportunityScore(item: NicheIntelligenceItem): number {
  const score =
    100 *
    (0.25 * clamp01(item.trendScore) +
      0.25 * clamp01(item.outlierFrequency) +
      0.2 * clamp01(item.competitiveOpportunity) +
      0.15 * clamp01(item.observedDemand) +
      0.15 * clamp01(item.monetizationPotential));
  return Math.round(score);
}

export interface OpportunityScoreInput {
  trend: number; // 0..100
  viral: number; // 0..100
  gap: number; // 0..100
  demand: number; // 0..100
  channelFit: number; // 0..100
  monetization: number; // 0..100
}

/**
 * Opportunity Engine Score:
 * OS = 100 * (0.20*T + 0.20*V + 0.20*G + 0.15*D + 0.15*F + 0.10*M)
 */
export function computeOpportunityEngineScore(input: OpportunityScoreInput): number {
  return Math.round(
    0.2 * input.trend +
      0.2 * input.viral +
      0.2 * input.gap +
      0.15 * input.demand +
      0.15 * input.channelFit +
      0.1 * input.monetization
  );
}

export type TitlePattern = 'Curiosidade' | 'Alerta' | 'Hipótese' | 'Lista' | 'Comparação' | 'Pergunta' | 'Narrativa';

export function classifyTitleStructure(title: string): TitlePattern {
  const t = title.toLowerCase();
  if (/\b(nunca|pare|cuidado|erro|perigo|alerta|proibido|evite)\b/.test(t)) return 'Alerta';
  if (/\b(e se|o que acontece|o que aconteceria|se o mundo|por 30 dias|sem energia)\b/.test(t)) return 'Hipótese';
  if (/^\d+\s|\b\d+\s+(coisas|erros|itens|segredos|fatos|razões|dicas|lugares|maneiras)\b/.test(t)) return 'Lista';
  if (/\b(vs\.?|versus|melhores|piores|comparado|diferença)\b/.test(t)) return 'Comparação';
  if (t.includes('?')) return 'Pergunta';
  if (/\b(segredo|ninguém|você não sabia|oculto|mistério|revelado|verdade)\b/.test(t)) return 'Curiosidade';
  return 'Narrativa';
}

export interface ExplainableSeoScore {
  total: number;
  checks: Array<{ label: string; passed: boolean; points: number; maxPoints: number; reason: string }>;
}

export function computeExplainableSeoScore(title: string, description: string, tags: string): ExplainableSeoScore {
  const cleanTitle = title.trim();
  const cleanDesc = description.trim();
  const tagList = tags
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const checks = [
    {
      label: 'Comprimento ideal do título (35–68 caracteres)',
      passed: cleanTitle.length >= 35 && cleanTitle.length <= 68,
      points: cleanTitle.length >= 35 && cleanTitle.length <= 68 ? 20 : cleanTitle.length >= 20 ? 10 : 0,
      maxPoints: 20,
      reason: `Atual: ${cleanTitle.length} caracteres. Evita corte em dispositivos móveis e entrega contexto completo.`,
    },
    {
      label: 'Estrutura de curiosidade, número ou pergunta no título',
      passed: /\d|\?|como|por que|segredo|erro|nunca|e se/i.test(cleanTitle),
      points: /\d|\?|como|por que|segredo|erro|nunca|e se/i.test(cleanTitle) ? 15 : 5,
      maxPoints: 15,
      reason: `Estrutura detectada: ${classifyTitleStructure(cleanTitle)}.`,
    },
    {
      label: 'Descrição rica com contexto nas primeiras linhas (>= 220 caracteres)',
      passed: cleanDesc.length >= 220,
      points: cleanDesc.length >= 220 ? 20 : cleanDesc.length >= 80 ? 10 : 0,
      maxPoints: 20,
      reason: `Atual: ${cleanDesc.length} caracteres. Os primeiros 150 caracteres aparecem nos resultados de busca.`,
    },
    {
      label: 'Capítulos com timestamps (00:00) na descrição',
      passed: /00:00/.test(cleanDesc),
      points: /00:00/.test(cleanDesc) ? 15 : 0,
      maxPoints: 15,
      reason: 'Capítulos melhoram a navegação do espectador e indexação de trechos-chave.',
    },
    {
      label: 'Conjunto equilibrado de tags/palavras-chave (5–15 termos)',
      passed: tagList.length >= 5 && tagList.length <= 15,
      points: tagList.length >= 5 && tagList.length <= 15 ? 15 : tagList.length > 0 ? 8 : 0,
      maxPoints: 15,
      reason: `Atual: ${tagList.length} tags informadas.`,
    },
    {
      label: 'Correspondência de palavra-chave principal entre título e descrição',
      passed:
        tagList.length > 0 &&
        cleanTitle.toLowerCase().includes(tagList[0].toLowerCase()) &&
        cleanDesc.toLowerCase().includes(tagList[0].toLowerCase()),
      points:
        tagList.length > 0 &&
        cleanTitle.toLowerCase().includes(tagList[0].toLowerCase()) &&
        cleanDesc.toLowerCase().includes(tagList[0].toLowerCase())
          ? 15
          : 5,
      maxPoints: 15,
      reason: tagList[0] ? `Termo foco verificado: "${tagList[0]}".` : 'Defina a primeira tag como palavra-chave principal.',
    },
  ];

  const total = checks.reduce((sum, c) => sum + c.points, 0);
  return { total, checks };
}

export function formatCompactNumber(num: number): string {
  if (!Number.isFinite(num)) return '0';
  if (num >= 1_000_000) return `${(num / 1_000_000).toFixed(1)}M`;
  if (num >= 1_000) return `${(num / 1_000).toFixed(1)}K`;
  return String(Math.round(num));
}

export function formatDuration(seconds?: number): string {
  if (!seconds || seconds <= 0) return '--:--';
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = seconds % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}
