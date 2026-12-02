/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React from 'react';
import { Loader2 } from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AppProvider, useApp } from './context/AppContext';
import { AuthGate } from './components/AuthGate';
import { Layout } from './components/Layout';
import { DashboardView } from './modules/DashboardView';
import { OpportunityEngineView } from './modules/OpportunityEngineView';
import { ViralRadarView } from './modules/ViralRadarView';
import { ChannelRadarView } from './modules/ChannelRadarView';
import { ChannelSpyView } from './modules/ChannelSpyView';
import { NicheFinderView } from './modules/NicheFinderView';
import { IdeaGeneratorView } from './modules/IdeaGeneratorView';
import { ScriptStudioView } from './modules/ScriptStudioView';
import { ThumbnailLabView } from './modules/ThumbnailLabView';
import { SeoLabView } from './modules/SeoLabView';
import { ContentFactoryView } from './modules/ContentFactoryView';
import { VideoStudioView } from './modules/VideoStudioView';
import { StrategistView } from './modules/StrategistView';
import { AnalyticsLearningView } from './modules/AnalyticsLearningView';
import { MonetizationView } from './modules/MonetizationView';
import { MultiChannelView } from './modules/MultiChannelView';
import { AlertsAutomationView } from './modules/AlertsAutomationView';
import { AdminSaasView } from './modules/AdminSaasView';

function WorkspaceRouter() {
  const { user, authReady, isLocalMode, activeModule } = useApp();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#090A0F] text-zinc-300 flex items-center justify-center gap-2.5 text-sm">
        <Loader2 className="w-4 h-4 animate-spin text-violet-400" />
        Carregando DARKSTUDIO AI...
      </div>
    );
  }

  if (!user && !isLocalMode) {
    return <AuthGate />;
  }

  const renderModule = () => {
    switch (activeModule) {
      case 'dashboard':
        return <DashboardView />;
      case 'opportunities':
        return <OpportunityEngineView />;
      case 'viral-radar':
        return <ViralRadarView />;
      case 'channel-radar':
        return <ChannelRadarView />;
      case 'channel-spy':
        return <ChannelSpyView />;
      case 'niche-finder':
        return <NicheFinderView />;
      case 'idea-generator':
        return <IdeaGeneratorView />;
      case 'script-studio':
        return <ScriptStudioView />;
      case 'thumbnail-lab':
        return <ThumbnailLabView />;
      case 'seo-lab':
        return <SeoLabView />;
      case 'content-factory':
        return <ContentFactoryView />;
      case 'video-studio':
        return <VideoStudioView />;
      case 'strategist':
        return <StrategistView />;
      case 'analytics':
        return <AnalyticsLearningView />;
      case 'monetization':
        return <MonetizationView />;
      case 'channels':
        return <MultiChannelView />;
      case 'alerts':
        return <AlertsAutomationView />;
      case 'admin':
        return <AdminSaasView />;
      default:
        return <DashboardView />;
    }
  };

  return <Layout>{renderModule()}</Layout>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppProvider>
        <WorkspaceRouter />
      </AppProvider>
    </ErrorBoundary>
  );
}
