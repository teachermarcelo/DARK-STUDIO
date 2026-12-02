import React, { useMemo, useState } from 'react';
import { Plus, Trash2, Calendar, User, GripVertical, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ContentProject, KanbanStage } from '../types/domain';

const STAGES: Array<{ id: KanbanStage; label: string }> = [
  { id: 'ideias', label: 'Ideias' },
  { id: 'pesquisa', label: 'Pesquisa' },
  { id: 'roteiro', label: 'Roteiro' },
  { id: 'narracao', label: 'Narração' },
  { id: 'imagens', label: 'Imagens' },
  { id: 'edicao', label: 'Edição' },
  { id: 'revisao', label: 'Revisão' },
  { id: 'agendado', label: 'Agendado' },
  { id: 'publicado', label: 'Publicado' },
];

export function ContentFactoryView() {
  const {
    projects,
    channels,
    scripts,
    activeChannelId,
    createProject,
    moveProjectStage,
    deleteProject,
    showToast,
  } = useApp();

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStage, setDragOverStage] = useState<KanbanStage | null>(null);
  const [showModal, setShowModal] = useState(false);

  const [fTitle, setFTitle] = useState('');
  const [fNiche, setFNiche] = useState('Sobrevivência');
  const [fStage, setFStage] = useState<KanbanStage>('ideias');
  const [fDueDate, setFDueDate] = useState('');
  const [fAssignee, setFAssignee] = useState('Produção');
  const [fScriptId, setFScriptId] = useState('');
  const [fNotes, setFNotes] = useState('');

  const visibleProjects = useMemo(() => {
    if (activeChannelId === 'all') return projects;
    return projects.filter((p) => !p.workspaceChannelId || p.workspaceChannelId === 'all' || p.workspaceChannelId === activeChannelId);
  }, [projects, activeChannelId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fTitle.trim()) return;
    const ch = channels.find((c) => c.id === activeChannelId);
    try {
      await createProject({
        title: fTitle.trim(),
        channelName: ch?.name || 'Canal Principal',
        niche: fNiche,
        stage: fStage,
        dueDate: fDueDate,
        assignee: fAssignee,
        scriptId: fScriptId,
        notes: fNotes,
      });
      setShowModal(false);
      setFTitle('');
      setFNotes('');
      showToast('Cartão criado na Fábrica de Conteúdo.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao criar cartão.', 'error');
    }
  };

  const handleDrop = async (targetStage: KanbanStage) => {
    setDragOverStage(null);
    if (!draggingId) return;
    const card = projects.find((p) => p.id === draggingId);
    setDraggingId(null);
    if (!card || card.stage === targetStage) return;
    try {
      await moveProjectStage(card.id, targetStage);
      showToast(`Movido para ${STAGES.find((s) => s.id === targetStage)?.label}.`, 'info');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao mover cartão.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#1E2130]">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Content Factory — Fábrica de Conteúdo</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Arraste cartões entre as 9 etapas de produção audiovisual com sincronização em tempo real no Firestore.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Novo Cartão de Vídeo
        </button>
      </div>

      {/* Horizontal 9-column Kanban Board */}
      <div className="flex gap-4 overflow-x-auto pb-4">
        {STAGES.map((stage) => {
          const stageCards = visibleProjects.filter((p) => p.stage === stage.id);
          const isOver = dragOverStage === stage.id;
          return (
            <div
              key={stage.id}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOverStage(stage.id);
              }}
              onDragLeave={() => setDragOverStage(null)}
              onDrop={() => handleDrop(stage.id)}
              className={`w-72 shrink-0 rounded-xl border p-3 flex flex-col gap-3 min-h-[460px] transition-colors ${
                isOver ? 'bg-violet-950/20 border-violet-500/60' : 'bg-[#0E1017] border-[#1F2230]'
              }`}
            >
              <div className="flex items-center justify-between px-1">
                <h3 className="text-xs font-semibold text-zinc-200">{stage.label}</h3>
                <span className="font-mono text-[11px] text-zinc-500">{stageCards.length}</span>
              </div>

              <div className="space-y-2.5 flex-1">
                {stageCards.map((card: ContentProject) => (
                  <div
                    key={card.id}
                    draggable
                    onDragStart={() => setDraggingId(card.id)}
                    onDragEnd={() => {
                      setDraggingId(null);
                      setDragOverStage(null);
                    }}
                    className="bg-[#141722] border border-[#25293B] hover:border-violet-500/50 rounded-lg p-3 space-y-2.5 cursor-grab active:cursor-grabbing"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-1 text-[11px] text-zinc-500">
                        <GripVertical className="w-3.5 h-3.5 shrink-0" />
                        <span>{card.niche}</span>
                      </div>
                      <button
                        onClick={() => deleteProject(card.id)}
                        className="text-zinc-500 hover:text-red-400 cursor-pointer"
                        title="Excluir cartão"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {card.thumbnailUrl && (
                      <img
                        src={card.thumbnailUrl}
                        alt={card.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-24 object-cover rounded"
                      />
                    )}

                    <div className="text-xs font-semibold text-white leading-snug">{card.title}</div>

                    {card.notes && <p className="text-[11px] text-zinc-400 line-clamp-2">{card.notes}</p>}

                    <div className="flex items-center justify-between text-[10px] text-zinc-500 pt-1">
                      <span className="inline-flex items-center gap-1">
                        <User className="w-3 h-3" />
                        {card.assignee || 'Equipe'}
                      </span>
                      {card.dueDate && (
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Calendar className="w-3 h-3" />
                          {card.dueDate}
                        </span>
                      )}
                    </div>

                    {/* Accessible quick stage selector */}
                    <select
                      value={card.stage}
                      onChange={(e) => moveProjectStage(card.id, e.target.value as KanbanStage)}
                      aria-label={`Alterar etapa de ${card.title}`}
                      className="w-full bg-[#0D0F16] border border-[#25293B] rounded px-2 py-1 text-[11px] text-zinc-300"
                    >
                      {STAGES.map((st) => (
                        <option key={st.id} value={st.id}>
                          Etapa: {st.label}
                        </option>
                      ))}
                    </select>
                  </div>
                ))}

                {stageCards.length === 0 && (
                  <div className="h-24 border border-dashed border-[#222534] rounded-lg flex items-center justify-center text-[11px] text-zinc-600">
                    Arraste um cartão aqui
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Create Card Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#11131B] border border-[#25293B] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">Novo Cartão na Fábrica</h3>
              <button onClick={() => setShowModal(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreate} className="space-y-3 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Título do vídeo *</label>
                <input
                  required
                  value={fTitle}
                  onChange={(e) => setFTitle(e.target.value)}
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1">Nicho</label>
                  <input
                    value={fNiche}
                    onChange={(e) => setFNiche(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Etapa inicial</label>
                  <select
                    value={fStage}
                    onChange={(e) => setFStage(e.target.value as KanbanStage)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
                  >
                    {STAGES.map((st) => (
                      <option key={st.id} value={st.id}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Data prevista</label>
                  <input
                    type="date"
                    value={fDueDate}
                    onChange={(e) => setFDueDate(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Responsável</label>
                  <input
                    value={fAssignee}
                    onChange={(e) => setFAssignee(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>
              {scripts.length > 0 && (
                <div>
                  <label className="block text-zinc-400 mb-1">Vincular Roteiro Salvo (opcional)</label>
                  <select
                    value={fScriptId}
                    onChange={(e) => setFScriptId(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
                  >
                    <option value="">Nenhum</option>
                    {scripts.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.title} (v{s.version})
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div>
                <label className="block text-zinc-400 mb-1">Notas de produção</label>
                <textarea
                  rows={3}
                  value={fNotes}
                  onChange={(e) => setFNotes(e.target.value)}
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg p-2.5 text-white"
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
                  Criar Cartão
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
