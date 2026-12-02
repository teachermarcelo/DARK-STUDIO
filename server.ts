import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const app = express();
app.use(express.json({ limit: '4mb' }));

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error('GEMINI_API_KEY não configurada no servidor.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function getYoutubeKey(): string | null {
  const key = process.env.YOUTUBE_API_KEY?.trim();
  if (!key) return null;
  return key;
}

function safeString(val: unknown, maxLen = 1000): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function parseIsoDurationToSeconds(iso: string): number {
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 0;
  const h = parseInt(match[1] || '0', 10);
  const m = parseInt(match[2] || '0', 10);
  const s = parseInt(match[3] || '0', 10);
  return h * 3600 + m * 60 + s;
}

// Health & integration availability endpoint (exposes booleans only, never keys)
app.get('/api/status', (_req, res) => {
  res.json({
    ok: true,
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
    youtubeConfigured: Boolean(getYoutubeKey()),
    serverTime: new Date().toISOString(),
  });
});

// =========================================================================
// YOUTUBE DATA API v3 SERVER-SIDE PROXY
// =========================================================================
app.get('/api/youtube/videos', async (req, res) => {
  const ytKey = getYoutubeKey();
  if (!ytKey) {
    return res.status(200).json({
      source: 'demo_required',
      message: 'YOUTUBE_API_KEY não configurada. Adicione a chave nos Secrets para pesquisas ao vivo na YouTube Data API v3.',
      items: [],
    });
  }

  try {
    const q = safeString(req.query.q, 140) || 'documentário curiosidades';
    const regionCode = safeString(req.query.regionCode, 4).toUpperCase() || 'BR';
    const relevanceLanguage = safeString(req.query.lang, 10) || 'pt';
    const period = safeString(req.query.period, 20) || '30d';
    const maxResults = Math.min(Math.max(Number(req.query.maxResults) || 12, 1), 25);

    const now = Date.now();
    let publishedAfter = new Date(now - 30 * 86400_000).toISOString();
    if (period === '7d') publishedAfter = new Date(now - 7 * 86400_000).toISOString();
    else if (period === '1y') publishedAfter = new Date(now - 365 * 86400_000).toISOString();

    const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
    searchUrl.searchParams.set('part', 'snippet');
    searchUrl.searchParams.set('type', 'video');
    searchUrl.searchParams.set('order', 'viewCount');
    searchUrl.searchParams.set('q', q);
    searchUrl.searchParams.set('regionCode', regionCode);
    searchUrl.searchParams.set('relevanceLanguage', relevanceLanguage);
    searchUrl.searchParams.set('publishedAfter', publishedAfter);
    searchUrl.searchParams.set('maxResults', String(maxResults));
    searchUrl.searchParams.set('key', ytKey);

    const searchResp = await fetch(searchUrl.toString());
    if (!searchResp.ok) {
      const errBody = await searchResp.text();
      return res.status(searchResp.status).json({ error: `YouTube API error: ${errBody.slice(0, 300)}` });
    }
    const searchJson = (await searchResp.json()) as { items?: Array<{ id?: { videoId?: string }; snippet?: { channelId?: string } }> };
    const videoIds = (searchJson.items || []).map((it) => it.id?.videoId).filter(Boolean) as string[];
    const channelIds = Array.from(new Set((searchJson.items || []).map((it) => it.snippet?.channelId).filter(Boolean) as string[]));

    if (videoIds.length === 0) {
      return res.json({ source: 'youtube_api_v3', fetchedAt: new Date().toISOString(), items: [] });
    }

    const videosUrl = new URL('https://www.googleapis.com/youtube/v3/videos');
    videosUrl.searchParams.set('part', 'snippet,statistics,contentDetails');
    videosUrl.searchParams.set('id', videoIds.join(','));
    videosUrl.searchParams.set('key', ytKey);

    const channelsUrl = new URL('https://www.googleapis.com/youtube/v3/channels');
    channelsUrl.searchParams.set('part', 'statistics,snippet');
    channelsUrl.searchParams.set('id', channelIds.join(','));
    channelsUrl.searchParams.set('key', ytKey);

    const [videosResp, channelsResp] = await Promise.all([fetch(videosUrl.toString()), fetch(channelsUrl.toString())]);
    const videosJson = (await videosResp.json()) as { items?: Array<Record<string, unknown>> };
    const channelsJson = (await channelsResp.json()) as { items?: Array<{ id: string; statistics?: { subscriberCount?: string; viewCount?: string; videoCount?: string } }> };

    const channelMap = new Map<string, { subscribers: number; avgViews: number }>();
    for (const ch of channelsJson.items || []) {
      const subs = Number(ch.statistics?.subscriberCount || 0);
      const totalV = Number(ch.statistics?.viewCount || 0);
      const count = Math.max(Number(ch.statistics?.videoCount || 1), 1);
      channelMap.set(ch.id, { subscribers: subs, avgViews: Math.round(totalV / count) });
    }

    const items = (videosJson.items || []).map((v: any) => {
      const chInfo = channelMap.get(v.snippet?.channelId) || { subscribers: 10000, avgViews: 5000 };
      const durationSec = parseIsoDurationToSeconds(v.contentDetails?.duration || 'PT0S');
      return {
        youtubeVideoId: v.id,
        title: v.snippet?.title || '',
        channelId: v.snippet?.channelId || '',
        channelName: v.snippet?.channelTitle || '',
        publishedAt: v.snippet?.publishedAt || new Date().toISOString(),
        thumbnailUrl: v.snippet?.thumbnails?.high?.url || v.snippet?.thumbnails?.medium?.url || '',
        views: Number(v.statistics?.viewCount || 0),
        likes: Number(v.statistics?.likeCount || 0),
        comments: Number(v.statistics?.commentCount || 0),
        durationSeconds: durationSec,
        isShort: durationSec > 0 && durationSec <= 65,
        channelSubscribers: chInfo.subscribers,
        channelMedianViews: Math.max(chInfo.avgViews, 500),
        country: regionCode,
        language: relevanceLanguage,
        dataOrigin: 'youtube_api_v3',
      };
    });

    res.json({ source: 'youtube_api_v3', fetchedAt: new Date().toISOString(), items });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao consultar YouTube Data API v3.' });
  }
});

