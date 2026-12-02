import React, { useMemo, useState } from 'react';
import { Sparkles, Globe2, TrendingUp, Calculator, FileText, Kanban, Loader2, ShieldAlert } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_TRACKED_VIDEOS, DEMO_TREND_RADAR } from '../data/demoDatasets';
import { computeOpportunityEngineScore, computeTrendVelocity } from '../lib/intelligenceEngine';
import { api } from '../lib/api';

export function OpportunityEngineView() {
  const { trackedVideos, channels, activeChannelId, navigateWithDraft, createProject, showToast, incrementAiCredit } =
    useApp();

  const [tab, setTab] = useState<'reports' | 'trends' | 'global' | 'simulator'>('reports');

  // Interactive Opportunity Score simulator state
  const [simTopic, setSimTopic] = useState('Como sobreviver a 30 dias sem energia elétrica');
  const [simT, setSimT] = useState(92);
  const [simV, setSimV] = useState(95);
  const [simG, setSimG] = useState(88);
  const [simD, setSimD] = useState(90);
  const [simF, setSimF] = useState(86);
  const [simM, setSimM] = useState(84);

  const simScore = computeOpportunityEngineScore({
    trend: simT,
    viral: simV,
    gap: simG,
    demand: simD,
    channelFit: simF,
    monetization: simM,
  });

  // Global Content Replication AI state
  const [usTitle, setUsTitle] = useState('How to Build an Emergency Survival Kit Under $100');
  const [targetNiche, setTargetNiche] = useState('Sobrevivência');
  const [loadingGlobal, setLoadingGlobal] = useState(false);
  const [globalResult, setGlobalResult] = useState<{
    summary: string;
    globalReplications: Array<{ usRefTheme: string; brAdaptation: string; culturalAngle: string }>;
  } | null>(null);

  const allVideos = useMemo(() => [...trackedVideos, ...DEMO_TRACKED_VIDEOS], [trackedVideos]);

  const rankedOpportunities = useMemo(() => {
    return [...allVideos]
      .sort((a, b) => b.opportunityScore - a.opportunityScore)
      .slice(0, 6)
      .map((v, idx) => ({
        reportCode: `OPPORTUNITY REPORT #${String(idx + 1).padStart(3, '0')}`,
        video: v,
        confidence: v.dataOrigin === 'youtube_api_v3' ? 'Alta (YouTube Data API v3)' : v.dataOrigin === 'manual_entry' ? 'Média (Entrada manual)' : 'Demonstrativa (Dataset ilustrativo)',
        recommendation:
          v.durationSeconds && v.durationSeconds > 600
            ? 'Produzir documentário narrado de 12 a 15 minutos com gancho de hipótese nos primeiros 15s, dados verificados e oferta de checklist digital na descrição.'
            : 'Explorar versão expandida em vídeo longo (10+ min) aprofundando o gancho que performou acima da mediana.',
      }));
  }, [allVideos]);

  const activeChannel = channels.find((c) => c.id === activeChannelId);

  const handleGlobalReplication = async () => {
    if (!usTitle.trim()) return;
    setLoadingGlobal(true);
    try {
      const res = await api.generateCompetitorReport({
        niche: targetNiche,
        competitors: [{ name: 'Referência Internacional (EN-US)', country: 'US', niche: targetNiche }],
        sampleTitles: [usTitle],
      });
      setGlobalResult({
        summary: res.summary,
        globalReplications: res.globalReplications || [],
      });
      await incrementAiCredit(1);
      showToast('Adaptação cultural gerada com sucesso.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao gerar replicação global.', 'error');
    } finally {
      setLoadingGlobal(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#1E2130]">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Dark Intelligence &amp; Opportunity Engine</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Motor de decisão transparente: une Viral Score, Outlier Detection, Trend Velocity e lacunas competitivas com
            justificativa auditável.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#11131B] border border-[#222534] rounded-lg overflow-x-auto">
          {[
            { id: 'reports', label: 'Relatórios Prioritários' },
            { id: 'trends', label: 'Trend Radar' },
            { id: 'global', label: 'Global Replication' },
            { id: 'simulator', label: 'Simulador de Fórmula' },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id as any)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap transition-colors cursor-pointer ${
                tab === t.id ? 'bg-violet-600 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Formula transparency banner */}
      <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2.5 text-zinc-300">
          <Calculator className="w-4 h-4 text-violet-400 shrink-0" />
          <span>
            Fórmula Opportunity Score:{' '}
            <code className="font-mono text-violet-300">OS = 100 × (0.20T + 0.20V + 0.20G + 0.15D + 0.15F + 0.10M)</code>
          </span>
        </div>
        <div className="text-zinc-500 flex items-center gap-1.5">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span>Pontuações são prioridades analíticas, não garantias de viralização.</span>
        </div>
      </div>

      {tab === 'reports' && (
        <div className="grid lg:grid-cols-2 gap-5">
          {rankedOpportunities.map((item) => (
            <article
              key={item.video.id}
              className="bg-[#11131B] border border-[#222534] rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-mono text-xs text-zinc-400">
                    {item.reportCode} · {item.video.niche}
                  </span>
                  <span className="font-mono text-lg font-bold text-violet-400">{item.video.opportunityScore}/100</span>
                </div>

                <h3 className="font-display text-base font-semibold text-white leading-snug">{item.video.title}</h3>

                <div className="grid grid-cols-4 gap-2 pt-1 text-center">
                  <div className="bg-[#161925] rounded-lg p-2.5">
                    <div className="text-[11px] text-zinc-500">Viral Score</div>
                    <div className="font-mono text-sm font-semibold text-white mt-0.5">{item.video.viralScore}</div>
                  </div>
                  <div className="bg-[#161925] rounded-lg p-2.5">
                    <div className="text-[11px] text-zinc-500">Outlier</div>
                    <div className="font-mono text-sm font-semibold text-orange-400 mt-0.5">
                      {item.video.outlierScore}x
                    </div>
                  </div>
                  <div className="bg-[#161925] rounded-lg p-2.5">
                    <div className="text-[11px] text-zinc-500">Views/Dia</div>
                    <div className="font-mono text-sm font-semibold text-white mt-0.5">
                      {(item.video.viewsPerDay || 0).toLocaleString('pt-BR')}
                    </div>
                  </div>
                  <div className="bg-[#161925] rounded-lg p-2.5">
                    <div className="text-[11px] text-zinc-500">Classe</div>
                    <div className="text-[11px] font-medium text-emerald-400 mt-1 truncate">
                      {item.video.classification}
                    </div>
                  </div>
                </div>

                <div className="text-xs text-zinc-300 leading-relaxed pt-1">
                  <strong className="text-zinc-100">Recomendação editorial:</strong> {item.recommendation}
                </div>

                <div className="text-[11px] text-zinc-500 space-y-0.5 pt-1 border-t border-[#1E2130]">
                  <div>Origem &amp; Confiança: {item.confidence}</div>
                  <div>
                    Limitação: Métricas públicas não incluem CTR ou retenção privada do concorrente.
                    {activeChannel ? ` Canal-alvo: ${activeChannel.name}.` : ''}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2.5 pt-2">
                <button
                  onClick={() =>
                    navigateWithDraft('script-studio', {
                      title: item.video.title,
                      niche: item.video.niche,
                      language: item.video.language || 'pt',
                    })
                  }
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium transition-colors cursor-pointer"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Enviar para Script Studio
                </button>
                <button
                  onClick={async () => {
                    await createProject({
                      title: item.video.title,
                      niche: item.video.niche,
                      stage: 'ideias',
                      thumbnailUrl: item.video.thumbnailUrl || '',
                      notes: `Criado via ${item.reportCode} (OS ${item.video.opportunityScore}/100).`,
                    });
                    showToast('Projeto adicionado ao Content Factory.');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1A1D2B] hover:bg-[#23273A] text-zinc-200 text-xs font-medium transition-colors cursor-pointer"
                >
                  <Kanban className="w-3.5 h-3.5" />
                  Content Factory
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {tab === 'trends' && (
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-base font-semibold text-white">Trend Radar — Velocidade de Tendência</h3>
              <p className="text-xs text-zinc-400">
                Fórmula: <code className="font-mono text-violet-300">TV = (Mt - Mt-1) / max(Mt-1, ε)</code> · Dados
                ilustrativos de demonstração.
              </p>
            </div>
          </div>

          <div className="divide-y divide-[#1E2130]">
            {DEMO_TREND_RADAR.map((row) => {
              const tv = computeTrendVelocity(row.currentVol, row.prevVol);
              return (
                <div key={row.topic} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="text-sm font-medium text-white flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-orange-400" />
                      {row.topic}
                    </div>
                    <div className="text-xs text-zinc-500">
                      {row.status} · Janela atual: <span className="font-mono">{row.currentVol}</span> vs anterior:{' '}
                      <span className="font-mono">{row.prevVol}</span> · Demonstração
                    </div>
                  </div>
                  <div className="flex items-center gap-6 shrink-0">
                    <div className="text-right">
                      <div className="text-[11px] text-zinc-500">Trend Velocity</div>
                      <div className="font-mono text-sm font-semibold text-emerald-400">+{tv}%</div>
                    </div>
                    <div className="w-28">
                      <div className="flex justify-between text-[11px] font-mono mb-1">
                        <span className="text-zinc-500">Índice</span>
                        <span className="text-white">{row.index}</span>
                      </div>
                      <div className="h-2 bg-[#1A1D2B] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-violet-600 to-orange-500"
                          style={{ width: `${row.index}%` }}
                        />
                      </div>
                    </div>
                    <button
                      onClick={() => navigateWithDraft('idea-generator', { title: row.topic, niche: row.topic })}
                      className="px-3 py-1.5 text-xs font-medium rounded-lg bg-[#1A1D2B] hover:bg-[#24283B] text-zinc-100 cursor-pointer"
                    >
                      Gerar Ideias
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'global' && (
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-6 space-y-5">
          <div className="space-y-1">
            <h3 className="font-display text-base font-semibold text-white flex items-center gap-2">
              <Globe2 className="w-4 h-4 text-violet-400" />
              Global Content Replication (Adaptação Cultural EN → PT-BR)
            </h3>
            <p className="text-xs text-zinc-400">
              Identifique conceitos validados em inglês e crie uma abordagem original adaptada à realidade brasileira —
              sem tradução literal ou cópia.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs text-zinc-400 mb-1.5">Tema ou título internacional de referência</label>
              <input
                value={usTitle}
                onChange={(e) => setUsTitle(e.target.value)}
                className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
                placeholder="Ex.: How to Build an Emergency Survival Kit"
              />
            </div>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Nicho</label>
              <input
                value={targetNiche}
                onChange={(e) => setTargetNiche(e.target.value)}
                className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-violet-500"
              />
            </div>
          </div>

          <button
            onClick={handleGlobalReplication}
            disabled={loadingGlobal}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
          >
            {loadingGlobal ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Gerar Adaptações Originais para PT-BR
          </button>

          {globalResult && (
            <div className="pt-4 border-t border-[#1E2130] space-y-4">
              <p className="text-sm text-zinc-300 leading-relaxed">{globalResult.summary}</p>
              <div className="grid md:grid-cols-3 gap-4">
                {globalResult.globalReplications.map((rep, idx) => (
                  <div key={idx} className="bg-[#161925] border border-[#25293B] rounded-xl p-4 space-y-2.5">
                    <div className="text-[11px] text-zinc-500">Referência EUA</div>
                    <div className="text-xs text-zinc-300">{rep.usRefTheme}</div>
                    <div className="text-[11px] text-orange-400 pt-1">Oportunidade Brasil</div>
                    <div className="text-sm font-semibold text-white">{rep.brAdaptation}</div>
                    <p className="text-xs text-zinc-400 leading-relaxed">{rep.culturalAngle}</p>
                    <button
                      onClick={() =>
                        navigateWithDraft('script-studio', { title: rep.brAdaptation, niche: targetNiche, language: 'pt' })
                      }
                      className="mt-2 w-full py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 text-violet-200 text-xs font-medium cursor-pointer"
                    >
                      Criar Roteiro Adaptado
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {tab === 'simulator' && (
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-6 grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <h3 className="font-display text-base font-semibold text-white">Simulador Calibrável do Opportunity Score</h3>
            <div>
              <label className="block text-xs text-zinc-400 mb-1.5">Tema em avaliação</label>
              <input
                value={simTopic}
                onChange={(e) => setSimTopic(e.target.value)}
                className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3.5 py-2 text-sm text-white focus:outline-none focus:border-violet-500"
              />
            </div>

            {[
              { label: 'T · Tendência (20%)', val: simT, set: setSimT },
              { label: 'V · Potencial Viral Relativo (20%)', val: simV, set: setSimV },
              { label: 'G · Lacuna Competitiva (20%)', val: simG, set: setSimG },
              { label: 'D · Demanda do Público (15%)', val: simD, set: setSimD },
              { label: 'F · Compatibilidade com o Canal (15%)', val: simF, set: setSimF },
              { label: 'M · Potencial de Monetização Qualitativo (10%)', val: simM, set: setSimM },
            ].map((s) => (
              <div key={s.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-zinc-300">{s.label}</span>
                  <span className="font-mono text-violet-300">{s.val}/100</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={s.val}
                  onChange={(e) => s.set(Number(e.target.value))}
                  className="w-full accent-violet-500"
                />
              </div>
            ))}
          </div>

          <div className="lg:col-span-5 bg-[#0D0F16] border border-[#222534] rounded-xl p-6 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="text-xs text-zinc-500">Pontuação Calculada</div>
              <div className="font-mono text-5xl font-bold text-white">
                {simScore}
                <span className="text-xl text-zinc-500">/100</span>
              </div>
              <div className="text-sm font-medium text-orange-400">
                {simScore >= 85
                  ? 'Prioridade Excepcional'
                  : simScore >= 70
                  ? 'Alta Prioridade'
                  : simScore >= 50
                  ? 'Prioridade Moderada'
                  : 'Baixa Prioridade'}
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed pt-2">
                Tema: <strong className="text-zinc-200">{simTopic}</strong>. Use esta avaliação para priorizar sua fila
                de roteiros no Content Factory.
              </p>
            </div>

            <button
              onClick={() => navigateWithDraft('script-studio', { title: simTopic, niche: targetNiche })}
              className="mt-6 w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium cursor-pointer"
            >
              Transformar em Roteiro no Script Studio
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
