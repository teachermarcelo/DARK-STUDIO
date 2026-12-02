import React from 'react';
import { AlertTriangle, ExternalLink, Layers, Loader2, Radar, ShieldCheck, Sparkles, TrendingUp, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_THUMBNAILS } from '../data/demoDatasets';
import firebaseConfig from '../../firebase-applet-config.json';

export function AuthGate() {
  const { loginGoogle, enterLocalMode, authLoading, authError, authErrorCode } = useApp();
  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';
  const authorizedDomainsUrl = `https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`;

  return (
    <div className="min-h-screen bg-[#090A0F] text-zinc-100 grid lg:grid-cols-12">
      {/* Left column: Value proposition & sign-in */}
      <div className="lg:col-span-5 flex flex-col justify-between p-8 sm:p-12 lg:p-16 border-b lg:border-b-0 lg:border-r border-[#1F2230]">
        <div>
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-violet-600 to-orange-500 flex items-center justify-center font-display font-bold text-white text-sm">
              DS
            </div>
            <span className="font-display font-bold text-lg tracking-tight text-white">DARKSTUDIO AI</span>
          </div>

          <div className="mt-12 space-y-5 max-w-md">
            <p className="text-xs font-medium text-violet-400">Centro de Inteligência para Canais YouTube</p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-white leading-[1.15]">
              Descubra oportunidades virais antes da concorrência.
            </h1>
            <p className="text-[15px] text-zinc-400 leading-relaxed">
              Combine algoritmos de Viral Score, detecção de outliers, mineração de demandas e produção assistida por IA
              com persistência real em nuvem para escalar canais faceless.
            </p>
          </div>

          <div className="mt-9 max-w-md space-y-3">
            <button
              onClick={loginGoogle}
              disabled={authLoading}
              className="w-full flex items-center justify-center gap-3 px-5 py-3.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-60 text-white font-medium text-sm transition-colors cursor-pointer"
            >
              {authLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.92h5.27c-.23 1.24-.92 2.29-1.97 3l3.18 2.47c1.86-1.71 2.93-4.24 2.93-7.24 0-.7-.06-1.38-.23-2.15z"
                  />
                  <path
                    fill="currentColor"
                    d="M12.17 21c2.65 0 4.88-.88 6.5-2.38l-3.18-2.47c-.88.59-2 .94-3.32.94-2.55 0-4.72-1.72-5.49-4.04H3.4v2.55C5.02 18.81 8.34 21 12.17 21z"
                  />
                  <path
                    fill="currentColor"
                    d="M6.68 13.05A5.46 5.46 0 0 1 6.39 11.3c0-.61.1-1.2.29-1.75V7H3.4A9.02 9.02 0 0 0 2.4 11.3c0 1.45.35 2.83 1 4.05l3.28-2.3z"
                  />
                  <path
                    fill="currentColor"
                    d="M12.17 5.51c1.44 0 2.74.5 3.76 1.47l2.82-2.82C17.04 2.57 14.81 1.6 12.17 1.6 8.34 1.6 5.02 3.79 3.4 7l3.28 2.55c.77-2.32 2.94-4.04 5.49-4.04z"
                  />
                </svg>
              )}
              {authLoading ? 'Conectando com Google...' : 'Entrar com Conta Google'}
            </button>

            <button
              onClick={enterLocalMode}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#151823] hover:bg-[#1D2131] border border-[#262A3E] text-zinc-200 font-medium text-sm transition-colors cursor-pointer"
            >
              Acessar Agora (Workspace Local)
              <ArrowRight className="w-4 h-4 text-orange-400" />
            </button>

            {authError && (
              <div className="bg-[#1C1216] border border-orange-500/40 rounded-lg p-3.5 text-xs text-orange-200 space-y-2">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
                  <span className="leading-relaxed">{authError}</span>
                </div>
                {authErrorCode === 'auth/unauthorized-domain' && (
                  <div className="pl-6 space-y-1.5 text-zinc-300">
                    <div>
                      Domínio atual:{' '}
                      <code className="font-mono text-orange-300 bg-black/40 px-1.5 py-0.5 rounded">{currentHost}</code>
                    </div>
                    <a
                      href={authorizedDomainsUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-violet-300 hover:text-violet-200 underline"
                    >
                      Adicionar domínio autorizado no Firebase Console
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                )}
              </div>
            )}

            <p className="text-xs text-zinc-500 flex items-center gap-2 pt-1">
              <ShieldCheck className="w-4 h-4 text-zinc-400 shrink-0" />
              Use Conta Google para sincronização em nuvem no Firestore ou Workspace Local para acesso imediato.
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[#1F2230] grid grid-cols-3 gap-4 text-xs text-zinc-400">
          <div>
            <div className="font-mono text-base font-semibold text-white">5 Fórmulas</div>
            <div className="mt-0.5">Viral · Outlier · NOS</div>
          </div>
          <div>
            <div className="font-mono text-base font-semibold text-white">16 Nichos</div>
            <div className="mt-0.5">Mapeamento inicial</div>
          </div>
          <div>
            <div className="font-mono text-base font-semibold text-white">9 Etapas</div>
            <div className="mt-0.5">Fábrica Kanban</div>
          </div>
        </div>
      </div>

      {/* Right column: Live platform preview showcase */}
      <div className="lg:col-span-7 bg-[#0C0E15] p-8 sm:p-12 lg:p-16 flex flex-col justify-center">
        <div className="max-w-2xl mx-auto w-full space-y-8">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="bg-[#11131B] border border-[#232635] rounded-xl overflow-hidden">
              <img
                src={DEMO_THUMBNAILS.blackout}
                alt="Exemplo de vídeo dark em análise de oportunidade"
                referrerPolicy="no-referrer"
                className="w-full h-36 object-cover"
              />
              <div className="p-4 space-y-2">
                <div className="text-xs text-zinc-400">Demonstração · Sobrevivência · 3 dias</div>
                <div className="text-sm font-medium text-zinc-100 line-clamp-2">
                  30 Dias Sem Energia Elétrica: O Que Realmente Acontece na Cidade?
                </div>
                <div className="pt-2 border-t border-[#1F2230] flex items-center justify-between text-xs font-mono">
                  <span className="text-violet-400">Viral Score 91</span>
                  <span className="text-orange-400">19.6x Outlier</span>
                </div>
              </div>
            </div>

            <div className="bg-[#11131B] border border-[#232635] rounded-xl overflow-hidden">
              <img
                src={DEMO_THUMBNAILS.ancient}
                alt="Exemplo de documentário de mistérios históricos"
                referrerPolicy="no-referrer"
                className="w-full h-36 object-cover"
              />
              <div className="p-4 space-y-2">
                <div className="text-xs text-zinc-400">Demonstração · Mistérios · 5 dias</div>
                <div className="text-sm font-medium text-zinc-100 line-clamp-2">
                  A Cidade Submersa Que Reescreve a História das Civilizações Antigas
                </div>
                <div className="pt-2 border-t border-[#1F2230] flex items-center justify-between text-xs font-mono">
                  <span className="text-violet-400">Viral Score 88</span>
                  <span className="text-orange-400">11.6x Outlier</span>
                </div>
              </div>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-6 pt-2">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Radar className="w-4 h-4 text-violet-400" />
                Viral Radar & Outlier Detection
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Identifique vídeos de canais pequenos superando 5x a 20x a mediana histórica nas janelas de 7 dias, 30
                dias e 1 ano.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <TrendingUp className="w-4 h-4 text-orange-400" />
                Channel Spy & Content Gaps
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Compare até 5 concorrentes, minere dúvidas nos comentários e descubra lacunas editoriais e adaptações
                globais.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Sparkles className="w-4 h-4 text-violet-400" />
                Estúdio de Ideias, Roteiros e Voz IA
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Transforme oportunidades em roteiros completos em 8 blocos, thumbnails 1280×720, cenas e narração em
                áudio WAV.
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Layers className="w-4 h-4 text-orange-400" />
                Fábrica Kanban & Monetização
              </div>
              <p className="text-xs text-zinc-400 leading-relaxed">
                Gerencie múltiplos canais, acompanhe elegibilidade YPP e conecte vídeos a produtos digitais e links de
                afiliados.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
