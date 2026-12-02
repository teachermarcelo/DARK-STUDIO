import React, { useState } from 'react';
import {
  LayoutDashboard,
  Sparkles,
  Flame,
  Radar,
  Eye,
  Compass,
  Lightbulb,
  FileText,
  Image as ImageIcon,
  Search,
  Kanban,
  Clapperboard,
  CalendarRange,
  BarChart3,
  DollarSign,
  Tv,
  Bell,
  Shield,
  LogOut,
  Menu,
  X,
  ChevronDown,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { ModuleId } from '../types/domain';

interface NavGroup {
  label: string;
  items: Array<{ id: ModuleId; label: string; icon: React.ComponentType<{ className?: string }> }>;
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Central',
    items: [
      { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
      { id: 'opportunities', label: 'Opportunity Engine', icon: Sparkles },
    ],
  },
  {
    label: 'Inteligência de Mercado',
    items: [
      { id: 'viral-radar', label: 'Viral Radar', icon: Flame },
      { id: 'channel-radar', label: 'Channel Radar', icon: Radar },
      { id: 'channel-spy', label: 'Channel Spy', icon: Eye },
      { id: 'niche-finder', label: 'Niche Finder', icon: Compass },
    ],
  },
  {
    label: 'Criação com IA',
    items: [
      { id: 'idea-generator', label: 'Idea Generator', icon: Lightbulb },
      { id: 'script-studio', label: 'Script Studio', icon: FileText },
      { id: 'thumbnail-lab', label: 'Thumbnail Lab', icon: ImageIcon },
      { id: 'seo-lab', label: 'YouTube SEO Lab', icon: Search },
    ],
  },
  {
    label: 'Produção & Estratégia',
    items: [
      { id: 'content-factory', label: 'Content Factory', icon: Kanban },
      { id: 'video-studio', label: 'AI Video Studio', icon: Clapperboard },
      { id: 'strategist', label: 'Content Strategist', icon: CalendarRange },
    ],
  },
  {
    label: 'Crescimento & SaaS',
    items: [
      { id: 'analytics', label: 'Analytics & Learning', icon: BarChart3 },
      { id: 'monetization', label: 'Monetization Center', icon: DollarSign },
      { id: 'channels', label: 'Multi-Channel', icon: Tv },
      { id: 'alerts', label: 'Alertas & Automação', icon: Bell },
      { id: 'admin', label: 'Planos & Admin', icon: Shield },
    ],
  },
];

const MODULE_TITLES: Record<ModuleId, string> = {
  dashboard: 'Visão Geral',
  opportunities: 'Dark Intelligence & Opportunity Engine',
  'viral-radar': 'Viral Radar & Outlier Detection',
  'channel-radar': 'Channel Radar',
  'channel-spy': 'Channel Spy & Demand Mining',
  'niche-finder': 'Niche Finder',
  'idea-generator': 'AI Idea Generator',
  'script-studio': 'AI Script Studio',
  'thumbnail-lab': 'Click Intelligence & Thumbnail Lab',
  'seo-lab': 'YouTube SEO Lab',
  'content-factory': 'Content Factory (Kanban)',
  'video-studio': 'AI Video Studio',
  strategist: 'AI Content Strategist',
  analytics: 'YouTube Analytics & Learning Engine',
  monetization: 'Monetization Center',
  channels: 'Multi-Channel Manager',
  alerts: 'Competitor Alerts & Automação',
  admin: 'Administração SaaS & Planos',
};

export function Layout({ children }: { children: React.ReactNode }) {
  const {
    user,
    profile,
    isLocalMode,
    activeModule,
    setActiveModule,
    globalSearch,
    setGlobalSearch,
    channels,
    activeChannelId,
    setActiveChannelId,
    alerts,
    logout,
    exitLocalMode,
    toast,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const unreadAlerts = alerts.filter((a) => !a.read).length;

  const sidebarContent = (
    <div className="flex flex-col h-full bg-[#0D0F16] border-r border-[#1E2130]">
      {/* Brand */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#1E2130] shrink-0">
        <button
          onClick={() => {
            setActiveModule('dashboard');
            setMobileMenuOpen(false);
          }}
          className="flex items-center gap-2.5 text-left cursor-pointer"
        >
          <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-600 to-orange-500 flex items-center justify-center font-display font-bold text-white text-xs shrink-0">
            DS
          </div>
          <span className="font-display font-bold text-[15px] tracking-tight text-white whitespace-nowrap">
            DARKSTUDIO AI
          </span>
        </button>
        <button
          onClick={() => setMobileMenuOpen(false)}
          className="lg:hidden p-1.5 text-zinc-400 hover:text-white"
          aria-label="Fechar menu"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Multi-Channel switcher */}
      <div className="px-4 py-3 border-b border-[#1E2130]">
        <label htmlFor="workspace-channel-select" className="block text-[11px] text-zinc-500 mb-1.5">
          Canal ativo no workspace
        </label>
        <div className="relative">
          <select
            id="workspace-channel-select"
            value={activeChannelId}
            onChange={(e) => setActiveChannelId(e.target.value)}
            className="w-full appearance-none bg-[#151823] border border-[#25293B] text-zinc-100 text-xs rounded-lg pl-3 pr-8 py-2 focus:outline-none focus:border-violet-500"
          >
            <option value="all">Todos os canais ({channels.length})</option>
            {channels.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} · {c.niche}
              </option>
            ))}
          </select>
          <ChevronDown className="w-3.5 h-3.5 text-zinc-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {NAV_GROUPS.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 mb-1.5 text-[11px] font-medium text-zinc-500">{group.label}</div>
            <div className="space-y-0.5">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeModule === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      setActiveModule(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                      active
                        ? 'bg-violet-600/15 text-violet-200'
                        : 'text-zinc-400 hover:text-zinc-100 hover:bg-[#151823]'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 truncate">
                      <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-violet-400' : 'text-zinc-500'}`} />
                      <span className="truncate">{item.label}</span>
                    </span>
                    {item.id === 'alerts' && unreadAlerts > 0 && (
                      <span className="font-mono text-[11px] text-orange-400">{unreadAlerts}</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </nav>

      {/* Account footer */}
      <div className="p-3 border-t border-[#1E2130] flex items-center justify-between gap-2">
        <div className="min-w-0 flex items-center gap-2.5">
          {user?.photoURL ? (
            <img
              src={user.photoURL}
              alt={user.displayName || 'Avatar'}
              referrerPolicy="no-referrer"
              className="w-8 h-8 rounded-full object-cover border border-[#2A2E42] shrink-0"
            />
          ) : (
            <div className="w-8 h-8 rounded-full bg-violet-600/20 text-violet-300 flex items-center justify-center text-xs font-semibold shrink-0">
              {isLocalMode && !user ? 'WL' : (user?.displayName || 'U').slice(0, 1).toUpperCase()}
            </div>
          )}
          <div className="min-w-0">
            <div className="text-xs font-medium text-zinc-100 truncate">
              {isLocalMode && !user ? 'Workspace Local' : profile?.displayName || user?.displayName}
            </div>
            <div className="text-[11px] text-zinc-500 truncate">
              {isLocalMode && !user
                ? 'Salvo no navegador'
                : `Plano ${profile?.plan || 'free'} · ${profile?.aiCreditsUsed || 0} req IA`}
            </div>
          </div>
        </div>
        <button
          onClick={isLocalMode && !user ? exitLocalMode : logout}
          title={isLocalMode && !user ? 'Voltar ao login / Conectar Google' : 'Sair'}
          className="p-2 text-zinc-400 hover:text-white hover:bg-[#171A26] rounded-lg transition-colors shrink-0 cursor-pointer"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#090A0F] text-zinc-100 flex">
      {/* Desktop fixed sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 fixed inset-y-0 left-0 z-30">{sidebarContent}</aside>

      {/* Mobile drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-72 max-w-[85vw] h-full">{sidebarContent}</div>
          <div className="flex-1 bg-black/70" onClick={() => setMobileMenuOpen(false)} />
        </div>
      )}

      {/* Main viewport */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Top bar — clean 3-zone SaaS header */}
        <header className="h-16 sticky top-0 z-20 bg-[#090A0F]/90 backdrop-blur-md border-b border-[#1E2130] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-zinc-400 hover:text-white rounded-lg hover:bg-[#151823]"
              aria-label="Abrir menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="text-zinc-500 hidden sm:inline whitespace-nowrap">DarkStudio</span>
              <span className="text-zinc-600 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-zinc-100 truncate">{MODULE_TITLES[activeModule]}</h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <div className="relative hidden md:block w-64 lg:w-80">
              <Search className="w-4 h-4 text-zinc-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={globalSearch}
                onChange={(e) => setGlobalSearch(e.target.value)}
                placeholder="Filtrar vídeos, nichos, roteiros..."
                className="w-full bg-[#11131B] border border-[#232635] rounded-lg pl-9 pr-3 py-1.5 text-xs text-zinc-100 placeholder:text-zinc-500 focus:outline-none focus:border-violet-500"
              />
            </div>

            <button
              onClick={() => setActiveModule('idea-generator')}
              className="px-3.5 py-2 rounded-lg bg-violet-600 hover:bg-violet-500 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              Nova Ideia IA
            </button>
          </div>
        </header>

        {/* Main workspace canvas */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-6 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>

      {/* Non-intrusive toast */}
      {toast && (
        <div
          role="status"
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-lg border text-xs font-medium shadow-xl max-w-sm ${
            toast.type === 'error'
              ? 'bg-[#1D1215] border-red-800/60 text-red-200'
              : toast.type === 'info'
              ? 'bg-[#131622] border-violet-700/60 text-violet-200'
              : 'bg-[#111A16] border-emerald-800/60 text-emerald-200'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}
