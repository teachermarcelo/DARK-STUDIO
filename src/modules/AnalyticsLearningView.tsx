import React from 'react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { ShieldCheck, Info, BrainCircuit } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_DASHBOARD_CHARTS } from '../data/demoDatasets';
import { formatCompactNumber } from '../lib/intelligenceEngine';

export function AnalyticsLearningView() {
  const { channels, projects, navigateWithDraft } = useApp();

  const totalSubs = channels.reduce((sum, c) => sum + (c.subscribers || 0), 0);
  const totalMonthlyViews = channels.reduce((sum, c) => sum + (c.monthlyViews || 0), 0);
  const totalWatchHours = channels.reduce((sum, c) => sum + (c.watchHours || 0), 0);
  const publishedProjects = projects.filter((p) => p.stage === 'publicado').length;

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#1E2130]">
        <h2 className="font-display text-2xl font-bold text-white">YouTube Analytics &amp; Learning Engine</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Separação rigorosa entre métricas informadas dos seus canais, dados oficiais via YouTube Analytics API
          autorizada e projeções demonstrativas.
        </p>
      </div>

      {/* Clear data classification banner */}
      <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5 grid md:grid-cols-3 gap-4 text-xs">
        <div className="space-y-1">
          <div className="text-emerald-400 font-semibold flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4" />
            Dados Informados (Seus Canais)
          </div>
          <p className="text-zinc-400 leading-relaxed">
            Inscritos, visualizações mensais e horas de exibição cadastrados no seu Multi-Channel Manager (salvos no
            Firestore).
          </p>
        </div>
        <div className="space-y-1">
          <div className="text-orange-400 font-semibold flex items-center gap-1.5">
            <Info className="w-4 h-4" />
            YouTube Analytics API Oficial (Indisponível sem OAuth)
          </div>
          <p className="text-zinc-400 leading-relaxed">
            Impressões, CTR real, retenção minuto a minuto, origem de tráfego e receita oficial exigem autorização OAuth
            do proprietário do canal.
          </p>
        </div>
        <div className="space-y-1">
          <div className="text-violet-400 font-semibold flex items-center gap-1.5">
            <BrainCircuit className="w-4 h-4" />
            Learning Engine (Demonstração)
          </div>
          <p className="text-zinc-400 leading-relaxed">
            Compara formatos publicados (cenários hipotéticos, listas, tutoriais) para calibrar os pesos do Opportunity
            Engine quando houver amostra suficiente (&ge; 20 vídeos).
          </p>
        </div>
      </div>

      {/* User's Own Channels Metrics */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="font-display text-base font-semibold text-white">
            Métricas Consolidadas dos Seus Canais ({channels.length})
          </h3>
          <button
            onClick={() => navigateWithDraft('channels')}
            className="text-xs text-violet-400 hover:text-violet-300 font-medium cursor-pointer"
          >
            Gerenciar canais
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4">
            <div className="text-xs text-zinc-400">Inscritos (Informado)</div>
            <div className="font-mono text-2xl font-semibold text-white mt-2">{formatCompactNumber(totalSubs)}</div>
          </div>
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4">
            <div className="text-xs text-zinc-400">Views Mensais (Informado)</div>
            <div className="font-mono text-2xl font-semibold text-white mt-2">
              {formatCompactNumber(totalMonthlyViews)}
            </div>
          </div>
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4">
            <div className="text-xs text-zinc-400">Horas de Exibição</div>
            <div className="font-mono text-2xl font-semibold text-white mt-2">
              {totalWatchHours.toLocaleString('pt-BR')}h
            </div>
          </div>
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4">
            <div className="text-xs text-zinc-400">CTR / Retenção Oficial</div>
            <div className="font-mono text-lg font-semibold text-zinc-500 mt-2">Aguardando OAuth</div>
          </div>
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4">
            <div className="text-xs text-zinc-400">Publicados na Fábrica</div>
            <div className="font-mono text-2xl font-semibold text-violet-400 mt-2">{publishedProjects}</div>
          </div>
        </div>
      </section>

      {/* Learning Engine Benchmark Visualization */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 bg-[#11131B] border border-[#222534] rounded-xl p-5">
          <h3 className="text-sm font-semibold text-white">Learning Engine — Desempenho por Formato Editorial</h3>
          <p className="text-xs text-zinc-500 mb-4">
            Ilustração demonstrativa de como o sistema aprende quais formatos geram maior retenção média no seu canal.
          </p>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={DEMO_DASHBOARD_CHARTS.learningEngineDemo}>
                <CartesianGrid stroke="#1E2130" strokeDasharray="3 3" vertical={false} />
                <XAxis dataKey="formato" stroke="#71717A" fontSize={11} />
                <YAxis yAxisId="left" stroke="#71717A" fontSize={11} />
                <YAxis yAxisId="right" orientation="right" stroke="#71717A" fontSize={11} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#11131B', borderColor: '#2A2E42', borderRadius: 8, fontSize: 12 }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar yAxisId="left" dataKey="viewsMedias" name="Views Médias (Demo)" fill="#8B5CF6" radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="retencaoPct" name="Retenção Média % (Demo)" fill="#F97316" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-4 text-xs">
          <h3 className="text-sm font-semibold text-white">Arquitetura de Aprendizado Contínuo</h3>
          <p className="text-zinc-400 leading-relaxed">
            Quando você conecta os resultados reais de pelo menos 20 vídeos publicados, o Learning Engine avalia correlações
            entre estrutura de título, duração, horário e formato sem confundir correlação com causalidade.
          </p>
          <div className="divide-y divide-[#1E2130]">
            {[
              { algo: 'XGBoost / LightGBM', role: 'Classificação de faixas de desempenho esperado por formato' },
              { algo: 'Multi-Armed Bandit', role: 'Equilíbrio entre explorar novos temas e escalar vencedores' },
              { algo: 'Validação Temporal', role: 'Evita vazamento futuro e detecta degradação do modelo' },
            ].map((row) => (
              <div key={row.algo} className="py-2.5">
                <div className="font-mono text-violet-300 font-medium">{row.algo}</div>
                <div className="text-zinc-400 mt-0.5">{row.role}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
