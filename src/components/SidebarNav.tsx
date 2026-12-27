import React from 'react';
import {
  Activity,
  Bell,
  BrainCircuit,
  Cpu,
  Database,
  Gauge,
  History,
  LayoutDashboard,
  Radio,
  X,
  Check,
} from 'lucide-react';
import { ViewId, WorkflowStatus } from '../types/health';
import { useLanguage } from '../i18n/LanguageContext';
import { TranslationKey } from '../i18n/translations';

interface SidebarNavProps {
  activeView: ViewId;
  onSelectView: (view: ViewId) => void;
  unacknowledgedAlerts: number;
  workflow: WorkflowStatus;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: ViewId;
  labelKey: TranslationKey;
  icon: React.ReactNode;
  stepKey?: keyof WorkflowStatus;
  stepNumber?: string;
}> = [
  { id: 'dashboard', labelKey: 'nav_dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
  { id: 'device', labelKey: 'nav_device', icon: <Cpu className="w-4 h-4" /> },
  {
    id: 'monitoring',
    labelKey: 'nav_monitoring',
    icon: <Activity className="w-4 h-4" />,
    stepKey: 'collectData',
    stepNumber: '1',
  },
  {
    id: 'preprocessing',
    labelKey: 'nav_preprocessing',
    icon: <Database className="w-4 h-4" />,
    stepKey: 'preprocessData',
    stepNumber: '2',
  },
  {
    id: 'ai',
    labelKey: 'nav_ai',
    icon: <BrainCircuit className="w-4 h-4" />,
    stepKey: 'buildModel',
    stepNumber: '3',
  },
  {
    id: 'evaluation',
    labelKey: 'nav_evaluation',
    icon: <Gauge className="w-4 h-4" />,
    stepKey: 'evaluateModel',
    stepNumber: '4',
  },
  {
    id: 'deployment',
    labelKey: 'nav_deployment',
    icon: <Radio className="w-4 h-4" />,
    stepKey: 'deployModel',
    stepNumber: '5',
  },
  { id: 'history', labelKey: 'nav_history', icon: <History className="w-4 h-4" /> },
  { id: 'alerts', labelKey: 'nav_alerts', icon: <Bell className="w-4 h-4" /> },
];

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeView,
  onSelectView,
  unacknowledgedAlerts,
  workflow,
  mobileOpen,
  onCloseMobile,
}) => {
  const { t, lang, setLang } = useLanguage();

  const navContent = (
    <div className="flex h-full flex-col bg-[#071426] text-slate-200 border-e border-cyan-500/15">
      {/* Brand mark */}
      <div className="flex items-center justify-between px-5 h-16 border-b border-cyan-500/15 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-[#06b6d4] to-[#0d9488] text-white font-bold">
            <Activity className="w-4 h-4" />
          </div>
          <span className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap truncate">
            {t('brandName')}
          </span>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label={t('closeMenu')}
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-white/10"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Navigation list */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label={t('brandName')}>
        {NAV_ITEMS.map((item) => {
          const isActive = activeView === item.id;
          const isDone = item.stepKey ? workflow[item.stepKey] : false;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onSelectView(item.id);
                onCloseMobile();
              }}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-[13px] font-medium transition-colors duration-150 whitespace-nowrap ${
                isActive
                  ? 'bg-[#0f2b4d] text-cyan-300 border border-cyan-400/35'
                  : 'text-slate-300 border border-transparent hover:bg-white/5 hover:text-white'
              }`}
            >
              <span className={isActive ? 'text-cyan-300 shrink-0' : 'text-slate-400 shrink-0'}>
                {item.icon}
              </span>
              <span className="flex-1 text-start truncate">{t(item.labelKey)}</span>
              {item.id === 'alerts' && unacknowledgedAlerts > 0 && (
                <span className="font-mono tabular-nums text-[11px] font-semibold text-rose-300 shrink-0">
                  {unacknowledgedAlerts}
                </span>
              )}
              {item.stepNumber && (
                <span
                  className={`font-mono text-[10px] w-4 h-4 flex items-center justify-center rounded shrink-0 ${
                    isDone ? 'text-teal-300' : 'text-slate-500'
                  }`}
                  title={
                    isDone
                      ? `${t('stepLabel')} ${item.stepNumber} - ${t('complete')}`
                      : `${t('stepLabel')} ${item.stepNumber}`
                  }
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : item.stepNumber}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Mobile language switcher inside drawer */}
      <div className="px-4 py-3 border-t border-cyan-500/15 sm:hidden shrink-0">
        <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#0d223d] border border-cyan-500/20">
          <button
            type="button"
            onClick={() => setLang('en')}
            className={`px-2 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              lang === 'en' ? 'bg-cyan-500/25 text-cyan-200' : 'text-slate-400 hover:text-white'
            }`}
          >
            English 🇬🇧
          </button>
          <button
            type="button"
            onClick={() => setLang('ar')}
            className={`px-2 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
              lang === 'ar' ? 'bg-cyan-500/25 text-cyan-200' : 'text-slate-400 hover:text-white'
            }`}
          >
            العربية 🇪🇬
          </button>
        </div>
      </div>

      {/* Honest simulation disclosure footer */}
      <div className="px-4 py-4 border-t border-cyan-500/15 text-[11px] leading-relaxed text-slate-400 shrink-0">
        <p className="font-semibold text-slate-200">{t('simNoticeTitle')}</p>
        <p className="mt-1">{t('simNoticeBody')}</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop rail */}
      <aside className="hidden lg:block w-64 shrink-0 h-screen sticky top-0">
        {navContent}
      </aside>

      {/* Mobile overlay drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#040d19]/75"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-64 max-w-[82vw] h-full">{navContent}</aside>
        </div>
      )}
    </>
  );
};