app.get('/api/youtube/channels', async (req, res) => {
  const ytKey = getYoutubeKey();
  if (!ytKey) {
    return res.status(200).json({
      source: 'demo_required',
      message: 'YOUTUBE_API_KEY não configurada. Adicione a chave nos Secrets para descobrir canais ao vivo.',
      items: [],
    });
  }

  try {
    const q = safeString(req.query.q, 140) || 'curiosidades história';
    const regionCode = safeString(req.query.regionCode, 4).toUpperCase() || 'BR';
    const relevanceLanguage = safeString(req.query.lang, 10) || 'pt';

    const searchUrl = new URL('https://www.googleapis.com/youtube/v3/search');
    searchUrl.searchParams.set('part', 'snippet');
    searchUrl.searchParams.set('type', 'channel');
    searchUrl.searchParams.set('q', q);
    searchUrl.searchParams.set('regionCode', regionCode);
    searchUrl.searchParams.set('relevanceLanguage', relevanceLanguage);
    searchUrl.searchParams.set('maxResults', '12');
    searchUrl.searchParams.set('key', ytKey);

    const sResp = await fetch(searchUrl.toString());
    if (!sResp.ok) {
      return res.status(sResp.status).json({ error: 'Falha ao pesquisar canais na YouTube Data API v3.' });
    }
    const sJson = (await sResp.json()) as { items?: Array<{ id?: { channelId?: string } }> };
    const ids = (sJson.items || []).map((i) => i.id?.channelId).filter(Boolean) as string[];
    if (ids.length === 0) return res.json({ source: 'youtube_api_v3', items: [] });

    const detailUrl = new URL('https://www.googleapis.com/youtube/v3/channels');
    detailUrl.searchParams.set('part', 'snippet,statistics');
    detailUrl.searchParams.set('id', ids.join(','));
    detailUrl.searchParams.set('key', ytKey);

    const dResp = await fetch(detailUrl.toString());
    const dJson = (await dResp.json()) as { items?: Array<any> };

    const items = (dJson.items || []).map((c) => {
      const views = Number(c.statistics?.viewCount || 0);
      const count = Math.max(Number(c.statistics?.videoCount || 1), 1);
      return {
        youtubeChannelId: c.id,
        name: c.snippet?.title || '',
        handle: c.snippet?.customUrl || `@${c.id.slice(0, 10)}`,
        description: c.snippet?.description || '',
        country: c.snippet?.country || regionCode,
        language: relevanceLanguage,
        publishedAt: c.snippet?.publishedAt || '',
        thumbnailUrl: c.snippet?.thumbnails?.medium?.url || c.snippet?.thumbnails?.default?.url || '',
        subscribers: Number(c.statistics?.subscriberCount || 0),
        totalViews: views,
        videoCount: count,
        avgViews: Math.round(views / count),
        channelUrl: `https://www.youtube.com/channel/${c.id}`,
        dataOrigin: 'youtube_api_v3',
      };
    });

    res.json({ source: 'youtube_api_v3', fetchedAt: new Date().toISOString(), items });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao consultar canais.' });
  }
});

