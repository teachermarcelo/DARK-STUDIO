import React, { useState } from 'react';
import { Plus, Trash2, ExternalLink, ArrowRight, DollarSign, Link2, CheckCircle2, X } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function MonetizationView() {
  const { channels, products, saveProduct, updateProduct, deleteProduct, showToast } = useApp();

  const [showModal, setShowModal] = useState(false);
  const [kind, setKind] = useState<'digital' | 'affiliate'>('digital');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('E-book');
  const [price, setPrice] = useState(47);
  const [checkoutUrl, setCheckoutUrl] = useState('');
  const [description, setDescription] = useState('');

  // YPP calculations from real user channels
  const primaryChannel = channels[0];
  const subs = primaryChannel?.subscribers || 0;
  const watchHours = primaryChannel?.watchHours || 0;
  const subsPct = Math.min(100, Math.round((subs / 1000) * 100));
  const hoursPct = Math.min(100, Math.round((watchHours / 4000) * 100));

  const digitalProducts = products.filter((p) => p.kind === 'digital');
  const affiliateProducts = products.filter((p) => p.kind === 'affiliate');
  const totalClicks = products.reduce((s, p) => s + (p.clicks || 0), 0);
  const totalConversions = products.reduce((s, p) => s + (p.conversions || 0), 0);
  const totalRevenue = products.reduce((s, p) => s + (p.revenueReported || 0), 0);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    try {
      await saveProduct({
        kind,
        name: name.trim(),
        category,
        price,
        checkoutUrl: checkoutUrl.trim(),
        description: description.trim(),
        clicks: 0,
        conversions: 0,
        revenueReported: 0,
      });
      setShowModal(false);
      setName('');
      setCheckoutUrl('');
      setDescription('');
      showToast('Oferta cadastrada na Central de Monetização.');
    } catch (err: any) {
      showToast(err?.message || 'Erro ao cadastrar produto.', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[#1E2130]">
        <div>
          <h2 className="font-display text-2xl font-bold text-white">Monetization Center — YouTube Money Engine</h2>
          <p className="text-sm text-zinc-400 mt-1">
            Acompanhe elegibilidade YPP, gerencie produtos digitais, links de afiliados e receitas informadas no funil.
          </p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-xs font-medium text-white cursor-pointer shrink-0"
        >
          <Plus className="w-4 h-4" />
          Cadastrar Produto ou Afiliado
        </button>
      </div>

      {/* Reported Revenue Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4">
          <div className="text-xs text-zinc-400">Produtos Digitais</div>
          <div className="font-mono text-2xl font-semibold text-white mt-2">{digitalProducts.length}</div>
        </div>
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4">
          <div className="text-xs text-zinc-400">Ofertas de Afiliados</div>
          <div className="font-mono text-2xl font-semibold text-white mt-2">{affiliateProducts.length}</div>
        </div>
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4">
          <div className="text-xs text-zinc-400">Cliques / Conversões (Informados)</div>
          <div className="font-mono text-2xl font-semibold text-orange-400 mt-2">
            {totalClicks} / {totalConversions}
          </div>
        </div>
        <div className="bg-[#11131B] border border-[#222534] rounded-xl p-4">
          <div className="text-xs text-zinc-400">Receita Informada (R$)</div>
          <div className="font-mono text-2xl font-semibold text-emerald-400 mt-2">
            R$ {totalRevenue.toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
          </div>
        </div>
      </div>

      {/* A. YouTube Partner Program + D. Funnel */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-display text-sm font-semibold text-white">A. YouTube Partner Program (YPP)</h3>
              <p className="text-xs text-zinc-400 mt-0.5">
                {primaryChannel
                  ? `Progresso de ${primaryChannel.name} frente aos requisitos públicos de monetização.`
                  : 'Cadastre seu canal no Multi-Channel Manager para acompanhar o progresso YPP.'}
              </p>
            </div>
            <a
              href="https://support.google.com/youtube/answer/72851"
              target="_blank"
              rel="noreferrer"
              className="text-xs text-violet-400 hover:text-violet-300 inline-flex items-center gap-1 shrink-0"
            >
              Requisitos oficiais
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <div className="space-y-3 text-xs">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-zinc-300">Inscritos (meta 1.000)</span>
                <span className="font-mono text-white">
                  {subs.toLocaleString('pt-BR')} / 1.000 ({subsPct}%)
                </span>
              </div>
              <div className="h-2 bg-[#1A1D2B] rounded-full overflow-hidden">
                <div className="h-full bg-violet-500" style={{ width: `${subsPct}%` }} />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between">
                <span className="text-zinc-300">Horas públicas assistidas em 12 meses (meta 4.000h)</span>
                <span className="font-mono text-white">
                  {watchHours.toLocaleString('pt-BR')}h / 4.000h ({hoursPct}%)
                </span>
              </div>
              <div className="h-2 bg-[#1A1D2B] rounded-full overflow-hidden">
                <div className="h-full bg-orange-500" style={{ width: `${hoursPct}%` }} />
              </div>
            </div>

            <div className="pt-2 flex items-center gap-2 text-zinc-400">
              <CheckCircle2 className={`w-4 h-4 ${subs >= 1000 && watchHours >= 4000 ? 'text-emerald-400' : 'text-zinc-600'}`} />
              <span>
                Status:{' '}
                {subs >= 1000 && watchHours >= 4000
                  ? 'Requisitos quantitativos atingidos (sujeito à revisão oficial do YouTube)'
                  : 'Em construção — combine AdSense com produtos digitais desde o dia 1'}
              </span>
            </div>
          </div>
        </div>

        {/* D. Funnel Architecture */}
        <div className="lg:col-span-6 bg-[#11131B] border border-[#222534] rounded-xl p-5 space-y-4">
          <div>
            <h3 className="font-display text-sm font-semibold text-white">D. Funil de Conversão YouTube → Checkout</h3>
            <p className="text-xs text-zinc-400 mt-0.5">
              Estrutura recomendada para monetizar audiências qualificadas independentemente do RPM de anúncios.
            </p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs">
            {[
              { step: '01. Vídeo Dark', detail: 'Dor específica + gancho' },
              { step: '02. Descrição & Fixado', detail: 'CTA contextual + link UTM' },
              { step: '03. Link Rastreável', detail: 'Origem por vídeo/nicho' },
              { step: '04. Página de Vendas', detail: 'Prova e checklist claro' },
              { step: '05. Checkout', detail: 'E-book, guia ou afiliado' },
              { step: '06. Conversão', detail: 'Registro real de vendas' },
            ].map((f) => (
              <div key={f.step} className="bg-[#0D0F16] border border-[#222534] rounded-lg p-3">
                <div className="font-semibold text-white flex items-center justify-between">
                  <span>{f.step}</span>
                  <ArrowRight className="w-3 h-3 text-violet-400" />
                </div>
                <div className="text-[11px] text-zinc-500 mt-1">{f.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* B & C. Products & Affiliates Table */}
      <div className="bg-[#11131B] border border-[#222534] rounded-xl overflow-x-auto">
        <div className="p-4 border-b border-[#1E2130] flex items-center justify-between">
          <h3 className="font-display text-sm font-semibold text-white">
            B &amp; C. Produtos Digitais e Links de Afiliados ({products.length})
          </h3>
          <span className="text-[11px] text-zinc-500">Registre cliques e vendas reais ou via webhook externo</span>
        </div>

        {products.length === 0 ? (
          <div className="p-8 text-center text-xs text-zinc-400">
            Nenhum produto digital ou afiliado cadastrado ainda. Clique em "Cadastrar Produto ou Afiliado".
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#1E2130] text-[11px] text-zinc-500">
                <th className="py-3 px-4 font-medium">Oferta</th>
                <th className="py-3 px-4 font-medium">Tipo / Categoria</th>
                <th className="py-3 px-4 font-medium text-right">Preço</th>
                <th className="py-3 px-4 font-medium text-right">Cliques</th>
                <th className="py-3 px-4 font-medium text-right">Conversões</th>
                <th className="py-3 px-4 font-medium text-right">Receita Informada</th>
                <th className="py-3 px-4 font-medium text-right">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1A1D2B]">
              {products.map((p) => (
                <tr key={p.id} className="hover:bg-[#151824]">
                  <td className="py-3 px-4">
                    <div className="font-medium text-white flex items-center gap-1.5">
                      {p.kind === 'digital' ? (
                        <DollarSign className="w-3.5 h-3.5 text-violet-400" />
                      ) : (
                        <Link2 className="w-3.5 h-3.5 text-orange-400" />
                      )}
                      {p.name}
                    </div>
                    {p.description && <div className="text-[11px] text-zinc-500 line-clamp-1">{p.description}</div>}
                  </td>
                  <td className="py-3 px-4 text-zinc-300">
                    {p.kind === 'digital' ? 'Produto Digital' : 'Afiliado'} · {p.category}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-zinc-200">
                    R$ {p.price.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-zinc-200">{p.clicks}</td>
                  <td className="py-3 px-4 text-right font-mono text-zinc-200">{p.conversions}</td>
                  <td className="py-3 px-4 text-right font-mono text-emerald-400">
                    R$ {p.revenueReported.toFixed(2)}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <div className="inline-flex items-center gap-1.5">
                      <button
                        onClick={() => updateProduct(p.id, { clicks: p.clicks + 1 })}
                        className="px-2 py-1 rounded bg-[#1A1D2B] hover:bg-[#25293E] text-zinc-200 cursor-pointer"
                      >
                        +1 Clique
                      </button>
                      <button
                        onClick={() =>
                          updateProduct(p.id, {
                            conversions: p.conversions + 1,
                            revenueReported: Number((p.revenueReported + p.price).toFixed(2)),
                          })
                        }
                        className="px-2 py-1 rounded bg-emerald-950/50 hover:bg-emerald-900/60 text-emerald-300 cursor-pointer"
                      >
                        +1 Venda
                      </button>
                      {p.checkoutUrl && (
                        <a
                          href={p.checkoutUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="p-1.5 rounded bg-[#1A1D2B] text-zinc-300 hover:text-white"
                          title="Abrir link"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                      <button
                        onClick={() => deleteProduct(p.id)}
                        className="p-1.5 text-zinc-500 hover:text-red-400 cursor-pointer"
                        title="Excluir"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Add Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/75 flex items-center justify-center p-4">
          <div className="bg-[#11131B] border border-[#25293B] rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-semibold text-white">Cadastrar Oferta de Monetização</h3>
              <button onClick={() => setShowModal(false)} className="text-zinc-400 hover:text-white cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSave} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setKind('digital')}
                  className={`py-2 rounded-lg border font-medium cursor-pointer ${
                    kind === 'digital'
                      ? 'bg-violet-600/20 border-violet-500 text-white'
                      : 'bg-[#0D0F16] border-[#25293B] text-zinc-400'
                  }`}
                >
                  Produto Digital
                </button>
                <button
                  type="button"
                  onClick={() => setKind('affiliate')}
                  className={`py-2 rounded-lg border font-medium cursor-pointer ${
                    kind === 'affiliate'
                      ? 'bg-orange-500/20 border-orange-500 text-white'
                      : 'bg-[#0D0F16] border-[#25293B] text-zinc-400'
                  }`}
                >
                  Link de Afiliado
                </button>
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Nome do produto / oferta *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Ex.: Checklist 72h de Preparação Urbana (PDF)"
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-zinc-400 mb-1">Categoria</label>
                  <input
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                  />
                </div>
                <div>
                  <label className="block text-zinc-400 mb-1">Preço / Comissão (R$)</label>
                  <input
                    type="number"
                    min={0}
                    step={0.5}
                    value={price}
                    onChange={(e) => setPrice(Number(e.target.value))}
                    className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 font-mono text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Link de checkout / afiliado rastreável</label>
                <input
                  type="url"
                  value={checkoutUrl}
                  onChange={(e) => setCheckoutUrl(e.target.value)}
                  placeholder="https://..."
                  className="w-full bg-[#0D0F16] border border-[#25293B] rounded-lg px-3 py-2 text-white"
                />
              </div>
              <div>
                <label className="block text-zinc-400 mb-1">Descrição</label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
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
                  Salvar Oferta
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
