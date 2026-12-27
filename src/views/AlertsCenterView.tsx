import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import { AlertItem, AlertThresholds } from '../types/health';
import { useLanguage } from '../i18n/LanguageContext';

interface AlertsCenterViewProps {
  alerts: AlertItem[];
  thresholds: AlertThresholds;
  onAcknowledge: (id: string) => void;
  onAcknowledgeAll: () => void;
  onClearResolved: () => void;
  onUpdateThresholds: (next: AlertThresholds) => void;
  onSimulateAlert: () => void;
}

export const AlertsCenterView: React.FC<AlertsCenterViewProps> = ({
  alerts,
  thresholds,
  onAcknowledge,
  onAcknowledgeAll,
  onClearResolved,
  onUpdateThresholds,
  onSimulateAlert,
}) => {
  const { t, translateSeverity } = useLanguage();
  const [filter, setFilter] = useState<'all' | 'active' | 'critical' | 'warning' | 'resolved'>('all');

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (filter === 'active') return !a.acknowledged;
      if (filter === 'resolved') return a.acknowledged;
      if (filter === 'critical') return a.severity === 'critical';
      if (filter === 'warning') return a.severity === 'warning';
      return true;
    });
  }, [alerts, filter]);

  const unackCount = alerts.filter((a) => !a.acknowledged).length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="rounded-xl bg-white border border-[#dbe6f1] px-4 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono font-semibold text-cyan-700">{t('alertsKicker')}</p>
          <h2 className="text-base font-bold text-[#0b1b2e] mt-0.5">
            {t('alertsTitle')} ({unackCount} {t('activeSuffix')})
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSimulateAlert}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700 whitespace-nowrap"
          >
            <Bell className="w-3.5 h-3.5" />
            {t('triggerTestAlert')}
          </button>
          <button
            type="button"
            onClick={onAcknowledgeAll}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#071426] text-white text-xs font-semibold hover:bg-[#0e2442] whitespace-nowrap"
          >
            <CheckCheck className="w-3.5 h-3.5 text-cyan-300" />
            {t('acknowledgeAll')}
          </button>
          <button
            type="button"
            onClick={onClearResolved}
            className="px-3 py-2 rounded-lg border border-[#dbe6f1] bg-[#f8fbfe] text-xs font-semibold text-slate-700 hover:bg-white whitespace-nowrap"
          >
            {t('clearResolved')}
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start">
        {/* Alert Feed */}
        <div className="xl:col-span-8 space-y-3">
          <div className="flex flex-wrap items-center gap-1 p-1 rounded-lg bg-white border border-[#dbe6f1] w-fit">
            {(
              [
                ['all', t('all')],
                ['active', t('active')],
                ['critical', t('critical')],
                ['warning', t('warning')],
                ['resolved', t('resolved')],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setFilter(id)}
                className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                  filter === id ? 'bg-[#071426] text-white' : 'text-slate-600 hover:text-[#0b1b2e]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="space-y-2.5">
            {filtered.length === 0 ? (
              <div className="rounded-xl bg-white border border-[#dbe6f1] p-10 text-center text-xs text-slate-500">
                {t('noAlertsEmpty')}
              </div>
            ) : (
              filtered.map((a) => (
                <article
                  key={a.id}
                  className={`rounded-xl bg-white border p-4 flex flex-wrap items-start justify-between gap-3 transition-opacity ${
                    a.acknowledged ? 'border-[#e2edf5] opacity-75' : 'border-[#dbe6f1]'
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        a.severity === 'critical'
                          ? 'bg-rose-50 text-rose-600'
                          : a.severity === 'warning'
                            ? 'bg-amber-50 text-amber-600'
                            : 'bg-cyan-50 text-cyan-700'
                      }`}
                    >
                      {a.severity === 'critical' ? (
                        <ShieldAlert className="w-4 h-4" />
                      ) : (
                        <AlertTriangle className="w-4 h-4" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="font-bold text-[#0b1b2e]">{a.title}</span>
                        <span aria-hidden="true" className="text-slate-300">·</span>
                        <span className="font-mono tabular-nums text-slate-500 ltr-nums">{a.timeLabel}</span>
                      </div>
                      <p className="text-xs text-slate-600 mt-1">{a.message}</p>
                      <div className="mt-1.5 text-[11px] font-mono tabular-nums text-slate-500">
                        {a.metric}: <strong className="text-[#0b1b2e] ltr-nums">{a.value}</strong>
                        <span aria-hidden="true" className="mx-2 text-slate-300">·</span>
                        <span className={a.acknowledged ? 'text-teal-700' : a.severity === 'critical' ? 'text-rose-600' : 'text-amber-600'}>
                          {a.acknowledged ? t('resolved') : translateSeverity(a.severity)}
                        </span>
                      </div>
                    </div>
                  </div>

                  {!a.acknowledged && (
                    <button
                      type="button"
                      onClick={() => onAcknowledge(a.id)}
                      className="px-3 py-1.5 rounded-lg border border-[#dbe6f1] bg-[#f8fbfe] text-xs font-semibold text-[#0b1b2e] hover:bg-teal-50 hover:border-teal-300 hover:text-teal-800 whitespace-nowrap"
                    >
                      {t('acknowledge')}
                    </button>
                  )}
                </article>
              ))
            )}
          </div>
        </div>

        {/* Custom Thresholds */}
        <aside className="xl:col-span-4 rounded-xl bg-white border border-[#dbe6f1] p-4 space-y-4">
          <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
            <Sliders className="w-4 h-4 text-teal-600" />
            <h3 className="text-sm font-bold text-[#0b1b2e]">{t('thresholdRulesTitle')}</h3>
          </div>

          <div className="space-y-3 text-xs">
            {[
              { key: 'hrHigh' as const, label: t('ruleHrHigh'), min: 95, max: 150, step: 1, unit: 'BPM' },
              { key: 'hrLow' as const, label: t('ruleHrLow'), min: 40, max: 62, step: 1, unit: 'BPM' },
              { key: 'tempHigh' as const, label: t('ruleTempHigh'), min: 37.5, max: 40, step: 0.1, unit: '°C' },
              { key: 'sysBpHigh' as const, label: t('ruleSysHigh'), min: 130, max: 180, step: 1, unit: 'mmHg' },
              { key: 'aiProbHigh' as const, label: t('ruleAiProb'), min: 0.45, max: 0.9, step: 0.05, unit: 'prob' },
            ].map((rule) => (
              <div key={rule.key}>
                <div className="flex justify-between mb-1">
                  <span className="font-medium text-slate-700">{rule.label}</span>
                  <span className="font-mono tabular-nums font-bold text-cyan-800 ltr-nums">
                    {rule.key === 'aiProbHigh'
                      ? `${Math.round(thresholds[rule.key] * 100)}%`
                      : `${thresholds[rule.key]} ${rule.unit}`}
                  </span>
                </div>
                <input
                  type="range"
                  min={rule.min}
                  max={rule.max}
                  step={rule.step}
                  value={thresholds[rule.key]}
                  onChange={(e) =>
                    onUpdateThresholds({ ...thresholds, [rule.key]: Number(e.target.value) })
                  }
                  className="w-full accent-[#0891b2]"
                />
              </div>
            ))}
          </div>
          <p className="pt-3 border-t border-slate-100 text-[11px] text-slate-500 leading-relaxed">
            {t('rulesFootnote')}
          </p>
        </aside>
      </div>
    </div>
  );
};
