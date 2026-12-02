import React, { useMemo, useState } from 'react';
import {
  Search,
  ExternalLink,
  BookmarkPlus,
  FileText,
  Kanban,
  Plus,
  Loader2,
  Trash2,
  Calculator,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_TRACKED_VIDEOS } from '../data/demoDatasets';
import {
  computeOpportunityEngineScore,
  computeViralAndOutlier,
  formatCompactNumber,
  formatDuration,
} from '../lib/intelligenceEngine';
import { api } from '../lib/api';
import { TrackedVideo } from '../types/domain';

export function ViralRadarView() {
  const {
    trackedVideos,
    saveTrackedVideo,
    deleteTrackedVideo,
    createProject,
    navigateWithDraft,
    globalSearch,
    serverStatus,
    liveYoutubeVideos,
    showToast,
  } = useApp();

  const [queryText, setQueryText] = useState('');
  const [period, setPeriod] = useState<'7d' | '30d' | '1y'>('30d');
  const [nicheFilter, setNicheFilter] = useState('Todos');
  const [countryFilter, setCountryFilter] = useState('Todos');
  const [langFilter, setLangFilter] = useState('Todos');
  const [formatFilter, setFormatFilter] = useState<'all' | 'long' | 'short'>('all');
  const [minViews, setMinViews] = useState(0);

  const [liveResults, setLiveResults] = useState<TrackedVideo[]>([]);
  const [lastLiveQuery, setLastLiveQuery] = useState<string | null>(null);
  const [searchingLive, setSearchingLive] = useState(false);
  const [liveNotice, setLiveNotice] = useState<string | null>(null);
  const [showManualModal, setShowManualModal] = useState(false);

  // Manual video entry form (real Viral Score & Outlier calculation)
  const [mTitle, setMTitle] = useState('');
  const [mChannel, setMChannel] = useState('');
  const [mNiche, setMNiche] = useState('Sobrevivência');
  const [mViews, setMViews] = useState(80000);
  const [mSubs, setMSubs] = useState(12000);
  const [mMedian, setMMedian] = useState(3500);
  const [mDaysAgo, setMDaysAgo] = useState(3);
  const [mDurationMin, setMDurationMin] = useState(12);
  const [mVideoId, setMVideoId] = useState('');

  const handleLiveYoutubeSearch = async () => {
    setSearchingLive(true);
    setLiveNotice(null);
    try {
      const regionCode = countryFilter !== 'Todos' ? countryFilter : 'BR';
      const resolvedLang =
        langFilter !== 'Todos'
          ? langFilter
          : regionCode === 'US' || regionCode === 'GB'
          ? 'en'
          : regionCode === 'ES' || regionCode === 'MX'
          ? 'es'
          : 'pt';

      const nicheQueriesEn: Record<string, string> = {
        Sobrevivência: 'survival documentary',
        Mistérios: 'unsolved mysteries documentary',
        'Inteligência artificial': 'artificial intelligence documentary',
        Finanças: 'personal finance investing economy',
        Geografia: 'geography geopolitics explained',
        História: 'ancient history documentary',
      };
      const nicheQueriesEs: Record<string, string> = {
        Sobrevivência: 'supervivencia documental',
        Mistérios: 'misterios sin resolver documental',
        'Inteligência artificial': 'inteligencia artificial documental',
        Finanças: 'finanzas personales economia',
        Geografia: 'geografia geopolitica explicada',
        História: 'historia documental',
      };

      const defaultQuery =
        resolvedLang === 'en'
          ? 'documentary mysteries explained'
          : resolvedLang === 'es'
          ? 'documental curiosidades historia'
          : 'documentário curiosidades';

      const mappedNicheQuery =
        nicheFilter === 'Todos'
          ? defaultQuery
          : resolvedLang === 'en'
          ? nicheQueriesEn[nicheFilter] || nicheFilter
          : resolvedLang === 'es'
          ? nicheQueriesEs[nicheFilter] || nicheFilter
          : nicheFilter;

      const q = queryText.trim() || mappedNicheQuery;
      const res = await api.searchYoutubeVideos({
        q,
        regionCode,
        lang: resolvedLang,
        period,
      });

      if (res.source === 'demo_required') {
        setLiveNotice(res.message || 'Configure YOUTUBE_API_KEY nos Secrets para busca ao vivo.');
        return;
      }

      const computed: TrackedVideo[] = (res.items || []).map((item: any) => {
        const calc = computeViralAndOutlier({
          views: item.views,
          publishedAt: item.publishedAt,
          channelSubscribers: item.channelSubscribers,
          channelMedianViews: item.channelMedianViews,
        });
        const opportunityScore = computeOpportunityEngineScore({
          trend: 78,
          viral: calc.viralScore,
          gap: 75,
          demand: 80,
          channelFit: 80,
          monetization: 75,
        });

        return {
          id: `yt_${item.youtubeVideoId}`,
          youtubeVideoId: item.youtubeVideoId,
          title: item.title,
          channelName: item.channelName,
          niche: nicheFilter !== 'Todos' ? nicheFilter : q.slice(0, 40),
          country: item.country,
          language: item.language,
          durationSeconds: item.durationSeconds,
          isShort: item.isShort,
          publishedAt: item.publishedAt,
          views: item.views,
          likes: item.likes,
          comments: item.comments,
          channelSubscribers: item.channelSubscribers,
          channelMedianViews: item.channelMedianViews,
          viewsPerHour: calc.viewsPerHour,
          viewsPerDay: calc.viewsPerDay,
          viralScore: calc.viralScore,
          outlierScore: calc.outlierScore,
          opportunityScore,
          classification: calc.videoClassification,
          thumbnailUrl: item.thumbnailUrl,
          dataOrigin: 'youtube_api_v3',
        };
      });
      setLiveResults(computed);
      setLastLiveQuery(queryText.trim());
      showToast(`${computed.length} vídeos reais carregados da YouTube Data API v3.`);
    } catch (err: any) {
      showToast(err?.message || 'Erro ao buscar no YouTube.', 'error');
    } finally {
      setSearchingLive(false);
    }
  };

  const handleAddManualVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mTitle.trim() || !mChannel.trim()) return;
    const publishedAt = new Date(Date.now() - Math.max(mDaysAgo, 0.2) * 86400_000).toISOString();
    const calc = computeViralAndOutlier({
      views: mViews,
      publishedAt,
      channelSubscribers: mSubs,
      channelMedianViews: mMedian,
    });
    const opScore = computeOpportunityEngineScore({
      trend: 80,
      viral: calc.viralScore,
      gap: 78,
      demand: 80,
      channelFit: 82,
      monetization: 78,
    });

    try {
      await saveTrackedVideo({
        youtubeVideoId: mVideoId.trim(),
        title: mTitle.trim(),
        channelName: mChannel.trim(),
        niche: mNiche,
        country: 'BR',
        language: 'pt',
        durationSeconds: Math.round(mDurationMin * 60),
        isShort: mDurationMin <= 1,
        publishedAt,
        views: mViews,
        likes: 0,
        comments: 0,
        channelSubscribers: mSubs,
        channelMedianViews: mMedian,
        viewsPerHour: calc.viewsPerHour,
        viewsPerDay: calc.viewsPerDay,
        viralScore: calc.viralScore,
        outlierScore: calc.outlierScore,
        opportunityScore: opScore,
        classification: calc.videoClassification,
        thumbnailUrl: '',
        dataOrigin: 'manual_entry',
      });
      setShowManualModal(false);
      setMTitle('');
      setMChannel('');
      setMVideoId('');
      showToast(`Vídeo salvo! Viral Score ${calc.viralScore} · Outlier ${calc.outlierScore}x.`);
    } catch (err: any) {
      showToast(err?.message || 'Erro ao salvar vídeo.', 'error');
    }
  };

  const combinedVideos = useMemo(() => {
    const activeLive = liveResults.length > 0 ? liveResults : liveYoutubeVideos;
    const merged =
      activeLive.length > 0 || trackedVideos.length > 0
        ? [...activeLive, ...trackedVideos]
        : [...DEMO_TRACKED_VIDEOS];
    const now = Date.now();
    const maxAgeDays = period === '7d' ? 7 : period === '30d' ? 30 : 365;
    const needle = (queryText || globalSearch).trim().toLowerCase();

    return merged
      .filter((v) => {
        if (nicheFilter !== 'Todos' && v.niche !== nicheFilter) return false;
        if (countryFilter !== 'Todos' && v.country !== countryFilter) return false;
        if (langFilter !== 'Todos' && v.language !== langFilter) return false;
        if (formatFilter === 'long' && v.isShort) return false;
        if (formatFilter === 'short' && !v.isShort) return false;
        if (v.views < minViews) return false;
        if (v.publishedAt) {
          const ageDays = (now - new Date(v.publishedAt).getTime()) / 86400_000;
          if (Number.isFinite(ageDays) && ageDays > maxAgeDays + 1) return false;
        }
        const isFreshLiveMatch =
          v.dataOrigin === 'youtube_api_v3' &&
          liveResults.length > 0 &&
          lastLiveQuery !== null &&
          queryText.trim() === lastLiveQuery &&
          !globalSearch.trim();
        if (
          needle &&
          !isFreshLiveMatch &&
          !v.title.toLowerCase().includes(needle) &&
          !v.channelName.toLowerCase().includes(needle) &&
          !v.niche.toLowerCase().includes(needle)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => b.viralScore - a.viralScore);
  }, [liveResults, lastLiveQuery, liveYoutubeVideos, trackedVideos, period, nicheFilter, countryFilter, langFilter, formatFilter, minViews, queryText, globalSearch]);

  const manualPreview = useMemo(() => {
    return computeViralAndOutlier({
      views: mViews,
      publishedAt: new Date(Date.now() - Math.max(mDaysAgo, 0.2) * 86400_000).toISOString(),
      channelSubscribers: mSubs,
      channelMedianViews: mMedian,
    });
  }, [mViews, mDaysAgo, mSubs, mMedian]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#1E2130]">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Viral Radar &amp; Outlier Detection</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Encontre vídeos dark superando a mediana histórica do canal nas janelas de 7 dias, 30 dias e 1 ano.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setShowManualModal(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171A26] border border-[#2A2E42] hover:border-violet-500 text-xs font-medium text-zinc-100 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-orange-400" />
            Analisar Vídeo Manualmente
          </button>
          <button
            onClick={handleLiveYoutubeSearch}
            disabled={searchingLive}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-xs font-medium text-white cursor-pointer"
          >
            {searchingLive ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Pesquisar YouTube ao Vivo
          </button>
        </div>
      </div>

      {liveNotice && (
        <div className="bg-[#18141F] border border-orange-500/30 rounded-xl px-4 py-3 text-xs text-orange-200 flex items-center justify-between gap-4">
          <span>{liveNotice} Enquanto isso, você pode explorar o dataset de demonstração ou analisar vídeos reais manualmente.</span>
          <button onClick={() => setLiveNotice(null)} className="text-orange-300 hover:text-white cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4 space-y-4">
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              value={queryText}
              onChange={(e) => setQueryText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleLiveYoutubeSearch();
                }
              }}
              placeholder="Palavras-chave (ex.: apagão, bunker, história, chip quântico)..."
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg pl-9 pr-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
            />
          </div>

          {/* 1 semana / 30 dias / 1 ano */}
          <div className="flex items-center gap-1 p-1 bg-[#0D0F16] border border-[#25293B] rounded-lg shrink-0">
            {[
              { id: '7d', label: '1 Semana' },
              { id: '30d', label: '30 Dias' },
              { id: '1y', label: '1 Ano' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setPeriod(p.id as any)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  period === p.id ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>

          {/* Format: Longos vs Shorts (separação obrigatória do Outlier Detector) */}
          <div className="flex items-center gap-1 p-1 bg-[#0D0F16] border border-[#25293B] rounded-lg shrink-0">
            {[
              { id: 'all', label: 'Todos' },
              { id: 'long', label: 'Longos' },
              { id: 'short', label: 'Shorts' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFormatFilter(f.id as any)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                  formatFilter === f.id ? 'bg-orange-500 text-white' : 'text-zinc-400 hover:text-white'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
          <select
            value={nicheFilter}
            onChange={(e) => setNicheFilter(e.target.value)}
            className="bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            <option value="Todos">Nicho: Todos</option>
            <option value="Sobrevivência">Sobrevivência</option>
            <option value="Mistérios">Mistérios</option>
            <option value="Inteligência artificial">Inteligência artificial</option>
            <option value="Finanças">Finanças</option>
            <option value="Geografia">Geografia</option>
            <option value="História">História</option>
          </select>

          <select
            value={countryFilter}
            onChange={(e) => setCountryFilter(e.target.value)}
            className="bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            <option value="Todos">País: Todos</option>
            <option value="BR">Brasil (BR)</option>
            <option value="US">Estados Unidos (US)</option>
            <option value="ES">Espanha (ES)</option>
          </select>

          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            className="bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            <option value="Todos">Idioma: Todos</option>
            <option value="pt">Português</option>
            <option value="en">Inglês</option>
            <option value="es">Espanhol</option>
          </select>

          <select
            value={minViews}
            onChange={(e) => setMinViews(Number(e.target.value))}
            className="bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200 focus:outline-none focus:border-violet-500"
          >
            <option value={0}>Views mínimas: Qualquer</option>
            <option value={25000}>25K+ visualizações</option>
            <option value={75000}>75K+ visualizações</option>
            <option value={150000}>150K+ visualizações</option>
          </select>
        </div>
      </div>

      {/* Results Grid */}
      {combinedVideos.length === 0 ? (
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-10 text-center space-y-4">
          <div className="space-y-1.5">
            <div className="text-sm font-medium text-white">Nenhum vídeo carregado corresponde aos filtros selecionados.</div>
            <p className="text-xs text-zinc-400">
              Busque vídeos reais no YouTube para esta combinação de nicho, país e janela temporal ou limpe os filtros.
            </p>
          </div>
          <div className="flex items-center justify-center gap-2.5 flex-wrap">
            <button
              onClick={handleLiveYoutubeSearch}
              disabled={searchingLive}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-xs font-medium text-white cursor-pointer"
            >
              {searchingLive ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
              Pesquisar estes filtros no YouTube (API v3)
            </button>
            <button
              onClick={() => {
                setQueryText('');
                setNicheFilter('Todos');
                setCountryFilter('Todos');
                setLangFilter('Todos');
                setFormatFilter('all');
                setMinViews(0);
              }}
              className="px-3.5 py-2 rounded-lg bg-[#171A26] border border-[#2A2E42] hover:border-zinc-500 text-xs text-zinc-200 cursor-pointer"
            >
              Limpar filtros
            </button>
          </div>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-5">
          {combinedVideos.map((v) => {
            const isSavedInDb = trackedVideos.some((tv) => tv.id === v.id);
            const ageDays = v.publishedAt
              ? Math.max(1, Math.round((Date.now() - new Date(v.publishedAt).getTime()) / 86400_000))
              : 1;
            return (
              <div
                key={v.id}
                className="bg-[#11131B] border border-[#222534] rounded-xl overflow-hidden flex flex-col justify-between"
              >
                <div>
                  <div className="relative h-44 bg-[#161925]">
                    {v.thumbnailUrl ? (
                      <img
                        src={v.thumbnailUrl}
                        alt={v.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500">
                        Sem thumbnail externa
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
                    <div className="absolute top-2.5 left-3 text-[11px] font-mono text-zinc-200 bg-black/65 px-2 py-0.5 rounded">
                      {v.isShort ? 'Short' : 'Longo'} · {formatDuration(v.durationSeconds)}
                    </div>
                    <div className="absolute top-2.5 right-3 text-[11px] font-mono text-zinc-200 bg-black/65 px-2 py-0.5 rounded">
                      {v.dataOrigin === 'youtube_api_v3'
                        ? 'YouTube API'
                        : v.dataOrigin === 'manual_entry'
                        ? 'Manual'
                        : 'Demo'}
                    </div>
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-xs font-mono">
                      <span className="text-violet-300 font-semibold">Viral Score {v.viralScore}/100</span>
                      <span className="text-orange-300 font-semibold">{v.outlierScore}x mediana</span>
                    </div>
                  </div>

                  <div className="p-4 space-y-3">
                    <div className="text-xs text-zinc-400">
                      {v.channelName} · {v.niche} · {v.country || 'BR'} · há {ageDays}d
                    </div>
                    <h3 className="text-sm font-semibold text-white leading-snug line-clamp-2">{v.title}</h3>

                    <div className="grid grid-cols-3 gap-2 text-xs font-mono pt-1">
                      <div>
                        <div className="text-[10px] text-zinc-500 font-sans">Views</div>
                        <div className="text-zinc-100">{formatCompactNumber(v.views)}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-500 font-sans">Velocidade</div>
                        <div className="text-zinc-100">{formatCompactNumber(v.viewsPerDay || 0)}/dia</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-zinc-500 font-sans">Views/Hora</div>
                        <div className="text-zinc-100">{formatCompactNumber(v.viewsPerHour || 0)}/h</div>
                      </div>
                    </div>

                    <div className="text-xs text-zinc-400 pt-2 border-t border-[#1E2130] flex items-center justify-between">
                      <span className="text-emerald-400 font-medium">{v.classification}</span>
                      <span className="font-mono text-[11px] text-zinc-500">
                        {formatCompactNumber(v.likes || 0)} likes · {formatCompactNumber(v.comments || 0)} coment.
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4 flex items-center gap-2">
                  <button
                    onClick={() =>
                      navigateWithDraft('script-studio', {
                        title: `Abordagem Original: ${v.title}`,
                        niche: v.niche,
                        language: v.language || 'pt',
                      })
                    }
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 text-violet-200 text-xs font-medium cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Replicar Formato
                  </button>

                  {!isSavedInDb ? (
                    <button
                      onClick={async () => {
                        await saveTrackedVideo({
                          youtubeVideoId: v.youtubeVideoId || '',
                          title: v.title,
                          channelName: v.channelName,
                          niche: v.niche,
                          country: v.country || 'BR',
                          language: v.language || 'pt',
                          durationSeconds: v.durationSeconds || 0,
                          isShort: Boolean(v.isShort),
                          publishedAt: v.publishedAt || new Date().toISOString(),
                          views: v.views,
                          likes: v.likes || 0,
                          comments: v.comments || 0,
                          channelSubscribers: v.channelSubscribers || 0,
                          channelMedianViews: v.channelMedianViews || 0,
                          viewsPerHour: v.viewsPerHour || 0,
                          viewsPerDay: v.viewsPerDay || 0,
                          viralScore: v.viralScore,
                          outlierScore: v.outlierScore,
                          opportunityScore: v.opportunityScore,
                          classification: v.classification,
                          thumbnailUrl: v.thumbnailUrl || '',
                          dataOrigin: v.dataOrigin,
                        });
                        showToast('Vídeo salvo no seu Firestore.');
                      }}
                      title="Salvar no banco"
                      className="p-2 rounded-lg bg-[#1A1D2B] hover:bg-[#25293E] text-zinc-200 cursor-pointer"
                    >
                      <BookmarkPlus className="w-4 h-4" />
                    </button>
                  ) : (
                    <button
                      onClick={() => deleteTrackedVideo(v.id)}
                      title="Remover dos salvos"
                      className="p-2 rounded-lg bg-[#1A1D2B] hover:bg-red-950/60 text-zinc-400 hover:text-red-300 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}

                  <button
                    onClick={async () => {
                      await createProject({
                        title: v.title,
                        niche: v.niche,
                        stage: 'pesquisa',
                        thumbnailUrl: v.thumbnailUrl || '',
                        notes: `Outlier ${v.outlierScore}x · Viral Score ${v.viralScore}`,
                      });
                      showToast('Enviado para Content Factory.');
                    }}
                    title="Enviar para Content Factory"
                    className="p-2 rounded-lg bg-[#1A1D2B] hover:bg-[#25293E] text-zinc-200 cursor-pointer"
                  >
                    <Kanban className="w-4 h-4" />
                  </button>

                  {v.youtubeVideoId && !v.youtubeVideoId.startsWith('dQwDemo') && (
                    <a
                      href={`https://www.youtube.com/watch?v=${encodeURIComponent(v.youtubeVideoId)}`}
                      target="_blank"
                      rel="noreferrer"
                      title="Assistir no YouTube"
                      className="p-2 rounded-lg bg-[#1A1D2B] hover:bg-[#25293E] text-zinc-200"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Manual Video Viral & Outlier Calculator Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#11131B] border border-[#262A3C] rounded-xl max-w-xl w-full p-6 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-semibold text-white flex items-center gap-2">
                <Calculator className="w-5 h-5 text-violet-400" />
                Analisar Vídeo Real (Viral Score + Outlier)
              </h3>
              <button onClick={() => setShowManualModal(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddManualVideo} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs text-zinc-400 mb-1">Título do vídeo *</label>
                  <input
                    required
                    value={mTitle}
                    onChange={(e) => setMTitle(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-sm text-white"
                    placeholder="Ex.: O que acontece se a energia acabar por 30 dias?"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Nome do canal *</label>
                  <input
                    required
                    value={mChannel}
                    onChange={(e) => setMChannel(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Nicho</label>
                  <input
                    value={mNiche}
                    onChange={(e) => setMNiche(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-sm text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Visualizações atuais</label>
                  <input
                    type="number"
                    min={0}
                    value={mViews}
                    onChange={(e) => setMViews(Number(e.target.value))}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Idade do vídeo (dias)</label>
                  <input
                    type="number"
                    min={0.1}
                    step={0.5}
                    value={mDaysAgo}
                    onChange={(e) => setMDaysAgo(Number(e.target.value))}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Inscritos do canal</label>
                  <input
                    type="number"
                    min={1}
                    value={mSubs}
                    onChange={(e) => setMSubs(Number(e.target.value))}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Mediana de views do canal</label>
                  <input
                    type="number"
                    min={1}
                    value={mMedian}
                    onChange={(e) => setMMedian(Number(e.target.value))}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">Duração (minutos)</label>
                  <input
                    type="number"
                    min={0.5}
                    step={0.5}
                    value={mDurationMin}
                    onChange={(e) => setMDurationMin(Number(e.target.value))}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-sm font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-xs text-zinc-400 mb-1">YouTube Video ID (opcional)</label>
                  <input
                    value={mVideoId}
                    onChange={(e) => setMVideoId(e.target.value)}
                    placeholder="Ex.: dQw4w9WgXcQ"
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-sm font-mono text-white"
                  />
                </div>
              </div>

              {/* Live mathematical readout */}
              <div className="bg-[#0D0F16] border border-[#222534] rounded-lg p-4 grid grid-cols-3 gap-3 text-center">
                <div>
                  <div className="text-[11px] text-zinc-500">Viral Score</div>
                  <div className="font-mono text-xl font-bold text-violet-400">{manualPreview.viralScore}/100</div>
                  <div className="text-[10px] text-zinc-400">{manualPreview.band}</div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-500">Outlier Score</div>
                  <div className="font-mono text-xl font-bold text-orange-400">{manualPreview.outlierScore}x</div>
                  <div className="text-[10px] text-zinc-400">{manualPreview.outlierBand}</div>
                </div>
                <div>
                  <div className="text-[11px] text-zinc-500">Velocidade</div>
                  <div className="font-mono text-xl font-bold text-white">
                    {formatCompactNumber(manualPreview.viewsPerDay)}/d
                  </div>
                  <div className="text-[10px] text-zinc-400">{manualPreview.videoClassification}</div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-4 py-2 text-xs text-zinc-400 hover:text-white cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium cursor-pointer"
                >
                  Salvar Análise no Firestore
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
