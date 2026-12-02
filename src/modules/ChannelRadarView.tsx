import React, { useMemo, useState } from 'react';
import { Search, BookmarkPlus, Eye, Plus, Trash2, Loader2, ExternalLink, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { DEMO_COMPETITORS } from '../data/demoDatasets';
import { formatCompactNumber } from '../lib/intelligenceEngine';
import { api } from '../lib/api';
import { CompetitorChannel } from '../types/domain';

export function ChannelRadarView() {
  const { competitors, saveCompetitor, deleteCompetitor, navigateWithDraft, showToast, globalSearch } = useApp();

  const [queryText, setQueryText] = useState('');
  const [nicheFilter, setNicheFilter] = useState('Todos');
  const [countryFilter, setCountryFilter] = useState('Todos');
  const [minSubs, setMinSubs] = useState(0);
  const [searching, setSearching] = useState(false);
  const [liveChannels, setLiveChannels] = useState<CompetitorChannel[]>([]);
  const [selectedChannel, setSelectedChannel] = useState<CompetitorChannel | null>(null);
  const [showAddForm, setShowAddForm] = useState(false);

  // Manual competitor form
  const [fName, setFName] = useState('');
  const [fHandle, setFHandle] = useState('');
  const [fNiche, setFNiche] = useState('Sobrevivência');
  const [fCountry, setFCountry] = useState('BR');
  const [fSubs, setFSubs] = useState(25000);
  const [fViews, setFViews] = useState(2400000);
  const [fVideos, setFVideos] = useState(48);
  const [fFreq, setFFreq] = useState('2 vídeos / semana');
  const [fUrl, setFUrl] = useState('');

  const handleLiveSearch = async () => {
    setSearching(true);
    try {
      const res = await api.searchYoutubeChannels({
        q: queryText.trim() || (nicheFilter !== 'Todos' ? nicheFilter : 'documentário curiosidades'),
        regionCode: countryFilter !== 'Todos' ? countryFilter : 'BR',
        lang: countryFilter === 'US' ? 'en' : 'pt',
      });
      if (res.source === 'demo_required') {
        showToast(res.message || 'Configure YOUTUBE_API_KEY nos Secrets para descoberta ao vivo.', 'info');
        return;
      }
      const mapped: CompetitorChannel[] = (res.items || []).map((c: any) => ({
        id: `ytch_${c.youtubeChannelId}`,
        youtubeChannelId: c.youtubeChannelId,
        name: c.name,
        handle: c.handle,
        niche: nicheFilter !== 'Todos' ? nicheFilter : queryText || 'Geral',
        country: c.country || 'BR',
        language: c.language || 'pt',
        subscribers: c.subscribers,
        totalViews: c.totalViews,
        videoCount: c.videoCount,
        avgViews: c.avgViews,
        postingFrequency: 'Via YouTube API',
        channelUrl: c.channelUrl,
        thumbnailUrl: c.thumbnailUrl,
        publishedAt: c.publishedAt,
        notes: (c.description || '').slice(0, 300),
        isDemo: false,
      }));
      setLiveChannels(mapped);
      showToast(`${mapped.length} canais encontrados via YouTube Data API v3.`);
    } catch (err: any) {
      showToast(err?.message || 'Erro ao pesquisar canais.', 'error');
    } finally {
      setSearching(false);
    }
  };

  const handleManualSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fName.trim()) return;
    try {
      await saveCompetitor({
        name: fName.trim(),
        handle: fHandle.trim() || `@${fName.toLowerCase().replace(/\s+/g, '')}`,
        niche: fNiche,
        country: fCountry,
        language: fCountry === 'US' ? 'en' : 'pt',
        subscribers: fSubs,
        totalViews: fViews,
        videoCount: fVideos,
        avgViews: Math.round(fViews / Math.max(fVideos, 1)),
        postingFrequency: fFreq,
        channelUrl: fUrl.trim(),
        isDemo: false,
      });
      setShowAddForm(false);
      setFName('');
      setFHandle('');
      setFUrl('');
      showToast('Canal salvo na sua lista de monitoramento.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao salvar canal.', 'error');
    }
  };

  const allChannels = useMemo(() => {
    const merged = [...liveChannels, ...competitors, ...DEMO_COMPETITORS];
    const needle = (queryText || globalSearch).trim().toLowerCase();
    return merged.filter((c) => {
      if (nicheFilter !== 'Todos' && c.niche !== nicheFilter) return false;
      if (countryFilter !== 'Todos' && c.country !== countryFilter) return false;
      if (c.subscribers < minSubs) return false;
      if (needle && !c.name.toLowerCase().includes(needle) && !c.niche.toLowerCase().includes(needle)) return false;
      return true;
    });
  }, [liveChannels, competitors, nicheFilter, countryFilter, minSubs, queryText, globalSearch]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#1E2130]">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Channel Radar — Descoberta de Canais</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Descubra canais dark em ascensão, compare eficiência por vídeo e adicione à sua lista de monitoramento.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setShowAddForm(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#171A26] border border-[#2A2E42] hover:border-violet-500 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="w-4 h-4 text-orange-400" />
            Adicionar Canal
          </button>
          <button
            onClick={handleLiveSearch}
            disabled={searching}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-xs font-medium text-white cursor-pointer"
          >
            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Buscar via YouTube API
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4 grid grid-cols-1 md:grid-cols-4 gap-3 text-xs">
        <input
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Pesquisar canal ou tema..."
          className="bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
        />
        <select
          value={nicheFilter}
          onChange={(e) => setNicheFilter(e.target.value)}
          className="bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
        >
          <option value="Todos">Nicho: Todos</option>
          <option value="Sobrevivência">Sobrevivência</option>
          <option value="Mistérios">Mistérios</option>
          <option value="Inteligência artificial">Inteligência artificial</option>
          <option value="Finanças">Finanças</option>
        </select>
        <select
          value={countryFilter}
          onChange={(e) => setCountryFilter(e.target.value)}
          className="bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
        >
          <option value="Todos">País: Todos</option>
          <option value="BR">Brasil (BR)</option>
          <option value="US">Estados Unidos (US)</option>
          <option value="ES">Espanha (ES)</option>
        </select>
        <select
          value={minSubs}
          onChange={(e) => setMinSubs(Number(e.target.value))}
          className="bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-zinc-200"
        >
          <option value={0}>Inscritos: Qualquer</option>
          <option value={10000}>10K+ inscritos</option>
          <option value={30000}>30K+ inscritos</option>
          <option value={50000}>50K+ inscritos</option>
        </select>
      </div>

      {/* Table / Cards */}
      <div className="bg-[#11131B] border border-[#222534] rounded-xl overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#1E2130] text-[11px] text-zinc-500">
              <th className="py-3 px-4 font-medium">Canal</th>
              <th className="py-3 px-4 font-medium">Nicho / País</th>
              <th className="py-3 px-4 font-medium text-right">Inscritos</th>
              <th className="py-3 px-4 font-medium text-right">Views Totais</th>
              <th className="py-3 px-4 font-medium text-right">Vídeos</th>
              <th className="py-3 px-4 font-medium text-right">Média / Vídeo</th>
              <th className="py-3 px-4 font-medium">Frequência</th>
              <th className="py-3 px-4 font-medium text-right">Ações</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1A1D2B] text-xs">
            {allChannels.map((ch) => {
              const saved = competitors.some((c) => c.id === ch.id);
              const efficiencyRatio = (ch.avgViews / Math.max(ch.subscribers, 1)).toFixed(2);
              return (
                <tr key={ch.id} className="hover:bg-[#151824] transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      {ch.thumbnailUrl ? (
                        <img
                          src={ch.thumbnailUrl}
                          alt={ch.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-full object-cover border border-[#2A2E42] shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-violet-600/20 text-violet-300 flex items-center justify-center font-semibold shrink-0">
                          {ch.name.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="font-medium text-white">{ch.name}</div>
                        <div className="text-[11px] text-zinc-500">
                          {ch.handle || '@canal'} · {ch.isDemo ? 'Demonstração' : saved ? 'Monitorado' : 'API'}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-4 text-zinc-300">
                    {ch.niche} · {ch.country}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-white">{formatCompactNumber(ch.subscribers)}</td>
                  <td className="py-3.5 px-4 text-right font-mono text-zinc-300">{formatCompactNumber(ch.totalViews)}</td>
                  <td className="py-3.5 px-4 text-right font-mono text-zinc-300">{ch.videoCount}</td>
                  <td className="py-3.5 px-4 text-right font-mono">
                    <span className="text-orange-400">{formatCompactNumber(ch.avgViews)}</span>
                    <span className="block text-[10px] text-zinc-500">{efficiencyRatio}x subs</span>
                  </td>
                  <td className="py-3.5 px-4 text-zinc-400">{ch.postingFrequency || '--'}</td>
                  <td className="py-3.5 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => setSelectedChannel(ch)}
                        className="px-2.5 py-1.5 rounded-lg bg-violet-600/20 hover:bg-violet-600/30 text-violet-200 font-medium inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Analisar Canal
                      </button>
                      {!saved ? (
                        <button
                          onClick={async () => {
                            await saveCompetitor({
                              youtubeChannelId: ch.youtubeChannelId || '',
                              name: ch.name,
                              handle: ch.handle || '',
                              niche: ch.niche,
                              country: ch.country,
                              language: ch.language,
                              subscribers: ch.subscribers,
                              totalViews: ch.totalViews,
                              videoCount: ch.videoCount,
                              avgViews: ch.avgViews,
                              postingFrequency: ch.postingFrequency || '',
                              channelUrl: ch.channelUrl || '',
                              thumbnailUrl: ch.thumbnailUrl || '',
                              notes: ch.notes || '',
                              isDemo: ch.isDemo,
                            });
                            showToast(`${ch.name} salvo na lista de monitoramento.`);
                          }}
                          title="Salvar na lista de monitoramento"
                          className="p-1.5 rounded-lg bg-[#1A1D2B] hover:bg-[#25293E] text-zinc-200 cursor-pointer"
                        >
                          <BookmarkPlus className="w-4 h-4" />
                        </button>
                      ) : (
                        <button
                          onClick={() => deleteCompetitor(ch.id)}
                          title="Remover do monitoramento"
                          className="p-1.5 rounded-lg bg-[#1A1D2B] hover:bg-red-950/60 text-zinc-400 hover:text-red-300 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Detail drawer */}
      {selectedChannel && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-end">
          <div className="w-full max-w-md h-full bg-[#11131B] border-l border-[#25293B] p-6 overflow-y-auto space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-lg font-bold text-white">{selectedChannel.name}</h3>
                <p className="text-xs text-zinc-400">
                  {selectedChannel.handle} · {selectedChannel.niche} · {selectedChannel.country}
                </p>
              </div>
              <button onClick={() => setSelectedChannel(null)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="bg-[#161925] rounded-lg p-3">
                <div className="text-zinc-500">Inscritos</div>
                <div className="font-mono text-lg font-semibold text-white mt-0.5">
                  {formatCompactNumber(selectedChannel.subscribers)}
                </div>
              </div>
              <div className="bg-[#161925] rounded-lg p-3">
                <div className="text-zinc-500">Média por vídeo</div>
                <div className="font-mono text-lg font-semibold text-orange-400 mt-0.5">
                  {formatCompactNumber(selectedChannel.avgViews)}
                </div>
              </div>
              <div className="bg-[#161925] rounded-lg p-3">
                <div className="text-zinc-500">Relação Views/Inscritos</div>
                <div className="font-mono text-lg font-semibold text-violet-400 mt-0.5">
                  {(selectedChannel.avgViews / Math.max(selectedChannel.subscribers, 1)).toFixed(2)}x
                </div>
              </div>
              <div className="bg-[#161925] rounded-lg p-3">
                <div className="text-zinc-500">Cadência</div>
                <div className="text-sm font-semibold text-white mt-1">
                  {selectedChannel.postingFrequency || 'Não informada'}
                </div>
              </div>
            </div>

            {selectedChannel.notes && (
              <div className="text-xs text-zinc-300 leading-relaxed bg-[#0D0F16] border border-[#222534] rounded-lg p-3.5">
                {selectedChannel.notes}
              </div>
            )}

            <div className="space-y-2 pt-2">
              <button
                onClick={() => {
                  setSelectedChannel(null);
                  navigateWithDraft('channel-spy', { niche: selectedChannel.niche });
                }}
                className="w-full py-2.5 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium cursor-pointer"
              >
                Abrir Comparativo no Channel Spy
              </button>
              {selectedChannel.channelUrl && (
                <a
                  href={selectedChannel.channelUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full py-2.5 rounded-lg bg-[#1A1D2B] hover:bg-[#23273A] text-zinc-200 text-xs font-medium flex items-center justify-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Abrir no YouTube
                </a>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Manual add modal */}
      {showAddForm && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#11131B] border border-[#25293B] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">Monitorar Canal Concorrente</h3>
              <button onClick={() => setShowAddForm(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleManualSave} className="space-y-3 text-xs">
              <div>
                <label className="block text-zinc-400 mb-1">Nome do canal *</label>
                <input
                  required
                  value={fName}
                  onChange={(e) => setFName(e.target.value)}
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1">Handle</label>
                  <input
                    value={fHandle}
                    onChange={(e) => setFHandle(e.target.value)}
                    placeholder="@canal"
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Nicho</label>
                  <input
                    value={fNiche}
                    onChange={(e) => setFNiche(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1">Inscritos</label>
                  <input
                    type="number"
                    min={0}
                    value={fSubs}
                    onChange={(e) => setFSubs(Number(e.target.value))}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Views totais</label>
                  <input
                    type="number"
                    min={0}
                    value={fViews}
                    onChange={(e) => setFViews(Number(e.target.value))}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Vídeos</label>
                  <input
                    type="number"
                    min={1}
                    value={fVideos}
                    onChange={(e) => setFVideos(Number(e.target.value))}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 font-mono text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1">País</label>
                  <input
                    value={fCountry}
                    onChange={(e) => setFCountry(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Frequência</label>
                  <input
                    value={fFreq}
                    onChange={(e) => setFFreq(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">URL do canal</label>
                <input
                  value={fUrl}
                  onChange={(e) => setFUrl(e.target.value)}
                  placeholder="https://youtube.com/@..."
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddForm(false)} className="px-3 py-2 text-zinc-400 cursor-pointer">
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white font-medium cursor-pointer"
                >
                  Salvar Concorrente
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
