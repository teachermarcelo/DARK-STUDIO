import React, { useMemo, useState } from 'react';
import { Compass, Sparkles, ChevronDown, ChevronUp } from 'lucide-react';
import { DEMO_NICHES } from '../data/demoDatasets';
import { computeNicheOpportunityScore, formatCompactNumber } from '../lib/intelligenceEngine';
import { useApp } from '../context/AppContext';

export function NicheFinderView() {
  const { navigateWithDraft, globalSearch } = useApp();

  const [search, setSearch] = useState('');
  const [compFilter, setCompFilter] = useState<'Todos' | 'Baixa' | 'Média' | 'Alta'>('Todos');
  const [diffFilter, setDiffFilter] = useState<'Todos' | 'Baixa' | 'Média' | 'Alta'>('Todos');
  const [sortBy, setSortBy] = useState<'nos' | 'trend' | 'monetization'>('nos');
  const [expandedId, setExpandedId] = useState<string | null>(DEMO_NICHES[0].id);

  const ranked = useMemo(() => {
    const needle = (search || globalSearch).trim().toLowerCase();
    return DEMO_NICHES.map((n) => ({
      ...n,
      nos: computeNicheOpportunityScore(n),
    }))
      .filter((n) => {
        if (compFilter !== 'Todos' && n.competitionLevel !== compFilter) return false;
        if (diffFilter !== 'Todos' && n.productionDifficulty !== diffFilter) return false;
        if (
          needle &&
          !n.name.toLowerCase().includes(needle) &&
          !n.subNiches.some((s) => s.toLowerCase().includes(needle))
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'trend') return b.trendScore - a.trendScore;
        if (sortBy === 'monetization') return b.monetizationPotential - a.monetizationPotential;
        return b.nos - a.nos;
      });
  }, [search, globalSearch, compFilter, diffFilter, sortBy]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#1E2130]">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Niche Finder — Inteligência de Nichos</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Ranking das 16 categorias iniciais e subnichos pelo Niche Opportunity Score (
            <code className="font-mono text-xs text-violet-300">NOS = 100(0.25T + 0.25O + 0.20C + 0.15D + 0.15M)</code>
            ).
          </p>
        </div>
        <div className="text-xs text-zinc-500">
          Base demonstrativa qualitativa · Não apresenta estimativas de faturamento como dado real.
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Buscar nicho ou subnicho (ex.: apagão, estoicismo)..."
          className="bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
        />
        <select
          value={compFilter}
          onChange={(e) => setCompFilter(e.target.value as any)}
          className="bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
        >
          <option value="Todos">Concorrência: Todas</option>
          <option value="Baixa">Concorrência Baixa</option>
          <option value="Média">Concorrência Média</option>
          <option value="Alta">Concorrência Alta</option>
        </select>
        <select
          value={diffFilter}
          onChange={(e) => setDiffFilter(e.target.value as any)}
          className="bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
        >
          <option value="Todos">Dificuldade de produção: Todas</option>
          <option value="Baixa">Baixa</option>
          <option value="Média">Média</option>
          <option value="Alta">Alta</option>
        </select>
        <select
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as any)}
          className="bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
        >
          <option value="nos">Ordenar por: Opportunity Score (NOS)</option>
          <option value="trend">Ordenar por: Tendência de Crescimento</option>
          <option value="monetization">Ordenar por: Potencial de Produtos Digitais</option>
        </select>
      </div>

      {/* Ranking list */}
      <div className="space-y-3">
        {ranked.map((n, index) => {
          const isOpen = expandedId === n.id;
          return (
            <div key={n.id} className="bg-[#11131B] border border-[#222534] rounded-xl overflow-hidden">
              <div
                onClick={() => setExpandedId(isOpen ? null : n.id)}
                className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-[#151824] transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <span className="font-mono text-xs text-zinc-500 w-6">#{String(index + 1).padStart(2, '0')}</span>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white flex items-center gap-2">
                      <Compass className="w-4 h-4 text-violet-400 shrink-0" />
                      <span>{n.name}</span>
                    </div>
                    <div className="text-xs text-zinc-500 mt-0.5 truncate">
                      {n.subNiches.slice(0, 3).join(' · ')}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-6 text-xs">
                  <div>
                    <div className="text-[10px] text-zinc-500">Vídeos / Canais</div>
                    <div className="font-mono text-zinc-200">
                      {formatCompactNumber(n.volumeVideos)} · {n.relevantChannels} ch
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500">Concorrência</div>
                    <div
                      className={
                        n.competitionLevel === 'Média'
                          ? 'text-orange-400 font-medium'
                          : n.competitionLevel === 'Baixa'
                          ? 'text-emerald-400 font-medium'
                          : 'text-zinc-300 font-medium'
                      }
                    >
                      {n.competitionLevel}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500">Produção</div>
                    <div className="text-zinc-200">{n.productionDifficulty}</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-zinc-500">Produtos Digitais</div>
                    <div className="font-mono text-zinc-200">{Math.round(n.monetizationPotential * 100)}/100</div>
                  </div>
                  <div className="text-right min-w-[68px]">
                    <div className="text-[10px] text-zinc-500">NOS</div>
                    <div className="font-mono text-lg font-bold text-violet-400">{n.nos}</div>
                  </div>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 text-zinc-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-zinc-400" />
                  )}
                </div>
              </div>

              {isOpen && (
                <div className="px-5 pb-5 pt-3 border-t border-[#1E2130] grid md:grid-cols-3 gap-5 text-xs">
                  <div className="space-y-2">
                    <div className="text-zinc-400 font-medium">Subnichos de Entrada</div>
                    <ul className="space-y-1 text-zinc-200">
                      {n.subNiches.map((sub) => (
                        <li key={sub}>· {sub}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="space-y-2">
                    <div className="text-zinc-400 font-medium">Potencial de Produtos Digitais (Qualitativo)</div>
                    <ul className="space-y-1 text-zinc-200">
                      {n.digitalProductIdeas.map((prod) => (
                        <li key={prod}>· {prod}</li>
                      ))}
                    </ul>
                    <div className="text-[11px] text-zinc-500 pt-1">Idiomas fortes: {n.languagesStrong.join(' · ')}</div>
                  </div>

                  <div className="flex flex-col justify-between gap-3">
                    <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
                      <div className="bg-[#0D0F16] p-2 rounded">Tendência: {Math.round(n.trendScore * 100)}</div>
                      <div className="bg-[#0D0F16] p-2 rounded">Outliers: {Math.round(n.outlierFrequency * 100)}</div>
                      <div className="bg-[#0D0F16] p-2 rounded">Lacuna: {Math.round(n.competitiveOpportunity * 100)}</div>
                      <div className="bg-[#0D0F16] p-2 rounded">Demanda: {Math.round(n.observedDemand * 100)}</div>
                    </div>
                    <button
                      onClick={() => navigateWithDraft('idea-generator', { niche: n.name })}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Gerar 30 Ideias para {n.name}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
