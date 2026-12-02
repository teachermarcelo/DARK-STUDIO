import React, { useMemo, useState } from 'react';
import { Sparkles, Loader2, CheckCircle2, AlertCircle, Copy } from 'lucide-react';
import { computeExplainableSeoScore } from '../lib/intelligenceEngine';
import { api } from '../lib/api';
import { useApp } from '../context/AppContext';

export function SeoLabView() {
  const { incrementAiCredit, showToast } = useApp();

  const [niche, setNiche] = useState('Sobrevivência urbana');
  const [language, setLanguage] = useState('Português (BR)');
  const [title, setTitle] = useState('30 Dias Sem Energia Elétrica: Como Proteger Sua Casa e Família');
  const [description, setDescription] = useState(
    'Neste documentário prático analisamos o que acontece nas primeiras 72 horas e ao longo de 30 dias sem energia elétrica em grandes cidades.\n\n00:00 O primeiro impacto do apagão\n02:45 Água e armazenamento seguro\n06:20 Alimentação sem refrigeração\n10:15 Comunicação e iluminação de emergência'
  );
  const [tags, setTags] = useState(
    'energia elétrica, apagão 30 dias, sobrevivência urbana, preparação emergências, kit de sobrevivência, armazenar água'
  );

  const [loading, setLoading] = useState(false);
  const [aiResult, setAiResult] = useState<{
    improvedTitles: string[];
    optimizedDescription: string;
    suggestedTags: string[];
    chapters: string[];
    hashtags: string[];
    clarityFeedback: string;
  } | null>(null);

  const seoScore = useMemo(() => computeExplainableSeoScore(title, description, tags), [title, description, tags]);

  const handleOptimize = async () => {
    setLoading(true);
    try {
      const res = await api.optimizeSeo({ title, description, tags, niche, language });
      setAiResult(res);
      await incrementAiCredit(1);
      showToast('Sugestões de SEO geradas com IA.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao otimizar SEO.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#1E2130]">
        <h2 className="font-display text-2xl font-bold text-white">YouTube SEO Lab</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Auditoria explicável de título, descrição, capítulos, tags e correspondência com intenção de busca.
        </p>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Input Form */}
        <div className="lg:col-span-7 bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-4 text-xs">
          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-zinc-400 mb-1">Nicho</label>
              <input
                value={niche}
                onChange={(e) => setNiche(e.target.value)}
                className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">Idioma</label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
              >
                <option>Português (BR)</option>
                <option>English (US)</option>
                <option>Español</option>
              </select>
            </div>
          </div>

          <div>
            <div className="flex justify-between text-zinc-400 mb-1">
              <span>Título do Vídeo</span>
              <span className="font-mono">{title.length}/100 caracteres</span>
            </div>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2.5 text-sm text-white"
            />
          </div>

          <div>
            <div className="flex justify-between text-zinc-400 mb-1">
              <span>Descrição e Capítulos (inclua 00:00)</span>
              <span className="font-mono">{description.length} caracteres</span>
            </div>
            <textarea
              rows={7}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg p-3 text-zinc-200 leading-relaxed"
            />
          </div>

          <div>
            <label className="block text-zinc-400 mb-1">Tags / Palavras-chave (separadas por vírgula; a 1ª é o termo foco)</label>
            <textarea
              rows={3}
              value={tags}
              onChange={(e) => setTags(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg p-3 text-zinc-200"
            />
          </div>

          <button
            onClick={handleOptimize}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            Gerar Sugestões de Otimização IA
          </button>
        </div>

        {/* Explainable Score Card */}
        <div className="lg:col-span-5 bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between">
            <div>
              <div className="text-xs text-zinc-400">Pontuação SEO Explicável</div>
              <div className="font-mono text-4xl font-bold text-white mt-1">
                {seoScore.total}
                <span className="text-lg text-zinc-500">/100</span>
              </div>
            </div>
            <div className="text-[11px] text-zinc-500 max-w-[170px] text-right">
              Heurística editorial auditável. Não representa o algoritmo oficial do YouTube.
            </div>
          </div>

          <div className="divide-y divide-[#1E2130]">
            {seoScore.checks.map((c) => (
              <div key={c.label} className="py-3 space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-center gap-2 text-zinc-200 font-medium">
                    {c.passed ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-orange-400 shrink-0" />
                    )}
                    {c.label}
                  </span>
                  <span className="font-mono text-zinc-400 shrink-0">
                    {c.points}/{c.maxPoints}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-500 pl-6">{c.reason}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* AI Suggestions */}
      {aiResult && (
        <div className="bg-[#11131B] border border-violet-500/30 rounded-xl p-6 space-y-5 text-xs">
          <div className="space-y-1">
            <h3 className="font-display text-base font-semibold text-white">Recomendações de SEO Geradas pela IA</h3>
            <p className="text-zinc-300 leading-relaxed">{aiResult.clarityFeedback}</p>
          </div>

          <div className="grid md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <div className="text-zinc-400 font-medium">Títulos Mais Claros &amp; Atraentes (clique para aplicar)</div>
              <div className="space-y-1.5">
                {aiResult.improvedTitles.map((t, i) => (
                  <button
                    key={i}
                    onClick={() => {
                      setTitle(t);
                      showToast('Título aplicado ao editor SEO.');
                    }}
                    className="w-full text-left p-2.5 rounded-lg bg-[#0D0F16] hover:bg-[#171B2A] border border-[#222534] text-zinc-200 cursor-pointer"
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-zinc-400 font-medium">Capítulos Organizados</span>
                  <button
                    onClick={() => {
                      setDescription(`${aiResult.optimizedDescription}\n\n${aiResult.chapters.join('\n')}`);
                      showToast('Descrição e capítulos aplicados.');
                    }}
                    className="text-violet-400 hover:text-violet-300 cursor-pointer"
                  >
                    Aplicar descrição + capítulos
                  </button>
                </div>
                <div className="bg-[#0D0F16] p-3 rounded-lg font-mono text-[11px] text-zinc-300 space-y-1">
                  {aiResult.chapters.map((ch, i) => (
                    <div key={i}>{ch}</div>
                  ))}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-zinc-400 font-medium">Tags &amp; Hashtags Sugeridas</span>
                  <button
                    onClick={() => {
                      setTags(aiResult.suggestedTags.join(', '));
                      showToast('Tags aplicadas.');
                    }}
                    className="text-violet-400 hover:text-violet-300 inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Copy className="w-3 h-3" />
                    Aplicar tags
                  </button>
                </div>
                <p className="text-zinc-300 bg-[#0D0F16] p-3 rounded-lg">{aiResult.suggestedTags.join(', ')}</p>
                <p className="text-violet-300 mt-1.5">{aiResult.hashtags.join(' ')}</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
