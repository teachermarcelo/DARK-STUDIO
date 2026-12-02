import React, { useMemo, useState } from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { Sparkles, Loader2, MessageSquareText, BookmarkPlus, Check } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_COMPETITORS, DEMO_TRACKED_VIDEOS } from '../data/demoDatasets';
import { classifyTitleStructure, formatCompactNumber } from '../lib/intelligenceEngine';
import { api } from '../lib/api';

const SAMPLE_COMMENTS = `Como armazenar água potável por mais de 6 meses sem ficar com gosto de plástico?
Quais alimentos realmente duram 2 anos sem geladeira em apartamentos pequenos?
Quanto de água uma família de 4 pessoas precisa para 15 dias sem abastecimento?
Qual filtro de água portátil realmente funciona em emergências urbanas?
Como manter a geladeira ou remédios refrigerados durante um apagão de 72 horas?
Vocês têm um checklist em PDF com todos os itens essenciais de um kit de emergência?`;

export function ChannelSpyView() {
  const { competitors, trackedVideos, saveIdea, saveStrategy, incrementAiCredit, showToast } = useApp();

  const [tab, setTab] = useState<'compare' | 'demand'>('compare');
  const pool = useMemo(() => [...competitors, ...DEMO_COMPETITORS], [competitors]);
  const [selectedIds, setSelectedIds] = useState<string[]>(() => pool.slice(0, 3).map((c) => c.id));

  const [loadingReport, setLoadingReport] = useState(false);
  const [report, setReport] = useState<{
    summary: string;
    winningPatterns: string[];
    semanticClusters: Array<{ topic: string; exampleCount: number; opportunityNote: string }>;
    contentGaps: string[];
    globalReplications: Array<{ usRefTheme: string; brAdaptation: string; culturalAngle: string }>;
  } | null>(null);

  // Demand mining state
  const [videoIdInput, setVideoIdInput] = useState('');
  const [commentsText, setCommentsText] = useState(SAMPLE_COMMENTS);
  const [miningNiche, setMiningNiche] = useState('Sobrevivência');
  const [loadingMining, setLoadingMining] = useState(false);
  const [demandClusters, setDemandClusters] = useState<
    Array<{
      topic: string;
      intensity: string;
      mentionCount: number;
      questions: string[];
      videoIdeas: string[];
      productOpportunity: string;
    }>
  >([]);

  const selectedChannels = useMemo(
    () => pool.filter((c) => selectedIds.includes(c.id)).slice(0, 5),
    [pool, selectedIds]
  );

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 5) {
        showToast('Selecione no máximo 5 canais para o comparativo.', 'info');
        return prev;
      }
      return [...prev, id];
    });
  };

  const sampleTitles = useMemo(() => {
    const names = new Set(selectedChannels.map((c) => c.name));
    const matched = [...trackedVideos, ...DEMO_TRACKED_VIDEOS].filter((v) => names.has(v.channelName));
    const source = matched.length > 0 ? matched : DEMO_TRACKED_VIDEOS;
    return source.map((v) => ({
      title: v.title,
      channel: v.channelName,
      pattern: classifyTitleStructure(v.title),
      outlierScore: v.outlierScore,
    }));
  }, [selectedChannels, trackedVideos]);

  const handleGenerateReport = async () => {
    if (selectedChannels.length === 0) {
      showToast('Selecione ao menos 1 concorrente.', 'info');
      return;
    }
    setLoadingReport(true);
    try {
      const res = await api.generateCompetitorReport({
        niche: selectedChannels[0].niche,
        competitors: selectedChannels.map((c) => ({
          name: c.name,
          subscribers: c.subscribers,
          avgViews: c.avgViews,
          postingFrequency: c.postingFrequency,
          country: c.country,
        })),
        sampleTitles: sampleTitles.map((t) => t.title),
      });
      setReport(res);
      await saveStrategy({
        title: `Relatório Channel Spy · ${selectedChannels.map((c) => c.name).slice(0, 3).join(', ')}`,
        goal: `Análise de ${selectedChannels.length} concorrentes no nicho ${selectedChannels[0].niche}`,
        summary: `${res.summary}\n\nLacunas identificadas:\n- ${(res.contentGaps || []).join('\n- ')}`,
      });
      await incrementAiCredit(1);
      showToast('Relatório competitivo gerado e salvo no Firestore.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao gerar relatório competitivo.', 'error');
    } finally {
      setLoadingReport(false);
    }
  };

  const handleFetchCommentsApi = async () => {
    if (!videoIdInput.trim()) return;
    try {
      const res = await api.fetchYoutubeComments(videoIdInput.trim());
      if (res.source === 'demo_required') {
        showToast(res.message || 'Cole os comentários manualmente abaixo.', 'info');
        return;
      }
      if (res.comments.length > 0) {
        setCommentsText(res.comments.join('\n'));
        showToast(`${res.comments.length} comentários públicos coletados.`);
      }
    } catch (err: any) {
      showToast(err?.message || 'Não foi possível coletar comentários.', 'error');
    }
  };

  const handleRunDemandMining = async () => {
    if (!commentsText.trim()) return;
    setLoadingMining(true);
    try {
      const res = await api.mineDemand({ niche: miningNiche, commentsText });
      setDemandClusters(res.clusters || []);
      await incrementAiCredit(1);
      showToast('Mineração de demandas concluída.');
    } catch (err: any) {
      showToast(err?.message || 'Erro na mineração de demandas.', 'error');
    } finally {
      setLoadingMining(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#1E2130]">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Channel Spy &amp; Audience Demand Mining</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Compare até 5 concorrentes, descubra lacunas de conteúdo na amostra e minere dúvidas reais nos comentários.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#11131B] border border-[#222534] rounded-lg">
          <button
            onClick={() => setTab('compare')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'compare' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Comparativo &amp; Content Gap (até 5)
          </button>
          <button
            onClick={() => setTab('demand')}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
              tab === 'demand' ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
            }`}
          >
            Audience Demand Mining
          </button>
        </div>
      </div>

      {tab === 'compare' ? (
        <div className="space-y-6">
          {/* Channel multi-selector */}
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-medium text-zinc-300">
                Selecione até 5 concorrentes ({selectedChannels.length}/5 selecionados)
              </div>
              <button
                onClick={handleGenerateReport}
                disabled={loadingReport}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
              >
                {loadingReport ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                Gerar Relatório: O Que Está Funcionando?
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
              {pool.slice(0, 10).map((c) => {
                const active = selectedIds.includes(c.id);
                return (
                  <button
                    key={c.id}
                    onClick={() => toggleSelect(c.id)}
                    className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                      active
                        ? 'bg-violet-600/15 border-violet-500/60 text-white'
                        : 'bg-[#0D0F16] border-[#222534] text-zinc-400 hover:text-zinc-200'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold truncate">{c.name}</span>
                      {active && <Check className="w-3.5 h-3.5 text-violet-400 shrink-0" />}
                    </div>
                    <div className="text-[11px] font-mono text-zinc-500 mt-1">
                      {formatCompactNumber(c.subscribers)} subs · {formatCompactNumber(c.avgViews)}/vid
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Comparative chart & NLP Title classification */}
          <div className="grid lg:grid-cols-12 gap-5">
            <div className="lg:col-span-7 bg-[#11131B] border border-[#222534] rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-1">Comparativo de Desempenho Relativo (K)</h3>
              <p className="text-xs text-zinc-500 mb-4">Média de visualizações por vídeo vs base de inscritos</p>
              <div className="h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={selectedChannels.map((c) => ({
                      name: c.name,
                      mediaViewsK: Math.round(c.avgViews / 1000),
                      inscritosK: Math.round(c.subscribers / 1000),
                    }))}
                  >
                    <CartesianGrid stroke="#1E2130" strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="name" stroke="#71717A" fontSize={11} />
                    <YAxis stroke="#71717A" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#11131B', borderColor: '#2A2E42', borderRadius: 8, fontSize: 12 }}
                    />
                    <Legend wrapperStyle={{ fontSize: 11 }} />
                    <Bar dataKey="mediaViewsK" name="Média Views (K)" fill="#F97316" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="inscritosK" name="Inscritos (K)" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-white">Análise NLP de Estruturas de Títulos</h3>
                <p className="text-xs text-zinc-500">Classificação automática dos títulos da amostra</p>
              </div>
              <div className="divide-y divide-[#1E2130] max-h-64 overflow-y-auto pr-1">
                {sampleTitles.map((t, idx) => (
                  <div key={idx} className="py-2.5 space-y-1">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-violet-400 font-medium">{t.pattern}</span>
                      <span className="font-mono text-orange-400">{t.outlierScore}x mediana</span>
                    </div>
                    <div className="text-xs text-zinc-200 leading-snug">{t.title}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Generated AI Report: O QUE ESTÁ FUNCIONANDO NESTE NICHO? */}
          {report && (
            <div className="bg-[#11131B] border border-violet-500/30 rounded-xl p-6 space-y-6">
              <div>
                <div className="text-xs font-mono text-violet-400">RELATÓRIO AUTOMÁTICO · AMOSTRA DE {selectedChannels.length} CANAIS</div>
                <h3 className="font-display text-xl font-bold text-white mt-1">O Que Está Funcionando Neste Nicho?</h3>
                <p className="text-sm text-zinc-300 leading-relaxed mt-2">{report.summary}</p>
              </div>

              <div className="grid md:grid-cols-2 gap-6">
                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold text-white">Padrões Editorial &amp; Títulos Vencedores</h4>
                  <ul className="space-y-2 text-xs text-zinc-300">
                    {(report.winningPatterns || []).map((p, i) => (
                      <li key={i} className="flex gap-2">
                        <span className="font-mono text-violet-400">0{i + 1}.</span>
                        <span>{p}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="space-y-2.5">
                  <h4 className="text-xs font-semibold text-white">
                    Content Gap Finder (Lacunas nos Canais Monitorados)
                  </h4>
                  <ul className="space-y-2 text-xs text-zinc-300">
                    {(report.contentGaps || []).map((gap, i) => (
                      <li key={i} className="flex items-start justify-between gap-2">
                        <span>
                          <span className="font-mono text-orange-400 mr-1.5">0{i + 1}.</span>
                          {gap}
                        </span>
                        <button
                          onClick={async () => {
                            await saveIdea({
                              title: gap,
                              niche: selectedChannels[0]?.niche || 'Geral',
                              language: 'pt',
                              status: 'saved',
                              potentialNotes: 'Lacuna detectada pelo Content Gap Finder.',
                            });
                            showToast('Lacuna salva como ideia no Firestore.');
                          }}
                          className="text-violet-400 hover:text-violet-300 shrink-0 cursor-pointer"
                          title="Salvar como ideia"
                        >
                          <BookmarkPlus className="w-4 h-4" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
                  <MessageSquareText className="w-4 h-4 text-orange-400" />
                  Audience Demand Mining — Mineração de Comentários Públicos
                </h3>
                <p className="text-xs text-zinc-400 mt-0.5">
                  Transforme perguntas reais da audiência em pautas de alta demanda e ideias de produtos digitais.
                </p>
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Nicho da análise</label>
                <input
                  value={miningNiche}
                  onChange={(e) => setMiningNiche(e.target.value)}
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="md:col-span-2 flex items-end gap-2">
                <div className="flex-1">
                  <label className="block text-zinc-400 mb-1">Coletar via YouTube Video ID (opcional com API v3)</label>
                  <input
                    value={videoIdInput}
                    onChange={(e) => setVideoIdInput(e.target.value)}
                    placeholder="Ex.: dQw4w9WgXcQ"
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 font-mono text-white"
                  />
                </div>
                <button
                  onClick={handleFetchCommentsApi}
                  className="px-3.5 py-2 rounded-lg bg-[#1A1D2B] hover:bg-[#25293E] text-zinc-200 font-medium cursor-pointer whitespace-nowrap"
                >
                  Coletar Comentários
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">
                Amostra de comentários públicos (1 por linha — pré-preenchido com exemplo demonstrativo)
              </label>
              <textarea
                rows={6}
                value={commentsText}
                onChange={(e) => setCommentsText(e.target.value)}
                className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg p-3 text-xs text-zinc-200 leading-relaxed focus:outline-none focus:border-violet-500"
              />
            </div>

            <button
              onClick={handleRunDemandMining}
              disabled={loadingMining}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
            >
              {loadingMining ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Clusterizar Demandas com IA
            </button>
          </div>

          {demandClusters.length > 0 && (
            <div className="grid md:grid-cols-2 gap-5">
              {demandClusters.map((cl, idx) => (
                <div key={idx} className="bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-xs text-orange-400 font-medium">{cl.intensity}</div>
                      <h4 className="font-display text-base font-semibold text-white mt-0.5">{cl.topic}</h4>
                    </div>
                    <div className="text-right font-mono">
                      <div className="text-lg font-bold text-white">{cl.mentionCount}</div>
                      <div className="text-[10px] text-zinc-500">menções</div>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="text-[11px] font-medium text-zinc-400">Perguntas identificadas</div>
                    <ul className="text-xs text-zinc-300 space-y-1">
                      {cl.questions.map((q, i) => (
                        <li key={i}>· {q}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-1.5 pt-2 border-t border-[#1E2130]">
                    <div className="text-[11px] font-medium text-zinc-400">Ideias de vídeos geradas</div>
                    {cl.videoIdeas.map((ideaTitle, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 text-xs text-zinc-200">
                        <span>
                          {i + 1}. {ideaTitle}
                        </span>
                        <button
                          onClick={async () => {
                            await saveIdea({
                              title: ideaTitle,
                              niche: miningNiche,
                              language: 'pt',
                              status: 'saved',
                              potentialNotes: `Demand Mining (${cl.topic}) · Produto sugerido: ${cl.productOpportunity}`,
                            });
                            showToast('Ideia salva no banco.');
                          }}
                          className="text-violet-400 hover:text-violet-300 shrink-0 cursor-pointer"
                          title="Salvar ideia"
                        >
                          <BookmarkPlus className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="text-xs text-zinc-400 pt-2 border-t border-[#1E2130]">
                    <strong className="text-zinc-200">Produto digital sugerido:</strong> {cl.productOpportunity}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
