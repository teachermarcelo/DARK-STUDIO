import React, { useState } from 'react';
import { CalendarRange, Sparkles, Loader2, Kanban, Trash2, FileText } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';

interface StrategyResponse {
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
}

export function StrategistView() {
  const { strategies, saveStrategy, deleteStrategy, createProject, navigateWithDraft, incrementAiCredit, showToast } =
    useApp();

  const [goal, setGoal] = useState('Atingir 1.000 inscritos e 4.000 horas de exibição em 90 dias com vídeos faceless');
  const [niche, setNiche] = useState('Sobrevivência urbana');
  const [audience, setAudience] = useState('Adultos 25–54 anos no Brasil');
  const [language, setLanguage] = useState('Português (BR)');
  const [frequency, setFrequency] = useState('3 vídeos por semana (2 longos + 1 short)');

  const [loading, setLoading] = useState(false);
  const [plan, setPlan] = useState<StrategyResponse | null>(null);

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.generateStrategy({ goal, niche, audience, language, frequency });
      setPlan(res);
      await saveStrategy({
        title: `Plano 30 Dias · ${niche}`,
        goal,
        summary: `${res.overview}\n\nCadência recomendada: ${res.recommendedFrequency}\n\nDiferenciação:\n- ${(
          res.differentiation || []
        ).join('\n- ')}`,
      });
      await incrementAiCredit(1);
      showToast('Plano estratégico de 30 dias gerado e salvo no Firestore.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao gerar estratégia.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#1E2130]">
        <h2 className="font-display text-2xl font-bold text-white">AI Content Strategist</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Informe o objetivo do seu canal e receba um plano editorial de 30 dias com calendário, formatos e
          diferenciação.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-4 text-xs">
        <div className="grid md:grid-cols-2 gap-4">
          <div className="md:col-span-2">
            <label className="block text-zinc-400 mb-1">Objetivo principal do canal *</label>
            <input
              required
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3.5 py-2.5 text-sm text-white"
            />
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">Nicho</label>
            <input
              value={niche}
              onChange={(e) => setNiche(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">Público-alvo</label>
            <input
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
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
          <div>
            <label className="block text-zinc-400 mb-1">Frequência desejada</label>
            <input
              value={frequency}
              onChange={(e) => setFrequency(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium cursor-pointer"
        >
          {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Gerar Plano Editorial de 30 Dias
        </button>
      </form>

      {plan && (
        <div className="space-y-5">
          <div className="bg-[#11131B] border border-violet-500/30 rounded-xl p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <CalendarRange className="w-5 h-5 text-violet-400" />
                Visão Estratégica — Próximos 30 Dias
              </h3>
              <span className="text-xs font-mono text-orange-400">{plan.recommendedFrequency}</span>
            </div>
            <p className="text-sm text-zinc-300 leading-relaxed">{plan.overview}</p>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              {(plan.differentiation || []).map((d, i) => (
                <div key={i} className="bg-[#0D0F16] border border-[#222534] rounded-lg p-3 text-xs text-zinc-300">
                  <span className="font-mono text-violet-400 block mb-1">Pilar 0{i + 1}</span>
                  {d}
                </div>
              ))}
            </div>
          </div>

          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {(plan.calendar || []).map((entry) => (
              <div
                key={entry.day}
                className="bg-[#11131B] border border-[#222534] rounded-xl p-4 flex flex-col justify-between gap-3 text-xs"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-violet-400">DIA {String(entry.day).padStart(2, '0')}</span>
                    <span className="text-zinc-500">{entry.format}</span>
                  </div>
                  <h4 className="text-sm font-semibold text-white leading-snug">{entry.title}</h4>
                  <div className="text-zinc-400">Tema: {entry.theme}</div>
                  <p className="text-zinc-300 leading-relaxed pt-1">{entry.hookAngle}</p>
                  <div className="text-[11px] text-orange-300 pt-1">Monetização: {entry.monetizationTieIn}</div>
                </div>
                <div className="flex items-center gap-2 pt-3 border-t border-[#1E2130]">
                  <button
                    onClick={() => navigateWithDraft('script-studio', { title: entry.title, niche, language })}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 text-violet-200 font-medium cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    Roteiro
                  </button>
                  <button
                    onClick={async () => {
                      await createProject({
                        title: entry.title,
                        niche,
                        stage: 'ideias',
                        notes: `Dia ${entry.day} · ${entry.format} · ${entry.hookAngle}`,
                      });
                      showToast('Entrega adicionada ao Content Factory.');
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#1A1D2B] hover:bg-[#25293E] text-zinc-200 font-medium cursor-pointer"
                  >
                    <Kanban className="w-3.5 h-3.5" />
                    Kanban
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Saved Strategies History */}
      <div className="space-y-3 pt-4 border-t border-[#1E2130]">
        <h3 className="font-display text-base font-semibold text-white">Planos &amp; Relatórios Salvos ({strategies.length})</h3>
        {strategies.length === 0 ? (
          <p className="text-xs text-zinc-500">Seus planos de 30 dias e relatórios competitivos ficarão arquivados aqui.</p>
        ) : (
          <div className="grid md:grid-cols-2 gap-4">
            {strategies.map((st) => (
              <div key={st.id} className="bg-[#11131B] border border-[#222534] rounded-xl p-4 space-y-2 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h4 className="text-sm font-semibold text-white">{st.title}</h4>
                    <div className="text-zinc-500 mt-0.5">{st.goal}</div>
                  </div>
                  <button
                    onClick={() => deleteStrategy(st.id)}
                    className="text-zinc-500 hover:text-red-400 cursor-pointer"
                    title="Excluir"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <p className="text-zinc-300 whitespace-pre-line line-clamp-5 leading-relaxed">{st.summary}</p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
