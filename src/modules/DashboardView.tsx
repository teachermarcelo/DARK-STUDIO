import React, { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { ArrowUpRight, Sparkles, Kanban, FileText, Info, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_COMPETITORS, DEMO_DASHBOARD_CHARTS, DEMO_NICHES, DEMO_TRACKED_VIDEOS } from '../data/demoDatasets';
import { formatCompactNumber } from '../lib/intelligenceEngine';

export function DashboardView() {
  const {
    competitors,
    trackedVideos,
    ideas,
    scripts,
    projects,
    products,
    channels,
    serverStatus,
    liveYoutubeVideos,
    loadingLiveYoutube,
    syncLiveYoutube,
    refreshServerStatus,
    navigateWithDraft,
    createProject,
    showToast,
  } = useApp();

  const [includeDemoBaseline, setIncludeDemoBaseline] = useState(false);
  const hasRealVideos = trackedVideos.length > 0 || liveYoutubeVideos.length > 0;
  const showDemo = includeDemoBaseline || !hasRealVideos;

  const effectiveVideos = useMemo(() => {
    if (!showDemo) return [...trackedVideos, ...liveYoutubeVideos];
    return [...trackedVideos, ...liveYoutubeVideos, ...DEMO_TRACKED_VIDEOS];
  }, [trackedVideos, liveYoutubeVideos, showDemo]);

  const effectiveCompetitors = useMemo(() => {
    if (competitors.length > 0 && !includeDemoBaseline) return competitors;
    return [...competitors, ...DEMO_COMPETITORS];
  }, [competitors, includeDemoBaseline]);

  const inProductionCount = projects.filter((p) =>
    ['pesquisa', 'roteiro', 'narracao', 'imagens', 'edicao', 'revisao', 'agendado'].includes(p.stage)
  ).length;
  const publishedCount = projects.filter((p) => p.stage === 'publicado').length;
  const topGrowthVideo = useMemo(
    () => [...effectiveVideos].sort((a, b) => b.viralScore - a.viralScore)[0],
    [effectiveVideos]
  );

  const opportunitiesOfDay = useMemo(
    () => [...effectiveVideos].sort((a, b) => b.opportunityScore - a.opportunityScore).slice(0, 4),
    [effectiveVideos]
  );

  const videoPerfData = useMemo(
    () =>
      effectiveVideos.slice(0, 6).map((v) => ({
        name: v.title.length > 22 ? `${v.title.slice(0, 22)}…` : v.title,
        viralScore: v.viralScore,
        outlierX: Math.min(v.outlierScore, 25),
      })),
    [effectiveVideos]
  );

  const competitorCompareData = useMemo(
    () =>
      effectiveCompetitors.slice(0, 5).map((c) => ({
        name: c.name.length > 14 ? `${c.name.slice(0, 14)}…` : c.name,
        mediaViewsK: Math.round((c.avgViews || 0) / 1000),
        inscritosK: Math.round((c.subscribers || 0) / 1000),
      })),
    [effectiveCompetitors]
  );

  const kpis = [
    { label: 'Canais monitorados', value: competitors.length, sub: `${channels.length} próprios` },
    { label: 'Vídeos analisados', value: trackedVideos.length, sub: `${effectiveVideos.length} na base ativa` },
    {
      label: 'Maior Viral Score',
      value: topGrowthVideo ? `${topGrowthVideo.viralScore}/100` : '--',
      sub: topGrowthVideo ? `${topGrowthVideo.outlierScore}x mediana` : 'Sem amostra',
    },
    { label: 'Nichos mapeados', value: DEMO_NICHES.length, sub: '16 categorias base' },
    { label: 'Ideias salvas', value: ideas.length, sub: 'Banco Firestore' },
    { label: 'Roteiros produzidos', value: scripts.length, sub: 'AI Script Studio' },
    { label: 'Vídeos em produção', value: inProductionCount, sub: 'Content Factory' },
    { label: 'Vídeos publicados', value: publishedCount, sub: 'Concluídos no Kanban' },
    { label: 'Produtos digitais', value: products.length, sub: 'Monetization Center' },
  ];

  const handleSendToFactory = async (title: string, niche: string, thumbnailUrl?: string) => {
    try {
      await createProject({
        title,
        niche,
        stage: 'ideias',
        thumbnailUrl: thumbnailUrl || '',
        notes: 'Enviado a partir de Oportunidades do Dia no Dashboard.',
      });
      showToast('Oportunidade enviada para o Content Factory.');
    } catch (e: any) {
      showToast(e?.message || 'Erro ao criar projeto.', 'error');
    }
  };

  return (
    <div className="space-y-8">
      {/* Transparent data provenance notice */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#1E2130]">
        <div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight">Central de Inteligência</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Indicadores salvos no seu Firestore em tempo real combinados com o motor DARK INTELLIGENCE.
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="text-xs text-zinc-400 flex items-center gap-1.5">
            <Info className="w-3.5 h-3.5 text-zinc-500" />
            <span>
              YouTube Data API:{' '}
              {serverStatus === null ? (
                <strong className="text-red-400">Servidor API offline (deploy estático)</strong>
              ) : serverStatus.youtubeConfigured ? (
                <strong className="text-emerald-400">Conectada (Ao Vivo)</strong>
              ) : (
                <strong className="text-orange-400">Modo Demonstração</strong>
              )}
            </span>
          </div>
          {serverStatus?.youtubeConfigured ? (
            <button
              onClick={async () => {
                await refreshServerStatus();
                await syncLiveYoutube();
                showToast('Dados ao vivo do YouTube atualizados.');
              }}
              disabled={loadingLiveYoutube}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border bg-[#171A26] border-emerald-500/40 text-emerald-200 hover:bg-[#1E2233] disabled:opacity-60 transition-colors cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingLiveYoutube ? 'animate-spin' : ''}`} />
              {loadingLiveYoutube ? 'Sincronizando...' : 'Atualizar YouTube'}
            </button>
          ) : null}
          <button
            onClick={() => setIncludeDemoBaseline((v) => !v)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors cursor-pointer ${
              showDemo
                ? 'bg-[#171A26] border-violet-500/40 text-violet-200'
                : 'bg-[#11131B] border-[#232635] text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {showDemo ? 'Exibindo base Demo + Reais' : 'Somente dados reais (API + Salvos)'}
          </button>
        </div>
      </div>

      {/* 9 KPI Indicators — clean structured stat grid, zero nested card sandwiches */}
      <section aria-label="Indicadores principais">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
          {kpis.map((k) => (
            <div key={k.label} className="bg-[#11131B] border border-[#222534] rounded-xl p-4">
              <div className="text-xs text-zinc-400 truncate">{k.label}</div>
              <div className="font-mono text-2xl font-semibold text-white mt-2 tabular-nums">{k.value}</div>
              <div className="text-[11px] text-zinc-500 mt-1 truncate">{k.sub}</div>
            </div>
          ))}
        </div>
      </section>

      {/* OPORTUNIDADES DO DIA */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">Oportunidades do Dia</h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Vídeos e temas ranqueados pelo Opportunity Score (tendência, velocidade, outlier e lacuna competitiva).
            </p>
          </div>
          <button
            onClick={() => navigateWithDraft('opportunities')}
            className="text-xs font-medium text-violet-400 hover:text-violet-300 inline-flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            Abrir Opportunity Engine
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
          {opportunitiesOfDay.map((v) => (
            <div key={v.id} className="bg-[#11131B] border border-[#222534] rounded-xl overflow-hidden flex flex-col">
              <div className="relative h-36 bg-[#171A26]">
                {v.thumbnailUrl ? (
                  <img
                    src={v.thumbnailUrl}
                    alt={v.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                ) : null}
                <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-white font-semibold">OS {v.opportunityScore}/100</span>
                  <span className="text-orange-300">{v.outlierScore}x mediana</span>
                </div>
              </div>

              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="text-[11px] text-zinc-400">
                    {v.niche} · {v.channelName} ·{' '}
                    {v.dataOrigin === 'youtube_api_v3'
                      ? 'YouTube API'
                      : v.dataOrigin === 'demo_dataset'
                      ? 'Demonstração'
                      : 'Monitorado'}
                  </div>
                  <h4 className="text-sm font-medium text-zinc-100 line-clamp-2 leading-snug">{v.title}</h4>
                  <div className="text-xs font-mono text-zinc-400 pt-1">
                    {formatCompactNumber(v.views)} views · {formatCompactNumber(v.viewsPerDay || 0)}/dia · VS{' '}
                    <span className="text-violet-400">{v.viralScore}</span>
                  </div>
                </div>

                <div className="pt-3 border-t border-[#1E2130] flex items-center gap-2">
                  <button
                    onClick={() =>
                      navigateWithDraft('script-studio', {
                        title: v.title,
                        niche: v.niche,
                        language: v.language || 'pt',
                      })
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 text-violet-200 text-xs font-medium transition-colors cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Roteiro IA
                  </button>
                  <button
                    onClick={() => handleSendToFactory(v.title, v.niche, v.thumbnailUrl)}
                    className="inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1A1D2B] hover:bg-[#23273A] text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
                    title="Enviar para Content Factory"
                  >
                    <Kanban className="w-3.5 h-3.5" />
                    Fábrica
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6 Interactive Charts Grid */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-display text-lg font-semibold text-white">Painel Analítico de Mercado</h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Séries temporais e comparativos competitivos (valores de referência marcados como demonstração até
              sincronização via API).
            </p>
          </div>
          <button
            onClick={() => navigateWithDraft('viral-radar')}
            className="text-xs font-medium text-orange-400 hover:text-orange-300 inline-flex items-center gap-1 cursor-pointer"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Explorar Viral Radar
          </button>
        </div>

        <div className="grid lg:grid-cols-2 gap-5">
          {/* 1. Crescimento de canais / Evolução de inscritos */}
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-sm font-semibold text-white">Crescimento de Canais e Evolução de Inscritos</h4>
                <p className="text-xs text-zinc-500">Curva mensal de inscritos monitorados · Demonstração</p>
              </div>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={DEMO_DASHBOARD_CHARTS.channelGrowth}>
                  <defs>
                    <linearGradient id="gradViolet" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="gradOrange" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F97316" stopOpacity={0.35} />
                      <stop offset="95%" stopColor="#F97316" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#1E2130" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="month" stroke="#71717A" fontSize={11} />
                  <YAxis stroke="#71717A" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#11131B', borderColor: '#2A2E42', borderRadius: 8, fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Area type="monotone" dataKey="arquivo" name="Arquivo Oculto" stroke="#8B5CF6" fill="url(#gradViolet)" strokeWidth={2} />
                  <Area type="monotone" dataKey="neural" name="Horizonte Neural" stroke="#F97316" fill="url(#gradOrange)" strokeWidth={2} />
                  <Area type="monotone" dataKey="protocolo" name="Protocolo Urbano" stroke="#38BDF8" fill="none" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 2. Visualizações por nicho */}
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5">
            <div className="mb-4">
              <h4 className="text-sm font-semibold text-white">Visualizações Acumuladas por Nicho (em milhares)</h4>
              <p className="text-xs text-zinc-500">Distribuição de demanda observada na amostra · Demonstração</p>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={DEMO_DASHBOARD_CHARTS.viewsByNiche} layout="vertical" margin={{ left: 16 }}>
                  <CartesianGrid stroke="#1E2130" strokeDasharray="3 3" horizontal={false} />
                  <XAxis type="number" stroke="#71717A" fontSize={11} />
                  <YAxis type="category" dataKey="niche" stroke="#A1A1AA" fontSize={11} width={92} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#11131B', borderColor: '#2A2E42', borderRadius: 8, fontSize: 12 }}
                  />
                  <Bar dataKey="viewsK" name="Views (K)" fill="#7C3AED" radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 3. Desempenho dos vídeos (Viral Score vs Outlier) */}
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5">
            <div className="mb-4">
              <h4 className="text-sm font-semibold text-white">Desempenho dos Vídeos (Viral Score &amp; Outlier)</h4>
              <p className="text-xs text-zinc-500">Cálculo matemático em tempo real sobre os vídeos monitorados</p>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={videoPerfData}>
                  <CartesianGrid stroke="#1E2130" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" stroke="#71717A" fontSize={10} />
                  <YAxis stroke="#71717A" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#11131B', borderColor: '#2A2E42', borderRadius: 8, fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Bar dataKey="viralScore" name="Viral Score (0-100)" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="outlierX" name="Outlier (x mediana)" fill="#F97316" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* 4. Frequência de publicação & Comparação de concorrentes */}
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5">
            <div className="mb-4">
              <h4 className="text-sm font-semibold text-white">Frequência Semanal &amp; Engajamento Relativo</h4>
              <p className="text-xs text-zinc-500">Janelas ótimas de publicação observadas · Demonstração</p>
            </div>
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={DEMO_DASHBOARD_CHARTS.publishingCadence}>
                  <CartesianGrid stroke="#1E2130" strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="day" stroke="#71717A" fontSize={11} />
                  <YAxis stroke="#71717A" fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#11131B', borderColor: '#2A2E42', borderRadius: 8, fontSize: 12 }}
                  />
                  <Legend wrapperStyle={{ fontSize: 11 }} />
                  <Line type="monotone" dataKey="engajamento" name="Índice de Engajamento" stroke="#F97316" strokeWidth={2.5} dot={{ r: 3 }} />
                  <Line type="monotone" dataKey="videos" name="Vídeos Publicados" stroke="#8B5CF6" strokeWidth={2} dot={{ r: 3 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* 5. Comparativo direto entre concorrentes */}
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="text-sm font-semibold text-white">Comparação Entre Concorrentes Monitorados (em K)</h4>
              <p className="text-xs text-zinc-500">Média de visualizações por vídeo versus base de inscritos</p>
            </div>
            <button
              onClick={() => navigateWithDraft('channel-spy')}
              className="text-xs text-violet-400 hover:text-violet-300 font-medium cursor-pointer"
            >
              Abrir Channel Spy
            </button>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={competitorCompareData}>
                <CartesianGrid stroke="#1E2130" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="name" stroke="#71717A" fontSize={11} />
                <YAxis stroke="#71717A" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#11131B', borderColor: '#2A2E42', borderRadius: 8, fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="mediaViewsK" name="Média Views / Vídeo (K)" fill="#F97316" radius={[4, 4, 0, 0]} />
                <Bar dataKey="inscritosK" name="Inscritos (K)" fill="#7C3AED" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>
    </div>
  );
}
