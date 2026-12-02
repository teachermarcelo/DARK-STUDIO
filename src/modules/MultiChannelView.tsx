import React, { useState } from 'react';
import { Plus, Trash2, Check, Tv, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { formatCompactNumber } from '../lib/intelligenceEngine';

export function MultiChannelView() {
  const { channels, activeChannelId, setActiveChannelId, addChannel, deleteChannel, showToast } = useApp();

  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [niche, setNiche] = useState('Sobrevivência');
  const [language, setLanguage] = useState('pt');
  const [country, setCountry] = useState('BR');
  const [audience, setAudience] = useState('Adultos 25-54 anos');
  const [goal, setGoal] = useState('Escalar para 50K inscritos com 3 vídeos/semana');
  const [subscribers, setSubscribers] = useState(0);
  const [monthlyViews, setMonthlyViews] = useState(0);
  const [watchHours, setWatchHours] = useState(0);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      const id = await addChannel({
        name: name.trim(),
        handle: handle.trim() || `@${name.toLowerCase().replace(/\s+/g, '')}`,
        niche,
        language,
        country,
        audience,
        goal,
        subscribers,
        monthlyViews,
        watchHours,
        yppEligible: subscribers >= 1000 && watchHours >= 4000,
      });
      setActiveChannelId(id);
      setShowModal(false);
      setName('');
      setHandle('');
      showToast('Canal criado e selecionado no workspace.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao criar canal.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#1E2130]">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Multi-Channel Manager</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Administre múltiplos canais dark isolando nicho, idioma, metas, projetos e produtos vinculados.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Adicionar Canal
        </button>
      </div>

      {channels.length === 0 ? (
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-12 text-center space-y-3">
          <Tv className="w-8 h-8 text-violet-400 mx-auto" />
          <h3 className="font-display text-base font-semibold text-white">Nenhum canal cadastrado no seu workspace</h3>
          <p className="text-xs text-zinc-400 max-w-md mx-auto">
            Cadastre seu primeiro canal dark (ou vários canais em idiomas diferentes) para organizar calendários,
            concorrentes e metas YPP separadamente.
          </p>
          <button
            onClick={() => setShowModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Cadastrar Primeiro Canal
          </button>
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
          {channels.map((ch) => {
            const active = activeChannelId === ch.id;
            return (
              <div
                key={ch.id}
                className={`bg-[#11131B] border rounded-xl p-5 flex flex-col justify-between gap-4 ${
                  active ? 'border-violet-500/70' : 'border-[#222534]'
                }`}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-display text-base font-semibold text-white">{ch.name}</h3>
                      <div className="text-xs text-zinc-500">
                        {ch.handle || '@canal'} · {ch.niche} · {ch.language.toUpperCase()}/{ch.country}
                      </div>
                    </div>
                    <button
                      onClick={() => deleteChannel(ch.id)}
                      className="text-zinc-500 hover:text-red-400 cursor-pointer"
                      title="Remover canal"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs font-mono bg-[#0D0F16] p-3 rounded-lg">
                    <div>
                      <div className="text-[10px] font-sans text-zinc-500">Inscritos</div>
                      <div className="text-white">{formatCompactNumber(ch.subscribers)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-zinc-500">Views/Mês</div>
                      <div className="text-white">{formatCompactNumber(ch.monthlyViews)}</div>
                    </div>
                    <div>
                      <div className="text-[10px] font-sans text-zinc-500">Horas</div>
                      <div className="text-orange-400">{ch.watchHours}h</div>
                    </div>
                  </div>

                  {ch.goal && <p className="text-xs text-zinc-400 leading-relaxed">{ch.goal}</p>}
                </div>

                <button
                  onClick={() => {
                    setActiveChannelId(active ? 'all' : ch.id);
                    showToast(active ? 'Exibindo todos os canais.' : `Workspace focado em ${ch.name}.`, 'info');
                  }}
                  className={`w-full py-2 rounded-lg text-xs font-medium inline-flex items-center justify-center gap-1.5 cursor-pointer ${
                    active
                      ? 'bg-violet-600 text-white'
                      : 'bg-[#1A1D2B] hover:bg-[#25293E] text-zinc-200'
                  }`}
                >
                  {active && <Check className="w-3.5 h-3.5" />}
                  {active ? 'Canal Ativo no Workspace' : 'Ativar este Canal'}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#11131B] border border-[#25293B] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">Novo Canal no Workspace</h3>
              <button onClick={() => setShowModal(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Nome do canal *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Código Sobrevivência"
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1">Handle</label>
                  <input
                    value={handle}
                    onChange={(e) => setHandle(e.target.value)}
                    placeholder="@codigosobrevivencia"
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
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
                  <label className="block text-zinc-400 mb-1">Idioma</label>
                  <select
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
                  >
                    <option value="pt">Português</option>
                    <option value="en">Inglês</option>
                    <option value="es">Espanhol</option>
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">País</label>
                  <input
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Inscritos atuais</label>
                  <input
                    type="number"
                    min={0}
                    value={subscribers}
                    onChange={(e) => setSubscribers(Number(e.target.value))}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Horas assistidas (12m)</label>
                  <input
                    type="number"
                    min={0}
                    value={watchHours}
                    onChange={(e) => setWatchHours(Number(e.target.value))}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 font-mono text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Views mensais</label>
                <input
                  type="number"
                  min={0}
                  value={monthlyViews}
                  onChange={(e) => setMonthlyViews(Number(e.target.value))}
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Objetivo do canal</label>
                <input
                  value={goal}
                  onChange={(e) => setGoal(e.target.value)}
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-3 py-2 text-zinc-400 cursor-pointer">
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium cursor-pointer"
                >
                  Salvar Canal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
