import React, { useState } from 'react';
import { Bell, Plus, Trash2, Check, ShieldCheck } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AlertRule } from '../types/domain';

const TRIGGER_LABELS: Record<AlertRule['triggerType'], string> = {
  new_video: 'Novo vídeo publicado pelo concorrente',
  topic_surge: 'Tema começando a ganhar força',
  viral_spike: 'Vídeo com crescimento expressivo (Outlier)',
  cadence_change: 'Alteração no padrão de publicação',
};

export function AlertsAutomationView() {
  const { alerts, saveAlert, updateAlert, deleteAlert, showToast } = useApp();

  const [channelName, setChannelName] = useState('Protocolo Urbano BR');
  const [triggerType, setTriggerType] = useState<AlertRule['triggerType']>('viral_spike');
  const [threshold, setThreshold] = useState('Outlier >= 3x mediana em 72h');
  const [frequency, setFrequency] = useState<AlertRule['frequency']>('daily');

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!channelName.trim()) return;
    try {
      await saveAlert({
        channelName: channelName.trim(),
        triggerType,
        threshold: threshold.trim(),
        frequency,
        message: `Monitoramento ativo para ${channelName.trim()} (${TRIGGER_LABELS[triggerType]}).`,
        read: false,
        active: true,
      });
      showToast('Regra de alerta salva no Firestore.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao criar regra de alerta.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="pb-5 border-b border-[#1E2130]">
        <h2 className="font-display text-2xl font-bold text-white">Competitor Alerts &amp; Automação</h2>
        <p className="text-sm text-zinc-400 mt-1">
          Configure gatilhos de monitoramento de concorrentes, frequência de checagem e governança de publicações
          autorizadas.
        </p>
      </div>

      {/* Compliance & Official Publishing Governance */}
      <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4 flex items-start gap-3 text-xs text-zinc-300">
        <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-white">Política de Automação Responsável:</strong> Toda publicação futura no YouTube
          exige autorização oficial via OAuth da YouTube Data API e aprovação explícita do usuário antes do agendamento.
          Nenhum mecanismo de spam, evasão de cotas ou engajamento artificial é implementado.
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Create Rule Form */}
        <form
          onSubmit={handleCreate}
          className="lg:col-span-5 bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-4 text-xs h-fit"
        >
          <h3 className="font-display text-sm font-semibold text-white">Nova Regra de Monitoramento</h3>
          <div>
            <label className="block text-zinc-400 mb-1">Canal ou Tema Monitorado *</label>
            <input
              required
              value={channelName}
              onChange={(e) => setChannelName(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">Condição do Gatilho</label>
            <select
              value={triggerType}
              onChange={(e) => setTriggerType(e.target.value as AlertRule['triggerType'])}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
            >
              {Object.entries(TRIGGER_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">Limite / Critério</label>
            <input
              value={threshold}
              onChange={(e) => setThreshold(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">Frequência de verificação</label>
            <select
              value={frequency}
              onChange={(e) => setFrequency(e.target.value as AlertRule['frequency'])}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
            >
              <option value="realtime">Tempo real (quando API conectada)</option>
              <option value="daily">Resumo diário</option>
              <option value="weekly">Relatório semanal</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            Criar Alerta
          </button>
        </form>

        {/* Active Alerts List */}
        <div className="lg:col-span-7 bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-sm font-semibold text-white flex items-center gap-2">
              <Bell className="w-4 h-4 text-orange-400" />
              Alertas e Notificações ({alerts.length})
            </h3>
          </div>

          {alerts.length === 0 ? (
            <p className="text-xs text-zinc-500 py-8 text-center">
              Nenhuma regra configurada ainda. Crie seu primeiro alerta ao lado.
            </p>
          ) : (
            <div className="divide-y divide-[#1E2130]">
              {alerts.map((al) => (
                <div key={al.id} className="py-3.5 flex items-start justify-between gap-4 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{al.channelName}</span>
                      <span className="text-zinc-500">· {al.frequency}</span>
                      {!al.read && <span className="text-orange-400 font-medium">· Não lido</span>}
                    </div>
                    <div className="text-violet-300">{TRIGGER_LABELS[al.triggerType]}</div>
                    {al.threshold && <div className="text-zinc-400">Critério: {al.threshold}</div>}
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      onClick={() => updateAlert(al.id, { read: !al.read })}
                      className="px-2.5 py-1 rounded bg-[#1A1D2B] hover:bg-[#25293E] text-zinc-200 inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      {al.read ? 'Marcar novo' : 'Lido'}
                    </button>
                    <button
                      onClick={() => updateAlert(al.id, { active: !al.active })}
                      className={`px-2.5 py-1 rounded cursor-pointer ${
                        al.active ? 'bg-emerald-950/50 text-emerald-300' : 'bg-[#1A1D2B] text-zinc-500'
                      }`}
                    >
                      {al.active ? 'Ativo' : 'Pausado'}
                    </button>
                    <button
                      onClick={() => deleteAlert(al.id)}
                      className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                      title="Excluir alerta"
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
    </div>
  );
}
