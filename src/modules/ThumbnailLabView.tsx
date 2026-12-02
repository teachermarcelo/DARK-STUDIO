import React, { useEffect, useRef, useState } from 'react';
import { Download, Save, Sparkles, Upload, Trash2, Loader2, SplitSquareHorizontal } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_THUMBNAILS } from '../data/demoDatasets';
import { api } from '../lib/api';

const PRESET_BACKGROUNDS = [
  { label: 'Apagão Urbano', url: DEMO_THUMBNAILS.blackout },
  { label: 'Mistério Submerso', url: DEMO_THUMBNAILS.ancient },
  { label: 'Processador IA', url: DEMO_THUMBNAILS.aiFuture },
  { label: 'Macro Finanças', url: DEMO_THUMBNAILS.finance },
  { label: 'Bunker 30 Dias', url: DEMO_THUMBNAILS.underground },
];

export function ThumbnailLabView() {
  const { thumbnails, saveThumbnail, deleteThumbnail, incrementAiCredit, showToast } = useApp();

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [title, setTitle] = useState('Conceito Apagão 30 Dias');
  const [headlineText, setHeadlineText] = useState('30 DIAS SEM ENERGIA');
  const [subText, setSubText] = useState('VOCÊ SOBREVIVERIA?');
  const [backgroundUrl, setBackgroundUrl] = useState(DEMO_THUMBNAILS.blackout);
  const [textColor, setTextColor] = useState('#FFFFFF');
  const [accentColor, setAccentColor] = useState('#F97316');
  const [fontFamily, setFontFamily] = useState('Plus Jakarta Sans');
  const [scrimOpacity, setScrimOpacity] = useState(0.55);
  const [promptNotes, setPromptNotes] = useState(
    'Cinematic dark metropolis during a total power blackout, warm emergency lantern in foreground, high contrast 1280x720'
  );

  // Version B comparison + Click Intelligence Lab
  const [compareMode, setCompareMode] = useState(false);
  const [headlineB, setHeadlineB] = useState('O FIM DA REDE ELÉTRICA');
  const [titleA, setTitleA] = useState('O que acontece quando a energia acaba por 30 dias?');
  const [titleB, setTitleB] = useState('30 dias sem energia: você sobreviveria?');
  const [loadingClick, setLoadingClick] = useState(false);
  const [clickReport, setClickReport] = useState<{
    comparisonSummary: string;
    conceptAStrengths: string[];
    conceptBStrengths: string[];
    suggestedVariations: string[];
    imagePrompt: string;
    testProtocol: string[];
  } | null>(null);

  // Draw real 1280x720 thumbnail onto canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      ctx.clearRect(0, 0, 1280, 720);
      // Cover fit
      const scale = Math.max(1280 / img.width, 720 / img.height);
      const w = img.width * scale;
      const h = img.height * scale;
      ctx.drawImage(img, (1280 - w) / 2, (720 - h) / 2, w, h);

      // Measured contrast scrim
      const grad = ctx.createLinearGradient(0, 0, 1280, 720);
      grad.addColorStop(0, `rgba(9, 10, 15, ${scrimOpacity})`);
      grad.addColorStop(0.55, `rgba(9, 10, 15, ${scrimOpacity * 0.45})`);
      grad.addColorStop(1, `rgba(9, 10, 15, ${scrimOpacity * 0.85})`);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 1280, 720);

      // Main headline
      ctx.textBaseline = 'top';
      ctx.font = `800 92px "${fontFamily}", sans-serif`;
      ctx.shadowColor = 'rgba(0,0,0,0.85)';
      ctx.shadowBlur = 18;
      ctx.shadowOffsetY = 6;
      ctx.fillStyle = textColor;

      const words = headlineText.toUpperCase().split(' ');
      const lines: string[] = [];
      let curr = '';
      for (const word of words) {
        const test = curr ? `${curr} ${word}` : word;
        if (ctx.measureText(test).width > 980 && curr) {
          lines.push(curr);
          curr = word;
        } else {
          curr = test;
        }
      }
      if (curr) lines.push(curr);

      let y = 130;
      lines.slice(0, 3).forEach((line) => {
        ctx.fillText(line, 72, y);
        y += 108;
      });

      // Subtext highlight block
      if (subText.trim()) {
        ctx.shadowBlur = 0;
        ctx.font = `700 48px "${fontFamily}", sans-serif`;
        const metrics = ctx.measureText(subText.toUpperCase());
        const padX = 24;
        const boxW = Math.min(metrics.width + padX * 2, 1100);
        ctx.fillStyle = accentColor;
        ctx.fillRect(72, y + 24, boxW, 74);
        ctx.fillStyle = '#090A0F';
        ctx.fillText(subText.toUpperCase(), 72 + padX, y + 36);
      }
    };
    img.src = backgroundUrl;
  }, [backgroundUrl, headlineText, subText, textColor, accentColor, fontFamily, scrimOpacity]);

  const handleUploadImage = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setBackgroundUrl(reader.result);
        showToast('Imagem própria carregada no estúdio 1280×720.');
      }
    };
    reader.readAsDataURL(file);
  };

  const handleExportPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    try {
      const dataUrl = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'thumbnail'}-1280x720.png`;
      a.click();
      showToast('Thumbnail 1280×720 exportada em PNG.');
    } catch {
      showToast('Não foi possível exportar PNG desta origem de imagem.', 'error');
    }
  };

  const handleSaveToGallery = async () => {
    try {
      // Avoid storing giant base64 data URLs in Firestore (>1000 chars); fallback to preset URL if uploaded locally
      const storedBg = backgroundUrl.startsWith('data:') ? DEMO_THUMBNAILS.blackout : backgroundUrl;
      await saveThumbnail({
        title,
        headlineText,
        subText,
        backgroundUrl: storedBg,
        prompt: promptNotes,
        textColor,
        accentColor,
        fontFamily,
        notes: backgroundUrl.startsWith('data:') ? 'Editado com upload local (exporte PNG localmente).' : '',
      });
      showToast('Conceito salvo na galeria de thumbnails.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao salvar thumbnail.', 'error');
    }
  };

  const handleRunClickIntelligence = async () => {
    setLoadingClick(true);
    try {
      const res = await api.analyzeClickIntelligence({
        topic: title,
        titleA,
        titleB,
        thumbA: `${headlineText} / ${subText}`,
        thumbB: `${headlineB} / ${subText}`,
      });
      setClickReport(res);
      if (res.imagePrompt) setPromptNotes(res.imagePrompt);
      await incrementAiCredit(1);
      showToast('Análise do Click Intelligence Lab concluída.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao executar Click Intelligence.', 'error');
    } finally {
      setLoadingClick(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#1E2130]">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Click Intelligence &amp; Thumbnail Lab (1280×720)</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Crie, compare variações A/B e exporte thumbnails reais em 1280×720 pixels com análise editorial de promessa
            e clareza.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setCompareMode((v) => !v)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171A26] border border-[#2A2E42] text-xs font-medium text-zinc-200 cursor-pointer"
          >
            <SplitSquareHorizontal className="w-3.5 h-3.5 text-orange-400" />
            {compareMode ? 'Fechar Comparação A/B' : 'Comparar Versão A/B'}
          </button>
          <button
            onClick={handleSaveToGallery}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171A26] border border-[#2A2E42] hover:border-violet-500 text-xs font-medium text-white cursor-pointer"
          >
            <Save className="w-3.5 h-3.5 text-violet-400" />
            Salvar na Galeria
          </button>
          <button
            onClick={handleExportPng}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Exportar PNG 1280×720
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-6">
        {/* Left: Live 1280x720 Canvas + Optional A/B preview */}
        <div className="lg:col-span-7 space-y-4">
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4 space-y-3">
            <div className="flex items-center justify-between text-xs text-zinc-400">
              <span>Canvas Real de Exportação · Versão A</span>
              <span className="font-mono text-zinc-500">1280 × 720 px (16:9)</span>
            </div>
            <canvas
              ref={canvasRef}
              width={1280}
              height={720}
              className="w-full h-auto rounded-lg border border-[#25293B] bg-black"
            />
          </div>

          {compareMode && (
            <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4 space-y-3">
              <div className="flex items-center justify-between text-xs text-zinc-400">
                <span>Prévia Rápida · Versão B (Teste de Promessa)</span>
                <input
                  value={headlineB}
                  onChange={(e) => setHeadlineB(e.target.value)}
                  className="bg-[#0D0F16] border border-[#25293B] rounded px-2.5 py-1 text-xs text-white w-56"
                />
              </div>
              <div className="relative aspect-video rounded-lg overflow-hidden border border-[#25293B]">
                <img
                  src={backgroundUrl}
                  alt="Versão B"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-tr from-black/85 via-black/40 to-transparent" />
                <div className="absolute left-6 top-8 right-6 space-y-3">
                  <div className="font-display font-extrabold text-2xl sm:text-4xl tracking-tight text-white drop-shadow">
                    {headlineB.toUpperCase()}
                  </div>
                  {subText && (
                    <span
                      className="inline-block px-3 py-1 text-sm sm:text-base font-bold text-black"
                      style={{ backgroundColor: accentColor }}
                    >
                      {subText.toUpperCase()}
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Click Intelligence Lab */}
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-4">
            <div>
              <h3 className="font-display text-sm font-semibold text-white">Click Intelligence Lab — Teste A/B Editorial</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                Avalie clareza da promessa e gere prompts visuais. Validação real de CTR deve ser feita no YouTube
                Analytics do canal conectado.
              </p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Título Versão A</label>
                <input
                  value={titleA}
                  onChange={(e) => setTitleA(e.target.value)}
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Título Versão B</label>
                <input
                  value={titleB}
                  onChange={(e) => setTitleB(e.target.value)}
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                />
              </div>
            </div>
            <button
              onClick={handleRunClickIntelligence}
              disabled={loadingClick}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-xs font-medium text-white cursor-pointer"
            >
              {loadingClick ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
              Analisar Conceitos A/B com IA
            </button>

            {clickReport && (
              <div className="pt-3 border-t border-[#1E2130] space-y-3 text-xs">
                <p className="text-zinc-300 leading-relaxed">{clickReport.comparisonSummary}</p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="bg-[#0D0F16] p-3 rounded-lg space-y-1">
                    <div className="font-medium text-violet-300">Pontos Fortes — Versão A</div>
                    {clickReport.conceptAStrengths.map((s, i) => (
                      <div key={i} className="text-zinc-300">
                        · {s}
                      </div>
                    ))}
                  </div>
                  <div className="bg-[#0D0F16] p-3 rounded-lg space-y-1">
                    <div className="font-medium text-orange-300">Pontos Fortes — Versão B</div>
                    {clickReport.conceptBStrengths.map((s, i) => (
                      <div key={i} className="text-zinc-300">
                        · {s}
                      </div>
                    ))}
                  </div>
                </div>
                <div className="bg-[#0D0F16] p-3 rounded-lg space-y-1">
                  <div className="font-medium text-white">Protocolo de Teste Recomendado</div>
                  {clickReport.testProtocol.map((t, i) => (
                    <div key={i} className="text-zinc-400">
                      {i + 1}. {t}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right: Controls */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-4 text-xs">
            <h3 className="font-display text-sm font-semibold text-white">Controles Visuais</h3>

            <div>
              <label className="block text-zinc-400 mb-1">Nome do conceito</label>
              <input
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-zinc-400 mb-1">Texto Principal (2–4 palavras)</label>
              <input
                value={headlineText}
                onChange={(e) => setHeadlineText(e.target.value)}
                className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div>
              <label className="block text-zinc-400 mb-1">Faixa de Destaque</label>
              <input
                value={subText}
                onChange={(e) => setSubText(e.target.value)}
                className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
              />
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-zinc-400 mb-1">Cor do texto</label>
                <input
                  type="color"
                  value={textColor}
                  onChange={(e) => setTextColor(e.target.value)}
                  className="w-full h-9 bg-[#0D0F16] border border-[#25293B] rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Cor de destaque</label>
                <input
                  type="color"
                  value={accentColor}
                  onChange={(e) => setAccentColor(e.target.value)}
                  className="w-full h-9 bg-[#0D0F16] border border-[#25293B] rounded-lg cursor-pointer"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Tipografia</label>
                <select
                  value={fontFamily}
                  onChange={(e) => setFontFamily(e.target.value)}
                  className="w-full h-9 bg-[#0D0F16] border border-[#25293B] rounded-lg px-2 text-zinc-200"
                >
                  <option value="Plus Jakarta Sans">Jakarta</option>
                  <option value="DM Sans">DM Sans</option>
                  <option value="Impact">Impact</option>
                </select>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-zinc-400 mb-1">
                <span>Contraste do Scrim</span>
                <span className="font-mono">{Math.round(scrimOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0.15}
                max={0.85}
                step={0.05}
                value={scrimOpacity}
                onChange={(e) => setScrimOpacity(Number(e.target.value))}
                className="w-full accent-violet-500"
              />
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-zinc-400">Cenário Base</span>
                <label className="inline-flex items-center gap-1 text-violet-400 hover:text-violet-300 cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  Upload de Imagem
                  <input type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />
                </label>
              </div>
              <div className="grid grid-cols-5 gap-2">
                {PRESET_BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.label}
                    onClick={() => setBackgroundUrl(bg.url)}
                    className={`rounded-md overflow-hidden border-2 cursor-pointer ${
                      backgroundUrl === bg.url ? 'border-violet-500' : 'border-transparent opacity-70 hover:opacity-100'
                    }`}
                    title={bg.label}
                  >
                    <img src={bg.url} alt={bg.label} referrerPolicy="no-referrer" className="w-full h-11 object-cover" />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-zinc-400 mb-1">Prompt para Geração de Imagem Externa</label>
              <textarea
                rows={3}
                value={promptNotes}
                onChange={(e) => setPromptNotes(e.target.value)}
                className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg p-2.5 text-zinc-200 leading-relaxed"
              />
            </div>
          </div>

          {/* Saved Gallery */}
          <div className="bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-3">
            <h3 className="font-display text-sm font-semibold text-white">Galeria Salva ({thumbnails.length})</h3>
            {thumbnails.length === 0 ? (
              <p className="text-xs text-zinc-500">Salve seus conceitos para comparar versões depois.</p>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {thumbnails.map((th) => (
                  <div key={th.id} className="bg-[#0D0F16] border border-[#222534] rounded-lg overflow-hidden">
                    <img
                      src={th.backgroundUrl}
                      alt={th.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-20 object-cover cursor-pointer"
                      onClick={() => {
                        setTitle(th.title);
                        setHeadlineText(th.headlineText);
                        setSubText(th.subText || '');
                        setBackgroundUrl(th.backgroundUrl);
                        if (th.accentColor) setAccentColor(th.accentColor);
                      }}
                    />
                    <div className="p-2 flex items-center justify-between gap-1">
                      <span className="text-[11px] text-zinc-200 truncate">{th.title}</span>
                      <button
                        onClick={() => deleteThumbnail(th.id)}
                        className="text-zinc-500 hover:text-red-400 cursor-pointer"
                        title="Excluir"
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
    </div>
  );
}
