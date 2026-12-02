import React, { useEffect, useMemo, useState } from 'react';
import {
  Sparkles,
  Save,
  Download,
  Loader2,
  Trash2,
  Clapperboard,
  RefreshCw,
  Maximize2,
  Minimize2,
  Zap,
  MessageSquarePlus,
  Megaphone,
  CheckCheck,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';

export function ScriptStudioView() {
  const {
    scripts,
    saveScript,
    updateScript,
    deleteScript,
    draftPayload,
    clearDraft,
    navigateWithDraft,
    incrementAiCredit,
    showToast,
  } = useApp();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('30 Dias Sem Energia Elétrica: O Protocolo Urbano de Sobrevivência');
  const [niche, setNiche] = useState('Sobrevivência');
  const [language, setLanguage] = useState('Português (BR)');
  const [audience, setAudience] = useState('Público adulto interessado em documentários práticos');
  const [targetMinutes, setTargetMinutes] = useState(12);
  const [style, setStyle] = useState('Documentário cinematográfico');
  const [tone, setTone] = useState('Tenso, claro e investigativo');
  const [videoType, setVideoType] = useState('Vídeo Longo Dark');
  const [fullText, setFullText] = useState('');
  const [version, setVersion] = useState(1);

  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [assistantOutput, setAssistantOutput] = useState<string>('');

  useEffect(() => {
    if (draftPayload?.title) {
      setEditingId(null);
      setTitle(draftPayload.title);
      if (draftPayload.niche) setNiche(draftPayload.niche);
      if (draftPayload.language) setLanguage(draftPayload.language);
      if (draftPayload.hook) setFullText(`[1. GANCHO INICIAL]\n${draftPayload.hook}\n`);
      setVersion(1);
      clearDraft();
    }
  }, [draftPayload, clearDraft]);

  const wordCount = useMemo(() => {
    const words = fullText.trim().split(/\s+/).filter(Boolean);
    return words.length;
  }, [fullText]);

  // Average YouTube documentary narration pace ~140 words/minute
  const estimatedMinutes = useMemo(() => Number((wordCount / 140).toFixed(1)), [wordCount]);

  const runAiAction = async (action: string) => {
    if (!title.trim() && action === 'generate') {
      showToast('Informe um título para gerar o roteiro.', 'info');
      return;
    }
    if (action !== 'generate' && action !== 'cta' && !fullText.trim()) {
      showToast('Escreva ou gere um roteiro primeiro.', 'info');
      return;
    }
    setBusyAction(action);
    try {
      const res = await api.processScript({
        action,
        title,
        niche,
        language,
        audience,
        targetMinutes,
        style,
        tone,
        videoType,
        currentText: fullText,
      });
      if (['intros', 'cta', 'repetition'].includes(action)) {
        setAssistantOutput(res.text);
      } else {
        setFullText(res.text);
        setVersion((v) => (editingId ? v + 1 : v));
      }
      await incrementAiCredit(1);
      showToast('Processamento de roteiro concluído.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao processar roteiro.', 'error');
    } finally {
      setBusyAction(null);
    }
  };

  const handleSave = async () => {
    if (!title.trim()) {
      showToast('Defina um título antes de salvar.', 'info');
      return;
    }
    try {
      if (editingId) {
        const nextVer = version + 1;
        await updateScript(editingId, {
          title,
          fullText,
          wordCount,
          estimatedMinutes,
          version: nextVer,
        });
        setVersion(nextVer);
        showToast(`Roteiro atualizado (v${nextVer}).`);
      } else {
        const id = await saveScript({
          title,
          niche,
          language,
          audience,
          targetMinutes,
          style,
          tone,
          videoType,
          fullText,
          wordCount,
          estimatedMinutes,
          version: 1,
        });
        setEditingId(id);
        setVersion(1);
        showToast('Roteiro salvo no Firestore (v1).');
      }
    } catch (err: any) {
      showToast(err?.message || 'Erro ao salvar roteiro.', 'error');
    }
  };

  const handleExportTxt = () => {
    const blob = new Blob([`# ${title}\nNicho: ${niche} | Palavras: ${wordCount} (~${estimatedMinutes} min)\n\n${fullText}`], {
      type: 'text/plain;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 50) || 'roteiro'}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const loadSavedScript = (s: (typeof scripts)[number]) => {
    setEditingId(s.id);
    setTitle(s.title);
    setNiche(s.niche);
    setLanguage(s.language);
    setAudience(s.audience || '');
    setTargetMinutes(s.targetMinutes || 10);
    setStyle(s.style || 'Documentário cinematográfico');
    setTone(s.tone || 'Informativo');
    setVideoType(s.videoType || 'Vídeo Longo Dark');
    setFullText(s.fullText);
    setVersion(s.version || 1);
    setAssistantOutput('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#1E2130]">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">AI Script Studio</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Editor profissional em 8 blocos narrativos com contagem de palavras, estimativa de locução e controle de
            versões.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Salvar Versão (v{version})
          </button>
          <button
            onClick={handleExportTxt}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171A26] border border-[#2A2E42] hover:border-zinc-500 text-zinc-200 text-xs font-medium cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar .TXT
          </button>
          {editingId && (
            <button
              onClick={() => navigateWithDraft('video-studio', { scriptId: editingId, title, niche })}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 text-xs font-medium cursor-pointer"
            >
              <Clapperboard className="w-3.5 h-3.5" />
              Abrir no Video Studio
            </button>
          )}
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Parameters & Saved Scripts */}
        <div className="lg:col-span-4 space-y-5">
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-3 text-xs">
            <h3 className="font-display text-sm font-semibold text-white">Configurações do Roteiro</h3>
            <div>
              <label className="block text-zinc-400 mb-1">Título do vídeo</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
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
              <div>
                <label className="block text-zinc-400 mb-1">Duração alvo (min)</label>
                <input
                  type="number"
                  min={1}
                  max={45}
                  value={targetMinutes}
                  onChange={(e) => setTargetMinutes(Number(e.target.value))}
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 font-mono text-white"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Tipo de vídeo</label>
                <select
                  value={videoType}
                  onChange={(e) => setVideoType(e.target.value)}
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
                >
                  <option>Vídeo Longo Dark</option>
                  <option>Documentário</option>
                  <option>YouTube Shorts</option>
                  <option>Lista Top 10</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-zinc-400 mb-1">Público-alvo</label>
              <input
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-zinc-400 mb-1">Estilo narrativo</label>
                <input
                  value={style}
                  onChange={(e) => setStyle(e.target.value)}
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Tom</label>
                <input
                  value={tone}
                  onChange={(e) => setTone(e.target.value)}
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                />
              </div>
            </div>

            <button
              onClick={() => runAiAction('generate')}
              disabled={busyAction !== null}
              className="w-full mt-2 inline-flex items-center justify-center gap-2 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium cursor-pointer"
            >
              {busyAction === 'generate' ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Gerar Roteiro Completo (8 Blocos)
            </button>
          </div>

          {/* Saved scripts list */}
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-white">Roteiros Salvos ({scripts.length})</h3>
              <button
                onClick={() => {
                  setEditingId(null);
                  setFullText('');
                  setVersion(1);
                }}
                className="text-xs text-violet-400 hover:text-violet-300 cursor-pointer"
              >
                + Novo
              </button>
            </div>
            {scripts.length === 0 ? (
              <p className="text-xs text-zinc-500">Seus roteiros salvos aparecerão aqui.</p>
            ) : (
              <div className="divide-y divide-[#1E2130] max-h-64 overflow-y-auto">
                {scripts.map((s) => (
                  <div key={s.id} className="py-2.5 flex items-center justify-between gap-2">
                    <button
                      onClick={() => loadSavedScript(s)}
                      className="text-left min-w-0 flex-1 cursor-pointer"
                    >
                      <div className={`text-xs font-medium truncate ${editingId === s.id ? 'text-violet-300' : 'text-zinc-200'}`}>
                        {s.title}
                      </div>
                      <div className="text-[11px] font-mono text-zinc-500">
                        v{s.version} · {s.wordCount} palavras · ~{s.estimatedMinutes} min
                      </div>
                    </button>
                    <button
                      onClick={() => deleteScript(s.id)}
                      className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                      title="Excluir roteiro"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Editor & AI Refinement Tools */}
        <div className="lg:col-span-8 space-y-4">
          {/* AI Toolbar */}
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-3 flex flex-wrap items-center gap-2">
            {[
              { id: 'rewrite', label: 'Reescrever', icon: RefreshCw },
              { id: 'expand', label: 'Expandir', icon: Maximize2 },
              { id: 'summarize', label: 'Resumir', icon: Minimize2 },
              { id: 'retention', label: 'Melhorar Retenção', icon: Zap },
              { id: 'intros', label: 'Intros Alternativas', icon: MessageSquarePlus },
              { id: 'cta', label: 'Criar CTA', icon: Megaphone },
              { id: 'repetition', label: 'Verificar Repetição', icon: CheckCheck },
            ].map((tool) => {
              const Icon = tool.icon;
              return (
                <button
                  key={tool.id}
                  onClick={() => runAiAction(tool.id)}
                  disabled={busyAction !== null}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#171A26] hover:bg-[#22273A] disabled:opacity-50 text-xs text-zinc-200 font-medium transition-colors cursor-pointer"
                >
                  {busyAction === tool.id ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-violet-400" />
                  ) : (
                    <Icon className="w-3.5 h-3.5 text-violet-400" />
                  )}
                  {tool.label}
                </button>
              );
            })}
          </div>

          {/* Main Textarea + Live Counters */}
          <div className="bg-[#11131B] border border-[#222534] rounded-xl overflow-hidden">
            <div className="px-4 py-2.5 border-b border-[#1E2130] flex items-center justify-between text-xs text-zinc-400">
              <span>Editor de Roteiro Original</span>
              <div className="font-mono flex items-center gap-4">
                <span>
                  <strong className="text-white">{wordCount}</strong> palavras
                </span>
                <span>
                  Narração estimada: <strong className="text-orange-400">~{estimatedMinutes} min</strong>
                </span>
              </div>
            </div>
            <textarea
              rows={20}
              value={fullText}
              onChange={(e) => setFullText(e.target.value)}
              placeholder="Clique em 'Gerar Roteiro Completo (8 Blocos)' ou escreva seu roteiro aqui..."
              className="w-full bg-[#0C0E15] p-5 text-sm text-zinc-100 leading-relaxed focus:outline-none resize-y"
            />
          </div>

          {assistantOutput && (
            <div className="bg-[#11131B] border border-violet-500/30 rounded-xl p-5 space-y-2">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold text-violet-300">Sugestões / Auditoria da IA</h4>
                <button
                  onClick={() => setAssistantOutput('')}
                  className="text-xs text-zinc-500 hover:text-white cursor-pointer"
                >
                  Fechar
                </button>
              </div>
              <pre className="text-xs text-zinc-200 whitespace-pre-wrap font-sans leading-relaxed">
                {assistantOutput}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
