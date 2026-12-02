import React, { useEffect } from 'react';
import { Shield, Server, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PlanTier } from '../types/domain';

const PLANS: Array<{
  id: PlanTier;
  name: string;
  audience: string;
  price: string;
  channelsLimit: string;
  aiMonthly: string;
  spyLimit: string;
  automation: string;
}> = [
  {
    id: 'free',
    name: 'Free',
    audience: 'Para validação inicial',
    price: 'R$ 0/mês',
    channelsLimit: '1 canal',
    aiMonthly: '25 gerações IA/mês',
    spyLimit: '2 concorrentes',
    automation: 'Alertas manuais',
  },
  {
    id: 'starter',
    name: 'Starter',
    audience: 'Para criadores solo',
    price: 'R$ 97/mês',
    channelsLimit: '3 canais',
    aiMonthly: '200 gerações IA/mês',
    spyLimit: '5 concorrentes',
    automation: 'Alertas diários',
  },
  {
    id: 'pro',
    name: 'Pro',
    audience: 'Para operações em escala',
    price: 'R$ 247/mês',
    channelsLimit: '10 canais',
    aiMonthly: '1.000 gerações IA/mês',
    spyLimit: '25 concorrentes',
    automation: 'Tempo real + Relatórios',
  },
  {
    id: 'agency',
    name: 'Agency',
    audience: 'Para estúdios e redes',
    price: 'R$ 597/mês',
    channelsLimit: 'Ilimitado',
    aiMonthly: '5.000 gerações IA/mês',
    spyLimit: 'Ilimitado',
    automation: 'Multi-equipe + API',
  },
];

export function AdminSaasView() {
  const { profile, isAdmin, serverStatus, allUsersAdmin, refreshAdminUsers, adminUpdateUserPlan } = useApp();

  useEffect(() => {
    if (isAdmin) {
      refreshAdminUsers().catch(() => {});
    }
  }, [isAdmin, refreshAdminUsers]);

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#1E2130]">
        <h2 className="font-display text-2xl font-bold text-white">Administração SaaS, Planos &amp; Integrações</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Limites de uso por plano, diagnóstico das integrações server-side e controle administrativo de contas.
        </p>
      </div>

      {/* Current Account & Server Diagnostics */}
      <div className="grid md:grid-cols-3 gap-4 text-xs">
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4 space-y-1">
          <div className="text-zinc-500">Seu Plano Atual</div>
          <div className="font-display text-xl font-bold text-violet-400 uppercase">{profile?.plan || 'free'}</div>
          <div className="text-zinc-400 font-mono">Consumo IA registrado: {profile?.aiCreditsUsed || 0} chamadas</div>
        </div>
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4 space-y-1">
          <div className="text-zinc-500 flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5" />
            Gemini AI Server-Side
          </div>
          <div
            className={`font-display text-lg font-bold ${
              serverStatus?.geminiConfigured ? 'text-emerald-400' : 'text-orange-400'
            }`}
          >
            {serverStatus?.geminiConfigured ? 'Operacional (Backend)' : 'Verifique GEMINI_API_KEY'}
          </div>
          <div className="text-zinc-500">Chaves protegidas exclusivamente em process.env</div>
        </div>
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4 space-y-1">
          <div className="text-zinc-500 flex items-center gap-1.5">
            <Server className="w-3.5 h-3.5" />
            YouTube Data API v3
          </div>
          <div
            className={`font-display text-lg font-bold ${
              serverStatus?.youtubeConfigured ? 'text-emerald-400' : 'text-orange-400'
            }`}
          >
            {serverStatus?.youtubeConfigured ? 'Conectada (Ao Vivo)' : 'Modo Demonstração'}
          </div>
          <div className="text-zinc-500">Defina YOUTUBE_API_KEY nos Secrets para ativar coleta ao vivo</div>
        </div>
      </div>

      {/* Concrete Plan Matrix */}
      <section className="space-y-3">
        <h3 className="font-display text-base font-semibold text-white">Planos Configuráveis e Limites</h3>
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLANS.map((p) => {
            const current = profile?.plan === p.id;
            return (
              <div
                key={p.id}
                className={`bg-[#11131B] border rounded-xl p-5 space-y-4 ${
                  current ? 'border-violet-500/70' : 'border-[#222534]'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="font-display text-base font-bold text-white">{p.name}</span>
                    {current && <span className="text-[11px] font-mono text-violet-400">Atual</span>}
                  </div>
                  <div className="text-xs text-zinc-500 mt-0.5">{p.audience}</div>
                  <div className="font-mono text-2xl font-bold text-white mt-3">{p.price}</div>
                </div>
                <div className="space-y-2 pt-3 border-t border-[#1E2130] text-xs text-zinc-300">
                  <div>Canais: {p.channelsLimit}</div>
                  <div>IA: {p.aiMonthly}</div>
                  <div>Channel Spy: {p.spyLimit}</div>
                  <div>Automação: {p.automation}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Admin User Management (restricted by verified admin email + Firestore rules) */}
      {isAdmin && (
        <section className="bg-[#11131B] border border-violet-500/30 rounded-xl overflow-x-auto">
          <div className="p-4 border-b border-[#1E2130] flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="w-4 h-4 text-violet-400" />
              <h3 className="font-display text-sm font-semibold text-white">
                Painel Administrativo — Usuários Registrados ({allUsersAdmin.length})
              </h3>
            </div>
            <button
              onClick={() => refreshAdminUsers()}
              className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Atualizar
            </button>
          </div>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#1E2130] text-[11px] text-zinc-500">
                <th className="py-3 px-4 font-medium">Usuário</th>
                <th className="py-3 px-4 font-medium">E-mail</th>
                <th className="py-3 px-4 font-medium text-right">Req. IA</th>
                <th className="py-3 px-4 font-medium text-right">Alterar Plano</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1D2B]">
              {allUsersAdmin.map((u) => (
                <tr key={u.uid}>
                  <td className="py-3 px-4 text-white font-medium">{u.displayName}</td>
                  <td className="py-3 px-4 text-zinc-400 font-mono">{u.email}</td>
                  <td className="py-3 px-4 text-right font-mono text-zinc-300">{u.aiCreditsUsed || 0}</td>
                  <td className="py-3 px-4 text-right">
                    <select
                      value={u.plan}
                      onChange={(e) => adminUpdateUserPlan(u.uid, e.target.value as PlanTier)}
                      className="bg-[#0D0F16] border border-[#25293B] rounded px-2.5 py-1 text-zinc-200 uppercase font-mono text-[11px]"
                    >
                      <option value="free">FREE</option>
                      <option value="starter">STARTER</option>
                      <option value="pro">PRO</option>
                      <option value="agency">AGENCY</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}