app.get('/api/youtube/comments', async (req, res) => {
  const ytKey = getYoutubeKey();
  if (!ytKey) {
    return res.status(200).json({
      source: 'demo_required',
      message: 'YOUTUBE_API_KEY não configurada. Cole comentários públicos manualmente para rodar o Demand Mining com IA.',
      comments: [],
    });
  }
  try {
    const videoId = safeString(req.query.videoId, 32);
    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(videoId)) {
      return res.status(400).json({ error: 'ID de vídeo YouTube inválido.' });
    }
    const url = new URL('https://www.googleapis.com/youtube/v3/commentThreads');
    url.searchParams.set('part', 'snippet');
    url.searchParams.set('videoId', videoId);
    url.searchParams.set('maxResults', '40');
    url.searchParams.set('order', 'relevance');
    url.searchParams.set('key', ytKey);

    const resp = await fetch(url.toString());
    if (!resp.ok) {
      return res.status(resp.status).json({ error: 'Não foi possível coletar comentários públicos deste vídeo.' });
    }
    const json = (await resp.json()) as { items?: Array<any> };
    const comments = (json.items || [])
      .map((it) => it.snippet?.topLevelComment?.snippet?.textOriginal || '')
      .filter(Boolean);

    res.json({ source: 'youtube_api_v3', fetchedAt: new Date().toISOString(), comments });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || 'Erro ao coletar comentários.' });
  }
});

// =========================================================================
// GEMINI AI ENGINE (SERVER-SIDE ONLY — model: gemini-4-hydrogen with resilient fallback)
// =========================================================================

const TEXT_PRIMARY_MODEL = 'gemini-4-hydrogen';
const TEXT_FALLBACK_MODEL = 'gemini-3.1-flash-lite';
const TTS_PRIMARY_MODEL = 'gemini-3.8-flash-lite-tts';
const TTS_FALLBACK_MODEL = 'gemini-3.8-flash-tts';

function isTransientAiError(err: any): boolean {
  const msg = String(err?.message || err || '');
  const status = Number(err?.status || err?.code || 0);
  return (
    status === 503 ||
    status === 429 ||
    /503|429|UNAVAILABLE|RESOURCE_EXHAUSTED|high demand|overloaded|try again later/i.test(msg)
  );
}

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function generateWithRetry(
  ai: GoogleGenAI,
  primaryModel: string,
  fallbackModel: string,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
) {
  const plan = [primaryModel, fallbackModel, primaryModel];
  let lastErr: any = null;
  for (let i = 0; i < plan.length; i++) {
    try {
      return await ai.models.generateContent({
        model: plan[i],
        ...params,
      });
    } catch (err: any) {
      lastErr = err;
      if (!isTransientAiError(err) || i === plan.length - 1) {
        throw err;
      }
      await sleep(i === 0 ? 700 : 1100);
    }
  }
  throw lastErr;
}

function formatGeminiError(err: any, fallbackMessage: string): { status: number; message: string } {
  const raw = String(err?.message || '');
  if (/503|UNAVAILABLE|high demand|overloaded/i.test(raw)) {
    return {
      status: 503,
      message: 'Os servidores de IA estão com pico momentâneo de demanda (503). Aguarde alguns segundos e tente novamente.',
    };
  }
  if (/429|RESOURCE_EXHAUSTED|quota/i.test(raw)) {
    return {
      status: 429,
      message: 'Limite temporário de requisições da API Gemini atingido (429). Aguarde um minuto e tente novamente.',
    };
  }
  if (/API_KEY_INVALID|API key not valid|403|PERMISSION_DENIED/i.test(raw)) {
    return {
      status: 403,
      message: 'Chave GEMINI_API_KEY inválida ou sem permissão. Verifique a variável de ambiente no servidor.',
    };
  }
  return {
    status: 500,
    message: raw && !raw.trim().startsWith('{') ? raw : fallbackMessage,
  };
}

