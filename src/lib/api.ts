export interface ServerStatus {
  ok: boolean;
  geminiConfigured: boolean;
  youtubeConfigured: boolean;
  serverTime: string;
}

async function apiRequest<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json', ...(options?.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || `Falha na requisição (${res.status}).`);
  }
  return data as T;
}

export const api = {
  getStatus: () => apiRequest<ServerStatus>('/api/status'),

  searchYoutubeVideos: (params: { q: string; regionCode: string; lang: string; period: string; maxResults?: number }) => {
    const usp = new URLSearchParams({
      q: params.q,
      regionCode: params.regionCode,
      lang: params.lang,
      period: params.period,
      maxResults: String(params.maxResults || 12),
    });
    return apiRequest<{ source: string; message?: string; fetchedAt?: string; items: any[] }>(`/api/youtube/videos?${usp}`);
  },

  searchYoutubeChannels: (params: { q: string; regionCode: string; lang: string }) => {
    const usp = new URLSearchParams(params);
    return apiRequest<{ source: string; message?: string; fetchedAt?: string; items: any[] }>(`/api/youtube/channels?${usp}`);
  },

  fetchYoutubeComments: (videoId: string) =>
    apiRequest<{ source: string; message?: string; comments: string[] }>(`/api/youtube/comments?videoId=${encodeURIComponent(videoId)}`),

  generateIdeas: (payload: {
    niche: string;
    audience: string;
    language: string;
    channelType: string;
    format: string;
    count: number;
  }) =>
    apiRequest<{
      ideas: Array<{
        title: string;
        alternativeTitles: string[];
        hook: string;
        structure: string;
        seoDescription: string;
        keywords: string[];
        hashtags: string[];
        thumbnailConcept: string;
      }>;
    }>('/api/ai/ideas', { method: 'POST', body: JSON.stringify(payload) }),

  analyzeIdea: (payload: { title: string; niche: string; hook: string }) =>
    apiRequest<{
      saturationLevel: string;
      differentiationAngles: string[];
      retentionRisks: string[];
      monetizationFit: string;
      verdict: string;
    }>('/api/ai/analyze-idea', { method: 'POST', body: JSON.stringify(payload) }),

  processScript: (payload: {
    action: string;
    title: string;
    niche: string;
    language: string;
    audience: string;
    targetMinutes: number;
    style: string;
    tone: string;
    videoType: string;
    currentText: string;
  }) => apiRequest<{ text: string }>('/api/ai/script', { method: 'POST', body: JSON.stringify(payload) }),

  optimizeSeo: (payload: { title: string; description: string; tags: string; niche: string; language: string }) =>
    apiRequest<{
      improvedTitles: string[];
      optimizedDescription: string;
      suggestedTags: string[];
      chapters: string[];
      hashtags: string[];
      clarityFeedback: string;
    }>('/api/ai/seo', { method: 'POST', body: JSON.stringify(payload) }),

  generateCompetitorReport: (payload: { niche: string; competitors: any[]; sampleTitles: string[] }) =>
    apiRequest<{
      summary: string;
      winningPatterns: string[];
      semanticClusters: Array<{ topic: string; exampleCount: number; opportunityNote: string }>;
      contentGaps: string[];
      globalReplications: Array<{ usRefTheme: string; brAdaptation: string; culturalAngle: string }>;
    }>('/api/ai/competitor-report', { method: 'POST', body: JSON.stringify(payload) }),

  mineDemand: (payload: { niche: string; commentsText: string }) =>
    apiRequest<{
      clusters: Array<{
        topic: string;
        intensity: string;
        mentionCount: number;
        questions: string[];
        videoIdeas: string[];
        productOpportunity: string;
      }>;
    }>('/api/ai/demand-mining', { method: 'POST', body: JSON.stringify(payload) }),

  generateStrategy: (payload: { goal: string; niche: string; audience: string; language: string; frequency: string }) =>
    apiRequest<{
      overview: string;
      differentiation: string[];
      recommendedFrequency: string;
      calendar: Array<{
        day: number;
        format: string;
        theme: string;
        title: string;
        hookAngle: string;
        monetizationTieIn: string;
      }>;
    }>('/api/ai/strategy', { method: 'POST', body: JSON.stringify(payload) }),

  generateVideoScenes: (payload: { scriptText: string; style: string }) =>
    apiRequest<{
      scenes: Array<{
        sceneNumber: number;
        durationSec: number;
        narration: string;
        subtitle: string;
        visualPrompt: string;
        transition: string;
        audioMood: string;
      }>;
    }>('/api/ai/video-scenes', { method: 'POST', body: JSON.stringify(payload) }),

  analyzeClickIntelligence: (payload: { topic: string; titleA: string; titleB: string; thumbA: string; thumbB: string }) =>
    apiRequest<{
      comparisonSummary: string;
      conceptAStrengths: string[];
      conceptBStrengths: string[];
      suggestedVariations: string[];
      imagePrompt: string;
      testProtocol: string[];
    }>('/api/ai/click-intelligence', { method: 'POST', body: JSON.stringify(payload) }),

  generateTts: (payload: { text: string; voiceName: string; style: string }) =>
    apiRequest<{ audioBase64: string; mimeType: string }>('/api/ai/tts', { method: 'POST', body: JSON.stringify(payload) }),
};
