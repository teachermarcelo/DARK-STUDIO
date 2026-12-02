import React, { useEffect, useState } from 'react';
import {
  Clapperboard,
  Sparkles,
  Volume2,
  Download,
  Loader2,
  Upload,
  CheckCircle2,
  AlertCircle,
  Subtitles,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { api } from '../lib/api';

interface SceneItem {
  sceneNumber: number;
  durationSec: number;
  narration: string;
  subtitle: string;
  visualPrompt: string;
  transition: string;
  audioMood: string;
  customMediaUrl?: string;
  audioDataUrl?: string;
}

const VOICES = [
  { id: 'Charon', label: 'Charon · Grave Documentário' },
  { id: 'Fenrir', label: 'Fenrir · Intenso / Suspense' },
  { id: 'Kore', label: 'Kore · Claro & Jornalístico' },
  { id: 'Zephyr', label: 'Zephyr · Fluido & Educativo' },
  { id: 'Puck', label: 'Puck · Dinâmico / Curiosidades' },
];

const PIPELINE_STEPS = [
  '1. Selecionar roteiro',
  '2. Dividir em cenas',
  '3. Prompts visuais',
  '4. Imagens/B-roll',
  '5. Clipes curtos',
  '6. Selecionar voz IA',
  '7. Gerar áudio WAV',
  '8. Legendas .SRT',
  '9. Organizar cenas',
  '10. Exportar pacote',
];

export function VideoStudioView() {
  const { scripts, draftPayload, clearDraft, incrementAiCredit, showToast } = useApp();

  const [selectedScriptId, setSelectedScriptId] = useState('');
  const [scriptText, setScriptText] = useState(
    'Imagine acordar em uma manhã comum e descobrir que toda a rede elétrica do país entrou em colapso. Nas primeiras seis horas, os semáforos param e a comunicação móvel começa a falhar.'
  );
  const [visualStyle, setVisualStyle] = useState('Cinematográfico dark documentary, alto contraste, 16:9');
  const [voiceName, setVoiceName] = useState('Charon');
  const [voiceStyle, setVoiceStyle] = useState('Narrador de documentário profundo, pausado e envolvente');
  const [playbackRate, setPlaybackRate] = useState(1.0);

  const [scenes, setScenes] = useState<SceneItem[]>([]);
  const [loadingScenes, setLoadingScenes] = useState(false);
  const [generatingAudioIdx, setGeneratingAudioIdx] = useState<number | null>(null);

  useEffect(() => {
    if (draftPayload?.scriptId) {
      const found = scripts.find((s) => s.id === draftPayload.scriptId);
      if (found) {
        setSelectedScriptId(found.id);
        setScriptText(found.fullText);
      }
      clearDraft();
    }
  }, [draftPayload, scripts, clearDraft]);

  const handleSelectSavedScript = (id: string) => {
    setSelectedScriptId(id);
    const found = scripts.find((s) => s.id === id);
    if (found) setScriptText(found.fullText);
  };

  const handleGenerateScenes = async () => {
    if (!scriptText.trim()) return;
    setLoadingScenes(true);
    try {
      const res = await api.generateVideoScenes({ scriptText, style: visualStyle });
      setScenes(res.scenes || []);
      await incrementAiCredit(1);
      showToast(`${(res.scenes || []).length} cenas estruturadas com prompts e legendas.`);
    } catch (err: any) {
      showToast(err?.message || 'Erro ao decupar cenas.', 'error');
    } finally {
      setLoadingScenes(false);
    }
  };

  const handleGenerateVoiceForScene = async (idx: number) => {
    const scene = scenes[idx];
    if (!scene?.narration) return;
    setGeneratingAudioIdx(idx);
    try {
      const res = await api.generateTts({
        text: scene.narration,
        voiceName,
        style: voiceStyle,
      });
      const audioDataUrl = `data:${res.mimeType};base64,${res.audioBase64}`;
      setScenes((prev) => prev.map((s, i) => (i === idx ? { ...s, audioDataUrl } : s)));
      await incrementAiCredit(1);
      showToast(`Narração real WAV gerada para a Cena ${scene.sceneNumber}.`);
    } catch (err: any) {
      showToast(err?.message || 'Erro ao gerar áudio TTS.', 'error');
    } finally {
      setGeneratingAudioIdx(null);
    }
  };

  const handleUploadSceneMedia = (idx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    setScenes((prev) => prev.map((s, i) => (i === idx ? { ...s, customMediaUrl: url } : s)));
  };

  const handleExportSrt = () => {
    if (scenes.length === 0) return;
    let cursor = 0;
    const fmt = (sec: number) => {
      const h = Math.floor(sec / 3600);
      const m = Math.floor((sec % 3600) / 60);
      const s = Math.floor(sec % 60);
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},000`;
    };
    const srt = scenes
      .map((sc, i) => {
        const start = fmt(cursor);
        cursor += Math.max(sc.durationSec || 8, 3);
        const end = fmt(cursor);
        return `${i + 1}\n${start} --> ${end}\n${sc.subtitle || sc.narration}\n`;
      })
      .join('\n');
    const blob = new Blob([srt], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'legendas-darkstudio.srt';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Arquivo de legendas .SRT exportado.');
  };

  const handleExportStoryboardJson = () => {
    if (scenes.length === 0) return;
    const payload = {
      exportedAt: new Date().toISOString(),
      voiceName,
      playbackRate,
      visualStyle,
      scenes: scenes.map(({ audioDataUrl, customMediaUrl, ...rest }) => rest),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'storyboard-darkstudio.json';
    a.click();
    URL.revokeObjectURL(url);
    showToast('Pacote de produção JSON exportado.');
  };

  const hasAudio = scenes.some((s) => Boolean(s.audioDataUrl));

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#1E2130]">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">AI Video Studio — Pipeline Audiovisual</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Decupagem real de cenas, prompts visuais, narração sintetizada em WAV via Gemini TTS e exportação de
            legendas .SRT.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportSrt}
            disabled={scenes.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171A26] border border-[#2A2E42] disabled:opacity-40 text-xs font-medium text-zinc-200 cursor-pointer"
          >
            <Subtitles className="w-3.5 h-3.5 text-orange-400" />
            Exportar .SRT
          </button>
          <button
            onClick={handleExportStoryboardJson}
            disabled={scenes.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-40 text-xs font-medium text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar Storyboard JSON
          </button>
        </div>
      </div>

      {/* 10-step transparent pipeline tracker */}
      <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4">
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
          {PIPELINE_STEPS.map((st, idx) => {
            const done =
              (idx === 0 && Boolean(scriptText.trim())) ||
              ((idx === 1 || idx === 2 || idx === 7 || idx === 8) && scenes.length > 0) ||
              ((idx === 5 || idx === 6) && hasAudio);
            return (
              <div
                key={st}
                className={`px-2.5 py-2 rounded-lg border flex items-center gap-1.5 ${
                  done
                    ? 'bg-emerald-950/20 border-emerald-700/40 text-emerald-300'
                    : 'bg-[#0D0F16] border-[#1F2230] text-zinc-500'
                }`}
              >
                {done ? <CheckCircle2 className="w-3.5 h-3.5 shrink-0" /> : <Clapperboard className="w-3.5 h-3.5 shrink-0" />}
                <span className="truncate">{st}</span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Honest integration disclosure for external video rendering */}
      <div className="bg-[#151320] border border-orange-500/30 rounded-xl px-4 py-3 text-xs text-zinc-300 flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-orange-400 shrink-0 mt-0.5" />
        <div>
          <strong className="text-white">Integrações Reais Ativas vs. Renderização MP4:</strong> Decupagem de cenas,
          prompts visuais, legendas .SRT e narração por IA em áudio WAV (<code className="font-mono text-violet-300">gemini-3.8-flash-lite-tts</code>)
          funcionam ao vivo. A renderização final de vídeo MP4 com FFmpeg/Veo externo não está acoplada neste servidor —
          importe imagens/vídeos manualmente por cena ou exporte o pacote (.SRT + WAV + Storyboard JSON) para edição
          final sem simulações falsas.
        </div>
      </div>

      {/* Script & Voice Setup */}
      <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-4 text-xs">
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label className="block text-zinc-400 mb-1">Carregar Roteiro Salvo</label>
            <select
              value={selectedScriptId}
              onChange={(e) => handleSelectSavedScript(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
            >
              <option value="">Usar texto manual abaixo</option>
              {scripts.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.title} (v{s.version})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">Voz da Narração IA (Gemini TTS)</label>
            <select
              value={voiceName}
              onChange={(e) => setVoiceName(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
            >
              {VOICES.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <div className="flex justify-between text-zinc-400 mb-1">
              <span>Velocidade de reprodução</span>
              <span className="font-mono">{playbackRate.toFixed(2)}x</span>
            </div>
            <input
              type="range"
              min={0.75}
              max={1.5}
              step={0.05}
              value={playbackRate}
              onChange={(e) => setPlaybackRate(Number(e.target.value))}
              className="w-full accent-violet-500 mt-1.5"
            />
          </div>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-zinc-400 mb-1">Direção visual das cenas</label>
            <input
              value={visualStyle}
              onChange={(e) => setVisualStyle(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
            />
          </div>
          <div>
            <label className="block text-zinc-400 mb-1">Estilo de interpretação vocal</label>
            <input
              value={voiceStyle}
              onChange={(e) => setVoiceStyle(e.target.value)}
              className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
            />
          </div>
        </div>

        <div>
          <label className="block text-zinc-400 mb-1">Roteiro de entrada para decupagem</label>
          <textarea
            rows={5}
            value={scriptText}
            onChange={(e) => setScriptText(e.target.value)}
            className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg p-3 text-zinc-200 leading-relaxed"
          />
        </div>

        <button
          onClick={handleGenerateScenes}
          disabled={loadingScenes}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white font-medium cursor-pointer"
        >
          {loadingScenes ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
          Dividir Roteiro em Cenas + Prompts Visuais
        </button>
      </div>

      {/* Scene Timeline Cards */}
      {scenes.length > 0 && (
        <div className="space-y-4">
          <h3 className="font-display text-base font-semibold text-white">
            Linha do Tempo de Cenas ({scenes.length} cenas · ~
            {scenes.reduce((a, b) => a + (b.durationSec || 0), 0)}s)
          </h3>

          <div className="space-y-3">
            {scenes.map((sc, idx) => (
              <div
                key={sc.sceneNumber}
                className="bg-[#11131B] border border-[#222534] rounded-xl p-5 grid lg:grid-cols-12 gap-5 text-xs"
              >
                <div className="lg:col-span-3 space-y-2.5">
                  <div className="flex items-center justify-between font-mono text-[11px] text-zinc-400">
                    <span>CENA {String(sc.sceneNumber).padStart(2, '0')}</span>
                    <span>{sc.durationSec}s · {sc.transition}</span>
                  </div>
                  <div className="aspect-video rounded-lg bg-[#0D0F16] border border-[#25293B] overflow-hidden flex items-center justify-center">
                    {sc.customMediaUrl ? (
                      <img src={sc.customMediaUrl} alt={`Cena ${sc.sceneNumber}`} className="w-full h-full object-cover" />
                    ) : (
                      <label className="flex flex-col items-center gap-1.5 text-zinc-500 hover:text-zinc-200 cursor-pointer p-3 text-center">
                        <Upload className="w-4 h-4" />
                        <span>Importar imagem/frame manual</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={(e) => handleUploadSceneMedia(idx, e)}
                          className="hidden"
                        />
                      </label>
                    )}
                  </div>
                  <div className="text-[11px] text-zinc-500">Trilha/SFX: {sc.audioMood}</div>
                </div>

                <div className="lg:col-span-9 space-y-3">
                  <div>
                    <div className="text-zinc-400 font-medium mb-1">Narração da Cena</div>
                    <p className="text-zinc-100 leading-relaxed bg-[#0D0F16] p-3 rounded-lg">{sc.narration}</p>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3">
                    <div>
                      <div className="text-zinc-400 font-medium mb-1">Prompt Visual (16:9)</div>
                      <p className="text-zinc-300 font-mono text-[11px] leading-relaxed bg-[#0D0F16] p-3 rounded-lg">
                        {sc.visualPrompt}
                      </p>
                    </div>
                    <div>
                      <div className="text-zinc-400 font-medium mb-1">Legenda Automática</div>
                      <p className="text-zinc-200 leading-relaxed bg-[#0D0F16] p-3 rounded-lg">{sc.subtitle}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      onClick={() => handleGenerateVoiceForScene(idx)}
                      disabled={generatingAudioIdx !== null}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-orange-500/20 hover:bg-orange-500/30 text-orange-300 font-medium cursor-pointer"
                    >
                      {generatingAudioIdx === idx ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      Gerar Áudio Real ({voiceName})
                    </button>

                    {sc.audioDataUrl && (
                      <div className="flex items-center gap-2">
                        <audio
                          controls
                          src={sc.audioDataUrl}
                          onLoadedMetadata={(e) => {
                            e.currentTarget.playbackRate = playbackRate;
                          }}
                          className="h-8"
                        />
                        <a
                          href={sc.audioDataUrl}
                          download={`cena-${sc.sceneNumber}-${voiceName.toLowerCase()}.wav`}
                          className="px-2.5 py-1.5 rounded bg-[#1A1D2B] hover:bg-[#25293E] text-zinc-200 inline-flex items-center gap-1"
                        >
                          <Download className="w-3 h-3" />
                          WAV
                        </a>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