app.post('/api/ai/ideas', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const niche = safeString(req.body?.niche, 100) || 'Sobrevivência urbana';
    const audience = safeString(req.body?.audience, 160) || 'Adultos curiosos (25-54 anos)';
    const language = safeString(req.body?.language, 40) || 'Português (BR)';
    const channelType = safeString(req.body?.channelType, 80) || 'Canal Dark (Faceless Documentário)';
    const format = safeString(req.body?.format, 80) || 'Vídeo longo (10-15 min)';
    const count = Math.min(Math.max(Number(req.body?.count) || 12, 3), 30);

    const prompt = `Atue como estrategista sênior de canais YouTube Dark (faceless) e SEO.
Gere exatamente ${count} ideias originais e de alto potencial de retenção para o nicho "${niche}".
Público-alvo: ${audience}. Idioma de saída: ${language}. Tipo de canal: ${channelType}. Formato: ${format}.
Para CADA ideia, forneça:
- title: título principal irresistível e claro
- alternativeTitles: exatamente 10 títulos alternativos explorando estruturas diferentes (Curiosidade, Hipótese, Alerta, Lista, Pergunta, Comparação)
- hook: gancho inicial dos primeiros 15 segundos para máxima retenção
- structure: resumo da estrutura narrativa em tópicos
- seoDescription: descrição otimizada para SEO (2 parágrafos)
- keywords: 8 palavras-chave estratégicas
- hashtags: 5 hashtags
- thumbnailConcept: conceito visual detalhado para thumbnail 1280x720 (elemento focal, texto curto de 2-4 palavras, contraste)
Não copie vídeos existentes; crie ângulos originais e diferenciados.`;

    const response = await generateWithRetry(ai, TEXT_PRIMARY_MODEL, TEXT_FALLBACK_MODEL, {
      contents: prompt,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            ideas: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  alternativeTitles: { type: Type.ARRAY, items: { type: Type.STRING } },
                  hook: { type: Type.STRING },
                  structure: { type: Type.STRING },
                  seoDescription: { type: Type.STRING },
                  keywords: { type: Type.ARRAY, items: { type: Type.STRING } },
                  hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
                  thumbnailConcept: { type: Type.STRING },
                },
                required: ['title', 'alternativeTitles', 'hook', 'structure', 'seoDescription', 'keywords', 'hashtags', 'thumbnailConcept'],
              },
            },
          },
          required: ['ideas'],
        },
      },
    });

    const parsed = JSON.parse((response.text || '{"ideas":[]}').trim());
    res.json(parsed);
  } catch (err: any) {
    const formatted = formatGeminiError(err, 'Erro ao gerar ideias com IA.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/analyze-idea', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const title = safeString(req.body?.title, 220);
    const niche = safeString(req.body?.niche, 100);
    const hook = safeString(req.body?.hook, 600);
    if (!title) return res.status(400).json({ error: 'Título da ideia é obrigatório.' });

    const response = await generateWithRetry(ai, TEXT_PRIMARY_MODEL, TEXT_FALLBACK_MODEL, {
      contents: `Analise criticamente o potencial editorial desta ideia de vídeo para YouTube no nicho "${niche}":
Título: "${title}"
Gancho: "${hook}"
Retorne JSON com:
- saturationLevel: "Baixa" | "Moderada" | "Alta"
- differentiationAngles: 4 ângulos originais para superar conteúdos já existentes
- retentionRisks: 3 riscos de queda de retenção e como mitigá-los
- monetizationFit: como conectar esta pauta a produtos digitais ou afiliados
- verdict: parecer técnico honesto (sem prometer viralização garantida).`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            saturationLevel: { type: Type.STRING },
            differentiationAngles: { type: Type.ARRAY, items: { type: Type.STRING } },
            retentionRisks: { type: Type.ARRAY, items: { type: Type.STRING } },
            monetizationFit: { type: Type.STRING },
            verdict: { type: Type.STRING },
          },
          required: ['saturationLevel', 'differentiationAngles', 'retentionRisks', 'monetizationFit', 'verdict'],
        },
      },
    });

    res.json(JSON.parse((response.text || '{}').trim()));
  } catch (err: any) {
    const formatted = formatGeminiError(err, 'Erro ao analisar potencial da ideia.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/script', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const action = safeString(req.body?.action, 40) || 'generate';
    const title = safeString(req.body?.title, 220);
    const niche = safeString(req.body?.niche, 100);
    const language = safeString(req.body?.language, 40) || 'Português (BR)';
    const audience = safeString(req.body?.audience, 160) || 'Público geral curioso';
    const targetMinutes = Math.min(Math.max(Number(req.body?.targetMinutes) || 10, 1), 45);
    const style = safeString(req.body?.style, 80) || 'Documentário envolvente';
    const tone = safeString(req.body?.tone, 80) || 'Tenso, informativo e cinematográfico';
    const videoType = safeString(req.body?.videoType, 80) || 'Vídeo Longo Dark';
    const currentText = safeString(req.body?.currentText, 30000);

    let instruction = '';
    if (action === 'generate') {
      const approxWords = Math.min(targetMinutes * 140, 2600);
      instruction = `Escreva um roteiro 100% original em ${language} para YouTube (${videoType}), com aproximadamente ${approxWords} palavras (~${targetMinutes} minutos de narração).
Título: "${title}" | Nicho: ${niche} | Público: ${audience} | Estilo: ${style} | Tom: ${tone}.
Estruture obrigatoriamente nas 8 seções claramente marcadas:
[1. GANCHO INICIAL]
[2. INTRODUÇÃO]
[3. DESENVOLVIMENTO]
[4. CURIOSIDADES E INFORMAÇÕES RELEVANTES]
[5. MOMENTOS DE RETENÇÃO]
[6. REVIRAVOLTA NARRATIVA]
[7. CONCLUSÃO]
[8. CTA]
Inclua marcações breves de ritmo/cena entre colchetes quando útil (ex.: [B-ROLL: ...]). Nunca copie roteiros de concorrentes.`;
    } else if (action === 'rewrite') {
      instruction = `Reescreva o roteiro abaixo em ${language} mantendo a estrutura, aumentando clareza, naturalidade de locução e originalidade:\n\n${currentText}`;
    } else if (action === 'expand') {
      instruction = `Expanda o roteiro abaixo em ${language}, aprofundando dados, exemplos concretos, storytelling e tensão narrativa:\n\n${currentText}`;
    } else if (action === 'summarize') {
      instruction = `Resuma o roteiro abaixo em ${language} tornando-o mais ágil, direto e sem enchimento, preservando os melhores ganchos:\n\n${currentText}`;
    } else if (action === 'retention') {
      instruction = `Melhore a retenção do roteiro abaixo em ${language}: adicione loops abertos a cada 90 segundos, quebras de padrão e micro-ganchos antes de cada transição:\n\n${currentText}`;
    } else if (action === 'intros') {
      instruction = `Crie 4 introduções alternativas de alto impacto (primeiros 30 segundos) em ${language} para o vídeo "${title}" baseado neste roteiro:\n\n${currentText.slice(0, 4000)}`;
    } else if (action === 'cta') {
      instruction = `Crie 5 variações naturais de CTA (inscrição, próximo vídeo e produto digital/checklist) em ${language} integradas ao tema "${title}".`;
    } else if (action === 'repetition') {
      instruction = `Faça uma auditoria de repetição e ritmo no roteiro abaixo em ${language}. Liste palavras/frases excessivamente repetidas, trechos prolixos e entregue uma lista objetiva de correções:\n\n${currentText}`;
    } else {
      instruction = `Melhore este roteiro em ${language}:\n\n${currentText}`;
    }

    const response = await generateWithRetry(ai, TEXT_PRIMARY_MODEL, TEXT_FALLBACK_MODEL, {
      contents: instruction,
      config: {
        systemInstruction: 'Você é um roteirista chefe especializado em canais faceless de alta retenção no YouTube. Escreva em linguagem limpa, pronta para narração humana ou sintética.',
      },
    });

    res.json({ text: response.text || '' });
  } catch (err: any) {
    const formatted = formatGeminiError(err, 'Erro ao processar roteiro com IA.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/seo', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const title = safeString(req.body?.title, 220);
    const description = safeString(req.body?.description, 4000);
    const tags = safeString(req.body?.tags, 1000);
    const niche = safeString(req.body?.niche, 100);
    const language = safeString(req.body?.language, 40) || 'Português (BR)';

    const response = await generateWithRetry(ai, TEXT_PRIMARY_MODEL, TEXT_FALLBACK_MODEL, {
      contents: `Atue como especialista em SEO para YouTube em ${language}.
Analise o vídeo do nicho "${niche}":
Título atual: "${title}"
Descrição atual: "${description}"
Tags/palavras-chave: "${tags}"

Gere sugestões práticas e explicáveis (deixe claro que pontuações são heurísticas editoriais e não o algoritmo oficial do YouTube).
Retorne JSON com:
- improvedTitles: 5 títulos mais claros e atraentes para busca e clique
- optimizedDescription: descrição SEO pronta com primeiras 2 linhas fortes e chamada de contexto
- suggestedTags: 12 tags relevantes
- chapters: 6 capítulos sugeridos com timestamps (00:00, ...)
- hashtags: 5 hashtags
- clarityFeedback: análise de clareza e correspondência com intenção de busca`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            improvedTitles: { type: Type.ARRAY, items: { type: Type.STRING } },
            optimizedDescription: { type: Type.STRING },
            suggestedTags: { type: Type.ARRAY, items: { type: Type.STRING } },
            chapters: { type: Type.ARRAY, items: { type: Type.STRING } },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            clarityFeedback: { type: Type.STRING },
          },
          required: ['improvedTitles', 'optimizedDescription', 'suggestedTags', 'chapters', 'hashtags', 'clarityFeedback'],
        },
      },
    });

    res.json(JSON.parse((response.text || '{}').trim()));
  } catch (err: any) {
    const formatted = formatGeminiError(err, 'Erro ao otimizar SEO com IA.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/competitor-report', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const competitors = Array.isArray(req.body?.competitors) ? req.body.competitors.slice(0, 5) : [];
    const sampleTitles = Array.isArray(req.body?.sampleTitles) ? req.body.sampleTitles.slice(0, 30) : [];
    const niche = safeString(req.body?.niche, 100) || 'Geral';

    const response = await generateWithRetry(ai, TEXT_PRIMARY_MODEL, TEXT_FALLBACK_MODEL, {
      contents: `Atue como analista sênior de inteligência competitiva de YouTube (Channel Spy + Content Gap Finder + Global Content Replication).
Nicho analisado: ${niche}
Canais monitorados (amostra limitada a estes canais): ${JSON.stringify(competitors)}
Títulos recentes e de alto desempenho observados: ${JSON.stringify(sampleTitles)}

Gere o relatório "O QUE ESTÁ FUNCIONANDO NESTE NICHO?" baseado EXCLUSIVAMENTE nos canais e dados fornecidos (nunca afirme que o YouTube inteiro não tem o tema).
Retorne JSON com:
- summary: síntese executiva dos padrões observados
- winningPatterns: 5 padrões editoriais, estruturas de títulos e durações que se destacam na amostra
- semanticClusters: 4 grupos temáticos recorrentes (topic, exampleCount, opportunityNote)
- contentGaps: 6 assuntos correlatos pouco explorados NOS CANAIS MONITORADOS (sem copiar roteiros ou thumbnails)
- globalReplications: 3 adaptações culturais originais de temas internacionais para o Brasil (usRefTheme, brAdaptation, culturalAngle)`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            winningPatterns: { type: Type.ARRAY, items: { type: Type.STRING } },
            semanticClusters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: { type: Type.STRING },
                  exampleCount: { type: Type.INTEGER },
                  opportunityNote: { type: Type.STRING },
                },
                required: ['topic', 'exampleCount', 'opportunityNote'],
              },
            },
            contentGaps: { type: Type.ARRAY, items: { type: Type.STRING } },
            globalReplications: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  usRefTheme: { type: Type.STRING },
                  brAdaptation: { type: Type.STRING },
                  culturalAngle: { type: Type.STRING },
                },
                required: ['usRefTheme', 'brAdaptation', 'culturalAngle'],
              },
            },
          },
          required: ['summary', 'winningPatterns', 'semanticClusters', 'contentGaps', 'globalReplications'],
        },
      },
    });

    res.json(JSON.parse((response.text || '{}').trim()));
  } catch (err: any) {
    const formatted = formatGeminiError(err, 'Erro ao gerar relatório de concorrentes.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/demand-mining', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const commentsText = safeString(req.body?.commentsText, 12000);
    const niche = safeString(req.body?.niche, 100) || 'Geral';
    if (!commentsText) return res.status(400).json({ error: 'Forneça comentários públicos para minerar demandas.' });

    const response = await generateWithRetry(ai, TEXT_PRIMARY_MODEL, TEXT_FALLBACK_MODEL, {
      contents: `Atue como especialista em Audience Demand Mining e NLP.
Analise a amostra de comentários públicos abaixo do nicho "${niche}":
"""
${commentsText}
"""
Agrupe as dúvidas, dores e desejos reais da audiência em clusters temáticos. Retorne JSON com:
- clusters: array de 3 a 5 demandas contendo:
  - topic: nome da demanda
  - intensity: "Alta demanda" | "Demanda crescente" | "Demanda específica"
  - mentionCount: número estimado de menções na amostra fornecida
  - questions: 3 perguntas reais ou sintetizadas da amostra
  - videoIdeas: 3 ideias de vídeos originais respondendo a essa demanda
  - productOpportunity: sugestão de produto digital (e-book, checklist ou guia) ligado a essa dor`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            clusters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: { type: Type.STRING },
                  intensity: { type: Type.STRING },
                  mentionCount: { type: Type.INTEGER },
                  questions: { type: Type.ARRAY, items: { type: Type.STRING } },
                  videoIdeas: { type: Type.ARRAY, items: { type: Type.STRING } },
                  productOpportunity: { type: Type.STRING },
                },
                required: ['topic', 'intensity', 'mentionCount', 'questions', 'videoIdeas', 'productOpportunity'],
              },
            },
          },
          required: ['clusters'],
        },
      },
    });

    res.json(JSON.parse((response.text || '{"clusters":[]}').trim()));
  } catch (err: any) {
    const formatted = formatGeminiError(err, 'Erro no Demand Mining.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/strategy', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const goal = safeString(req.body?.goal, 300);
    const niche = safeString(req.body?.niche, 100);
    const audience = safeString(req.body?.audience, 200);
    const language = safeString(req.body?.language, 40) || 'Português (BR)';
    const frequency = safeString(req.body?.frequency, 60) || '3 vídeos por semana';

    const response = await generateWithRetry(ai, TEXT_PRIMARY_MODEL, TEXT_FALLBACK_MODEL, {
      contents: `Atue como AI Content Strategist sênior para canais YouTube faceless.
Objetivo do canal: "${goal}"
Nicho: ${niche} | Público: ${audience} | Idioma: ${language} | Cadência desejada: ${frequency}.
Crie um plano estratégico completo de 30 dias em JSON:
- overview: visão estratégica e posicionamento editorial
- differentiation: 4 pilares de diferenciação frente aos concorrentes
- recommendedFrequency: cadência ideal (longos + shorts)
- calendar: exatamente 12 entregas distribuídas em 30 dias (day, format, theme, title, hookAngle, monetizationTieIn)`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overview: { type: Type.STRING },
            differentiation: { type: Type.ARRAY, items: { type: Type.STRING } },
            recommendedFrequency: { type: Type.STRING },
            calendar: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  day: { type: Type.INTEGER },
                  format: { type: Type.STRING },
                  theme: { type: Type.STRING },
                  title: { type: Type.STRING },
                  hookAngle: { type: Type.STRING },
                  monetizationTieIn: { type: Type.STRING },
                },
                required: ['day', 'format', 'theme', 'title', 'hookAngle', 'monetizationTieIn'],
              },
            },
          },
          required: ['overview', 'differentiation', 'recommendedFrequency', 'calendar'],
        },
      },
    });

    res.json(JSON.parse((response.text || '{}').trim()));
  } catch (err: any) {
    const formatted = formatGeminiError(err, 'Erro ao gerar plano de 30 dias.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/video-scenes', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const scriptText = safeString(req.body?.scriptText, 12000);
    const style = safeString(req.body?.style, 100) || 'Cinematográfico dark documentary';
    if (!scriptText) return res.status(400).json({ error: 'Selecione ou cole um roteiro primeiro.' });

    const response = await generateWithRetry(ai, TEXT_PRIMARY_MODEL, TEXT_FALLBACK_MODEL, {
      contents: `Divida o roteiro abaixo em 6 a 10 cenas audiovisuais estruturadas para produção de vídeo dark (estilo: ${style}).
Para cada cena retorne JSON com:
- sceneNumber: número inteiro
- durationSec: duração estimada em segundos
- narration: texto exato a ser narrado naquela cena
- subtitle: legenda curta dividida para leitura rápida
- visualPrompt: prompt detalhado em inglês para geração de imagem/B-roll cinematográfico 16:9
- transition: tipo de transição recomendada (Cut, Crossfade, J-Cut, Dip to Black)
- audioMood: sugestão de trilha/efeito sonoro

Roteiro:
${scriptText}`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sceneNumber: { type: Type.INTEGER },
                  durationSec: { type: Type.INTEGER },
                  narration: { type: Type.STRING },
                  subtitle: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                  transition: { type: Type.STRING },
                  audioMood: { type: Type.STRING },
                },
                required: ['sceneNumber', 'durationSec', 'narration', 'subtitle', 'visualPrompt', 'transition', 'audioMood'],
              },
            },
          },
          required: ['scenes'],
        },
      },
    });

    res.json(JSON.parse((response.text || '{"scenes":[]}').trim()));
  } catch (err: any) {
    const formatted = formatGeminiError(err, 'Erro ao decupar roteiro em cenas.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/click-intelligence', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const topic = safeString(req.body?.topic, 200);
    const titleA = safeString(req.body?.titleA, 160);
    const titleB = safeString(req.body?.titleB, 160);
    const thumbA = safeString(req.body?.thumbA, 300);
    const thumbB = safeString(req.body?.thumbB, 300);

    const response = await generateWithRetry(ai, TEXT_PRIMARY_MODEL, TEXT_FALLBACK_MODEL, {
      contents: `Atue como especialista do Click Intelligence Lab para YouTube.
Tema: "${topic}"
Conceito A — Título: "${titleA}" | Thumbnail: "${thumbA}"
Conceito B — Título: "${titleB}" | Thumbnail: "${thumbB}"

Compare os dois conceitos sem afirmar CTR garantido (deixe claro que a validação real ocorre via YouTube Analytics / Test & Compare).
Retorne JSON com:
- comparisonSummary: análise comparativa de promessa, clareza e curiosidade
- conceptAStrengths: 3 pontos fortes da versão A
- conceptBStrengths: 3 pontos fortes da versão B
- suggestedVariations: 3 novas combinações originais de título + texto curto na thumbnail
- imagePrompt: prompt cinematográfico 16:9 em inglês para gerar background de thumbnail de alto contraste
- testProtocol: lista de 3 hipóteses para validar com impressões e retenção reais`,
      config: {
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            comparisonSummary: { type: Type.STRING },
            conceptAStrengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            conceptBStrengths: { type: Type.ARRAY, items: { type: Type.STRING } },
            suggestedVariations: { type: Type.ARRAY, items: { type: Type.STRING } },
            imagePrompt: { type: Type.STRING },
            testProtocol: { type: Type.ARRAY, items: { type: Type.STRING } },
          },
          required: ['comparisonSummary', 'conceptAStrengths', 'conceptBStrengths', 'suggestedVariations', 'imagePrompt', 'testProtocol'],
        },
      },
    });

    res.json(JSON.parse((response.text || '{}').trim()));
  } catch (err: any) {
    const formatted = formatGeminiError(err, 'Erro no Click Intelligence Lab.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

app.post('/api/ai/tts', async (req, res) => {
  try {
    const ai = getGeminiClient();
    const text = safeString(req.body?.text, 1200);
    const voiceName = ['Kore', 'Charon', 'Fenrir', 'Puck', 'Zephyr'].includes(req.body?.voiceName)
      ? req.body.voiceName
      : 'Charon';
    const style = safeString(req.body?.style, 140) || 'Narrador de documentário profundo, ritmo firme e claro';

    if (!text) return res.status(400).json({ error: 'Texto para narração é obrigatório.' });

    const response = await generateWithRetry(ai, TTS_PRIMARY_MODEL, TTS_FALLBACK_MODEL, {
      contents: [
        {
          role: 'user',
          parts: [
            {
              text,
              speechMetadata: { style },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (!base64Audio) {
      return res.status(500).json({ error: 'O modelo TTS não retornou áudio.' });
    }
    res.json({ audioBase64: base64Audio, mimeType: 'audio/wav' });
  } catch (err: any) {
    const formatted = formatGeminiError(err, 'Erro ao gerar narração por IA.');
    res.status(formatted.status).json({ error: formatted.message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`DARKSTUDIO AI server running on http://0.0.0.0:${PORT}`);
  });
}

if (!process.env.VERCEL) {
  startServer();
}

export default app;
