import React, { useEffect, useState } from 'react';
import { Sparkles, Loader2, BookmarkPlus, FileText, Kanban, Trash2, BarChart2, ChevronDown, ChevronUp } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';

interface GeneratedIdea {
  title: string;
  alternativeTitles: string[];
  hook: string;
  structure: string;
  seoDescription: string;
  keywords: string[];
  hashtags: string[];
  thumbnailConcept: string;
}

export function IdeaGeneratorView() {
  const {
    ideas,
    saveIdea,
    deleteIdea,
    createProject,
    navigateWithDraft,
    draftPayload,
    clearDraft,
    incrementAiCredit,
    showToast,
  } = useApp();

  const [niche, setNiche] = useState('Sobrevivência urbana');
  const [audience, setAudience] = useState('Adultos 25–54 interessados em preparação e documentários');
  const [language, setLanguage] = useState('Português (BR)');
  const [channelType, setChannelType] = useState('Canal Dark (Faceless Documentário)');
  const [format, setFormat] = useState('Vídeo longo (10–15 min)');
  const [count, setCount] = useState(10);

  const [loading, setLoading] = useState(false);
  const [generated, setGenerated] = useState<GeneratedIdea[]>([]);
  const [expandedIdx, setExpandedIdx] = useState<number | null>(0);
  const [analyzingIdx, setAnalyzingIdx] = useState<number | null>(null);
  const [analyses, setAnalyses] = useState<
    Record<
      number,
      {
        saturationLevel: string;
        differentiationAngles: string[];
        retentionRisks: string[];
        monetizationFit: string;
        verdict: string;
      }
    >
  >({});

  useEffect(() => {
    if (draftPayload?.niche) {
      setNiche(draftPayload.niche);
      clearDraft();
    }
  }, [draftPayload, clearDraft]);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setAnalyses({});
    try {
      const res = await api.generateIdeas({ niche, audience, language, channelType, format, count });
      setGenerated(res.ideas || []);
      setExpandedIdx(0);
      await incrementAiCredit(1);
      showToast(`${(res.ideas || []).length} ideias completas geradas com IA.`);
    } catch (err: any) {
      showToast(err?.message || 'Erro ao gerar ideias.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzePotential = async (idx: number, idea: GeneratedIdea) => {
    setAnalyzingIdx(idx);
    try {
      const res = await api.analyzeIdea({ title: idea.title, niche, hook: idea.hook });
      setAnalyses((prev) => ({ ...prev, [idx]: res }));
      await incrementAiCredit(1);
      showToast('Análise de potencial concluída.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao analisar ideia.', 'error');
    } finally {
      setAnalyzingIdx(null);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#1E2130]">
        <h2 className="font-display text-2xl font-bold text-white">AI Idea Generator</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Gere até 30 ideias originais com 10 títulos alternativos, descrição SEO, palavras-chave, gancho, estrutura e
          conceito de thumbnail.
        </p>
      </div>

      {/* Generator Config Form */}
      <form onSubmit={handleGenerate} className="bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-4">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block text-zinc-400 mb-1.5">Nicho</label>
            <input
              required
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="block text-zinc-400 mb-1.5">Público-alvo</label>
            <input
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white focus:outline-none focus:border-violet-500"
            />
          </div>
          <div>
            <label className="block text-zinc-400 mb-1.5">Idioma</label>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
            >
              <option>Português (BR)</option>
              <option>English (US)</option>
              <option>Español (LATAM)</option>
            </select>
          </div>
          <div>
            <label className="block text-zinc-400 mb-1.5">Tipo de canal</label>
            <select
              value={channelType}
              onChange={(e) => setChannelType(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
            >
              <option>Canal Dark (Faceless Documentário)</option>
              <option>Canal Dark (Curiosidades &amp; Listas)</option>
              <option>Canal Dark (História &amp; Mistérios)</option>
              <option>Canal Dark (Finanças &amp; Macro)</option>
              <option>Canal Educacional / Narrado</option>
            </select>
          </div>
          <div>
            <label className="block text-zinc-400 mb-1.5">Formato do vídeo</label>
            <select
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
            >
              <option>Vídeo longo (10–15 min)</option>
              <option>Documentário profundo (20–30 min)</option>
              <option>YouTube Shorts (45–60s)</option>
              <option>Lista rápida (6–8 min)</option>
            </select>
          </div>
          <div>
            <label className="block text-zinc-400 mb-1.5">Quantidade de ideias</label>
            <select
              value={count}
              onChange={(e) => setCount(Number(e.target.value))}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200 font-mono"
            >
              <option value={5}>5 ideias (rápido)</option>
              <option value={10}>10 ideias (equilibrado)</option>
              <option value={20}>20 ideias</option>
              <option value={30}>30 ideias (lote completo)</option>
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-xs font-medium cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          {loading ? `Gerando ${count} ideias com IA...` : `Gerar ${count} Ideias Completas`}
        </button>
      </form>

      {/* Generated Results */}
      {generated.length > 0 && (
        <div className="space-y-3">
          <h3 className="font-display text-base font-semibold text-white">
            Ideias Geradas nesta Sessão ({generated.length})
          </h3>
          {generated.map((idea, idx) => {
            const isOpen = expandedIdx === idx;
            const analysis = analyses[idx];
            return (
              <div key={idx} className="bg-[#11131B] border border-[#222534] rounded-xl overflow-hidden">
                <div
                  onClick={() => setExpandedIdx(isOpen ? null : idx)}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-[#151824] cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="text-[11px] font-mono text-zinc-500">
                      #{String(idx + 1).padStart(2, '0')} · {niche} · {format}
                    </div>
                    <h4 className="text-sm font-semibold text-white mt-0.5">{idea.title}</h4>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleAnalyzePotential(idx, idea);
                      }}
                      disabled={analyzingIdx === idx}
                      className="px-2.5 py-1.5 rounded-lg bg-orange-500/15 hover:bg-orange-500/25 text-orange-300 text-xs font-medium inline-flex items-center gap-1 cursor-pointer"
                    >
                      {analyzingIdx === idx ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <BarChart2 className="w-3.5 h-3.5" />
                      )}
                      Analisar Potencial
                    </button>
                    <button
                      onClick={async (e) => {
                        e.stopPropagation();
                        await saveIdea({
                          title: idea.title,
                          niche,
                          language,
                          format,
                          hook: idea.hook,
                          structure: idea.structure,
                          seoDescription: idea.seoDescription,
                          thumbnailConcept: idea.thumbnailConcept,
                          alternativeTitles: idea.alternativeTitles,
                          keywords: idea.keywords,
                          hashtags: idea.hashtags,
                          potentialNotes: analysis ? `${analysis.saturationLevel} — ${analysis.verdict}` : '',
                          status: 'saved',
                        });
                        showToast('Ideia salva na sua biblioteca Firestore.');
                      }}
                      className="p-2 rounded-lg bg-[#1A1D2B] hover:bg-[#25293E] text-zinc-200 cursor-pointer"
                      title="Salvar ideia"
                    >
                      <BookmarkPlus className="w-4 h-4" />
                    </button>
                    {isOpen ? <ChevronUp className="w-4 h-4 text-zinc-400" /> : <ChevronDown className="w-4 h-4 text-zinc-400" />}
                  </div>
                </div>

                {isOpen && (
                  <div className="px-5 pb-5 pt-3 border-t border-[#1E2130] space-y-4 text-xs">
                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="text-zinc-400 font-medium">Gancho Inicial (primeiros 15s)</div>
                        <p className="text-zinc-200 leading-relaxed bg-[#0D0F16] p-3 rounded-lg">{idea.hook}</p>
                      </div>
                      <div className="space-y-1.5">
                        <div className="text-zinc-400 font-medium">Conceito Visual de Thumbnail</div>
                        <p className="text-zinc-200 leading-relaxed bg-[#0D0F16] p-3 rounded-lg">
                          {idea.thumbnailConcept}
                        </p>
                      </div>
                    </div>

                    <div className="grid md:grid-cols-2 gap-4">
                      <div className="space-y-1.5">
                        <div className="text-zinc-400 font-medium">10 Títulos Alternativos</div>
                        <ol className="space-y-1 text-zinc-300 bg-[#0D0F16] p-3 rounded-lg">
                          {(idea.alternativeTitles || []).map((t, i) => (
                            <li key={i}>
                              <span className="font-mono text-zinc-500 mr-1.5">{i + 1}.</span>
                              {t}
                            </li>
                          ))}
                        </ol>
                      </div>
                      <div className="space-y-3">
                        <div className="space-y-1">
                          <div className="text-zinc-400 font-medium">Estrutura do Conteúdo</div>
                          <p className="text-zinc-300 leading-relaxed bg-[#0D0F16] p-3 rounded-lg whitespace-pre-line">
                            {idea.structure}
                          </p>
                        </div>
                        <div className="space-y-1">
                          <div className="text-zinc-400 font-medium">Descrição SEO</div>
                          <p className="text-zinc-300 leading-relaxed bg-[#0D0F16] p-3 rounded-lg">{idea.seoDescription}</p>
                        </div>
                        <div className="text-zinc-400">
                          Palavras-chave: <span className="text-zinc-200">{(idea.keywords || []).join(' · ')}</span>
                        </div>
                        <div className="text-zinc-400">
                          Hashtags: <span className="text-violet-300">{(idea.hashtags || []).join(' ')}</span>
                        </div>
                      </div>
                    </div>

                    {analysis && (
                      <div className="bg-[#151322] border border-violet-500/30 rounded-lg p-4 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-white">Análise de Potencial &amp; Diferenciação</span>
                          <span className="font-mono text-orange-400">Saturação: {analysis.saturationLevel}</span>
                        </div>
                        <p className="text-zinc-300 leading-relaxed">{analysis.verdict}</p>
                        <div className="grid md:grid-cols-2 gap-3 pt-1">
                          <div>
                            <div className="text-zinc-400 font-medium mb-1">Ângulos de Diferenciação</div>
                            <ul className="space-y-1 text-zinc-300">
                              {analysis.differentiationAngles.map((a, i) => (
                                <li key={i}>· {a}</li>
                              ))}
                            </ul>
                          </div>
                          <div>
                            <div className="text-zinc-400 font-medium mb-1">Riscos de Retenção &amp; Mitigação</div>
                            <ul className="space-y-1 text-zinc-300">
                              {analysis.retentionRisks.map((r, i) => (
                                <li key={i}>· {r}</li>
                              ))}
                            </ul>
                          </div>
                        </div>
                        <div className="text-zinc-300 pt-1">
                          <strong className="text-zinc-100">Encaixe de Monetização:</strong> {analysis.monetizationFit}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-2">
                      <button
                        onClick={() =>
                          navigateWithDraft('script-studio', {
                            title: idea.title,
                            niche,
                            language,
                            hook: idea.hook,
                          })
                        }
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium cursor-pointer"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        Escrever Roteiro
                      </button>
                      <button
                        onClick={async () => {
                          await createProject({
                            title: idea.title,
                            niche,
                            stage: 'ideias',
                            notes: idea.hook,
                          });
                          showToast('Enviada para o Content Factory.');
                        }}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A1D2B] hover:bg-[#25293E] text-zinc-200 font-medium cursor-pointer"
                      >
                        <Kanban className="w-3.5 h-3.5" />
                        Enviar para Fábrica
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Saved Ideas Library (Firestore persisted) */}
      <div className="space-y-3 pt-4 border-t border-[#1E2130]">
        <h3 className="font-display text-base font-semibold text-white">Biblioteca de Ideias Salvas ({ideas.length})</h3>
        {ideas.length === 0 ? (
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-8 text-center text-xs text-zinc-400">
            Nenhuma ideia salva ainda. Gere ideias acima ou salve lacunas do Channel Spy.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ideas.map((item) => (
              <div
                key={item.id}
                className="bg-[#11131B] border border-[#222534] rounded-xl p-4 flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="text-[11px] text-zinc-500">
                    {item.niche} · {item.language} · {item.status}
                  </div>
                  <h4 className="text-sm font-semibold text-white leading-snug">{item.title}</h4>
                  {item.hook && <p className="text-xs text-zinc-400 line-clamp-2">{item.hook}</p>}
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-[#1E2130]">
                  <button
                    onClick={() =>
                      navigateWithDraft('script-studio', {
                        title: item.title,
                        niche: item.niche,
                        language: item.language,
                        hook: item.hook,
                      })
                    }
                    className="text-xs font-medium text-violet-400 hover:text-violet-300 cursor-pointer"
                  >
                    Abrir no Script Studio
                  </button>
                  <button
                    onClick={() => deleteIdea(item.id)}
                    className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                    title="Excluir ideia"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
