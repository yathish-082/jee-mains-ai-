import React, { useState } from 'react';
import {
  Atom,
  BookOpen,
  Calendar,
  FileText,
  FlaskConical,
  FolderOpen,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Moon,
  PlayCircle,
  Repeat,
  Settings,
  Share2,
  Sigma,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { AppProvider, useApp } from './context/AppContext';
import { NavRoute } from './types/jee';
import { AiGeneratorView } from './views/AiGeneratorView';
import { AppleNotesExportView } from './views/AppleNotesExportView';
import { AutomationSettingsView } from './views/AutomationSettingsView';
import { DailyPlannerView } from './views/DailyPlannerView';
import { DashboardView } from './views/DashboardView';
import { PdfLibraryView } from './views/PdfLibraryView';
import { PracticeQuestionsView } from './views/PracticeQuestionsView';
import { RevisionPlannerView } from './views/RevisionPlannerView';
import { SubjectNotesView } from './views/SubjectNotesView';
import { SyllabusView } from './views/SyllabusView';
import { YouTubeSourcesView } from './views/YouTubeSourcesView';

interface NavItem {
  id: NavRoute;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'syllabus', label: 'My Syllabus', icon: BookOpen },
  { id: 'pdf-library', label: 'PDF Library', icon: FolderOpen },
  { id: 'youtube-sources', label: 'YouTube Sources', icon: PlayCircle },
  { id: 'daily-planner', label: 'Daily Study Planner', icon: Calendar },
  { id: 'ai-generator', label: 'AI Notes Generator', icon: Sparkles },
  { id: 'physics-notes', label: 'Physics Notes', icon: Atom },
  { id: 'chemistry-notes', label: 'Chemistry Notes', icon: FlaskConical },
  { id: 'mathematics-notes', label: 'Mathematics Notes', icon: Sigma },
  { id: 'practice-questions', label: 'Practice Questions', icon: HelpCircle },
  { id: 'revision-planner', label: 'Revision Planner', icon: Repeat },
  { id: 'apple-notes', label: 'Apple Notes Export', icon: Share2 },
  { id: 'automation-settings', label: 'Automation Settings', icon: Settings },
];

const WorkspaceShell: React.FC = () => {
  const {
    theme,
    toggleTheme,
    activeRoute,
    setActiveRoute,
    hasUnsavedInMemoryData,
    generatedNotes,
    pdfs,
  } = useApp();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const activeNav = NAV_ITEMS.find((n) => n.id === activeRoute) ?? NAV_ITEMS[0];

  const renderRoute = () => {
    switch (activeRoute) {
      case 'dashboard':
        return <DashboardView />;
      case 'syllabus':
        return <SyllabusView />;
      case 'pdf-library':
        return <PdfLibraryView />;
      case 'youtube-sources':
        return <YouTubeSourcesView />;
      case 'daily-planner':
        return <DailyPlannerView />;
      case 'ai-generator':
        return <AiGeneratorView />;
      case 'physics-notes':
        return <SubjectNotesView subject="Physics" />;
      case 'chemistry-notes':
        return <SubjectNotesView subject="Chemistry" />;
      case 'mathematics-notes':
        return <SubjectNotesView subject="Mathematics" />;
      case 'practice-questions':
        return <PracticeQuestionsView />;
      case 'revision-planner':
        return <RevisionPlannerView />;
      case 'apple-notes':
        return <AppleNotesExportView />;
      case 'automation-settings':
        return <AutomationSettingsView />;
      default:
        return <DashboardView />;
    }
  };

  const getCountHint = (id: NavRoute): string | null => {
    if (id === 'pdf-library' && pdfs.length > 0) return String(pdfs.length);
    if (id === 'physics-notes') {
      const n = generatedNotes.filter((x) => x.subject === 'Physics').length;
      return n > 0 ? String(n) : null;
    }
    if (id === 'chemistry-notes') {
      const n = generatedNotes.filter((x) => x.subject === 'Chemistry').length;
      return n > 0 ? String(n) : null;
    }
    if (id === 'mathematics-notes') {
      const n = generatedNotes.filter(
        (x) => x.subject === 'Mathematics'
      ).length;
      return n > 0 ? String(n) : null;
    }
    return null;
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 sticky top-0 h-screen">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <button
            type="button"
            onClick={() => setActiveRoute('dashboard')}
            className="text-left"
          >
            <div className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 font-display whitespace-nowrap">
              JEE DAILY AI
            </div>
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Personal JEE Main Assistant
            </div>
          </button>
        </div>

        <nav
          aria-label="Primary Workspace Navigation"
          className="flex-1 overflow-y-auto px-3 py-3 space-y-0.5"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeRoute === item.id;
            const count = getCountHint(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveRoute(item.id)}
                className={`w-full flex items-center justify-between gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800/70'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {count && (
                  <span className="text-[11px] tabular-nums opacity-75">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 space-y-1">
          <div className="font-medium text-slate-700 dark:text-slate-300">
            Frontend-Only Privacy
          </div>
          <p className="leading-snug">
            All PDFs, API keys, and notes live in browser memory only. Refreshing
            clears unsaved state.
          </p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-white dark:bg-slate-900 h-full border-r border-slate-200 dark:border-slate-800 flex flex-col z-10">
            <div className="px-4 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <span className="text-base font-bold font-display">
                JEE DAILY AI
              </span>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close navigation"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-0.5">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isActive = activeRoute === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveRoute(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-medium ${
                      isActive
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Viewport */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-3 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
              aria-label="Open navigation"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 truncate">
              JEE DAILY AI <span aria-hidden="true">/</span>{' '}
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {activeNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
              title="Toggle light/dark theme"
            >
              {theme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Dark</span>
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Light</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveRoute('ai-generator')}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium rounded-lg bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 hover:opacity-90 whitespace-nowrap"
            >
              <FileText className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Daily AI Notes</span>
              <span className="sm:hidden">Generate</span>
            </button>
          </div>
        </header>

        {hasUnsavedInMemoryData && (
          <div className="no-print bg-slate-100 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-2 text-xs text-slate-600 dark:text-slate-400 flex flex-wrap items-center justify-between gap-2">
            <span>
              In-memory session active — refreshing or closing this browser tab
              clears unsaved PDFs, syllabus edits, and notes.
            </span>
            <button
              type="button"
              onClick={() => setActiveRoute('automation-settings')}
              className="font-medium text-sky-700 dark:text-sky-400 hover:underline whitespace-nowrap"
            >
              Export Session Backup
            </button>
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1280px] w-full mx-auto">
          {renderRoute()}
        </main>
      </div>
    </div>
  );
};

export default function App() {
  return (
    <AppProvider>
      <WorkspaceShell />
    </AppProvider>
  );
}
