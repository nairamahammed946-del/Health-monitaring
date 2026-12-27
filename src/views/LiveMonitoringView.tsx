import React from 'react';
import {
  Activity,
  BookmarkPlus,
  Database,
  Play,
  Square,
  Sliders,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart,
} from 'recharts';
import { ScenarioMode, VitalReading } from '../types/health';
import { LiveEcgCanvas } from '../components/LiveEcgCanvas';
import { useLanguage } from '../i18n/LanguageContext';

interface LiveMonitoringViewProps {
  isPowered: boolean;
  scenario: ScenarioMode;
  readings: VitalReading[];
  latestReading: VitalReading;
  customVitals: {
    heartRate: number;
    temperature: number;
    systolicBp: number;
    diastolicBp: number;
    activity: number;
  };
  isCollectingDataset: boolean;
  collectedSamplesCount: number;
  onStartDevice: () => void;
  onStopDevice: () => void;
  onSetScenario: (s: ScenarioMode) => void;
  onUpdateCustomVitals: (next: LiveMonitoringViewProps['customVitals']) => void;
  onStartCollection: () => void;
  onSaveSnapshot: () => void;
}

export const LiveMonitoringView: React.FC<LiveMonitoringViewProps> = ({
  isPowered,
  scenario,
  readings,
  latestReading,
  customVitals,
  isCollectingDataset,
  collectedSamplesCount,
  onStartDevice,
  onStopDevice,
  onSetScenario,
  onUpdateCustomVitals,
  onStartCollection,
  onSaveSnapshot,
}) => {
  const { t } = useLanguage();

  const scenarioButtons: Array<{ id: ScenarioMode; label: string; summary: string }> = [
    { id: 'normal', label: t('scenario_normal'), summary: t('scenario_normal_sub') },
    { id: 'abnormal', label: t('scenario_abnormal'), summary: t('scenario_abnormal_sub') },
    { id: 'fever', label: t('scenario_fever'), summary: t('scenario_fever_sub') },
    { id: 'tachycardia', label: t('scenario_tachycardia'), summary: t('scenario_tachycardia_sub') },
    { id: 'hypothermia', label: t('scenario_hypothermia'), summary: t('scenario_hypothermia_sub') },
    { id: 'custom', label: t('scenario_custom'), summary: t('scenario_custom_sub') },
  ];

  return (
    <div className="space-y-5">
      {/* Header & Step 1 Data Collection Controls */}
      <section className="rounded-xl bg-white border border-[#dbe6f1] px-4 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono font-semibold text-cyan-700">
            {t('monitoringKicker')}
          </p>
          <h2 className="text-base font-bold text-[#0b1b2e] mt-0.5">{t('monitoringTitle')}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={isPowered ? onStopDevice : onStartDevice}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
              isPowered
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-[#071426] text-white hover:bg-[#0d2444]'
            }`}
          >
            {isPowered ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPowered ? t('stopDevice') : t('startDevice')}
          </button>

          <button
            type="button"
            onClick={onStartCollection}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0d9488] text-white text-xs font-semibold hover:bg-[#0f766e] whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5" />
            {isCollectingDataset ? t('collectingBatch') : t('startDataCollection')}
          </button>

          <button
            type="button"
            onClick={onSaveSnapshot}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#dbe6f1] bg-[#f8fbfe] text-xs font-semibold text-[#0b1b2e] hover:bg-white whitespace-nowrap"
          >
            <BookmarkPlus className="w-3.5 h-3.5 text-cyan-700" />
            {t('saveSession')}
          </button>
        </div>
      </section>

      {/* Scenario Selector */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
        {scenarioButtons.map((btn) => {
          const active = scenario === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => onSetScenario(btn.id)}
              className={`rounded-xl border px-3 py-2.5 text-start transition-colors ${
                active
                  ? btn.id === 'abnormal' || btn.id === 'fever' || btn.id === 'tachycardia'
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-[#071426] text-white border-[#071426]'
                  : 'bg-white text-[#0b1b2e] border-[#dbe6f1] hover:border-cyan-400'
              }`}
            >
              <div className="text-xs font-bold truncate">{btn.label}</div>
              <div className={`text-[10px] mt-0.5 truncate ${active ? 'text-white/80' : 'text-slate-500'}`}>
                {btn.summary}
              </div>
            </button>
          );
        })}
      </section>

      {/* Live ECG + Current Readouts */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-8 rounded-xl bg-white border border-[#dbe6f1] p-4 flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-cyan-700" />
              <h3 className="text-sm font-bold text-[#0b1b2e]">{t('ecgWaveTitle')}</h3>
            </div>
            <span className="font-mono tabular-nums text-xs text-slate-500">
              {t('datasetBuffer')}: {collectedSamplesCount} {t('samples')}
            </span>
          </div>
          <LiveEcgCanvas
            heartRate={latestReading.heartRate}
            isPowered={isPowered}
            scenario={scenario}
            height={176}
          />
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4">
            {[
              { label: t('heartRate'), value: isPowered ? latestReading.heartRate : '--', unit: 'BPM', tone: 'text-rose-600' },
              { label: t('bodyTemp'), value: isPowered ? latestReading.temperature.toFixed(1) : '--', unit: '°C', tone: 'text-teal-700' },
              { label: t('bloodPressure'), value: isPowered ? `${latestReading.systolicBp}/${latestReading.diastolicBp}` : '--/--', unit: 'mmHg', tone: 'text-cyan-700' },
              { label: t('spo2Estimate'), value: isPowered ? latestReading.spo2.toFixed(1) : '--', unit: '%', tone: 'text-sky-700' },
            ].map((m) => (
              <div key={m.label} className="rounded-lg bg-[#f6fafe] border border-[#e3edf6] p-3">
                <div className="text-[11px] text-slate-500">{m.label}</div>
                <div className={`text-xl font-bold font-mono tabular-nums mt-1 ${m.tone}`}>
                  <span className="ltr-nums">{m.value}</span>{' '}
                  <span className="text-[11px] font-normal text-slate-400">{m.unit}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Manual Sensor Injection Sliders */}
        <div className="xl:col-span-4 rounded-xl bg-white border border-[#dbe6f1] p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <Sliders className="w-4 h-4 text-teal-600" />
              <h3 className="text-sm font-bold text-[#0b1b2e]">{t('manualInjection')}</h3>
            </div>
            <p className="text-[11px] text-slate-500 mt-2">{t('manualInjectionDesc')}</p>
            <div className="space-y-3 mt-4">
              {[
                { key: 'heartRate' as const, label: t('heartRate'), min: 40, max: 175, step: 1, unit: 'BPM' },
                { key: 'temperature' as const, label: t('temperature'), min: 34, max: 41, step: 0.1, unit: '°C' },
                { key: 'systolicBp' as const, label: t('systolicBp'), min: 80, max: 200, step: 1, unit: 'mmHg' },
                { key: 'diastolicBp' as const, label: t('diastolicBp'), min: 50, max: 120, step: 1, unit: 'mmHg' },
                { key: 'activity' as const, label: t('activityIndex'), min: 0, max: 100, step: 1, unit: '/100' },
              ].map((ctrl) => (
                <div key={ctrl.key}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-slate-700">{ctrl.label}</span>
                    <span className="font-mono tabular-nums font-semibold text-[#0b1b2e] ltr-nums">
                      {customVitals[ctrl.key]} {ctrl.unit}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={ctrl.min}
                    max={ctrl.max}
                    step={ctrl.step}
                    value={customVitals[ctrl.key]}
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      onSetScenario('custom');
                      onUpdateCustomVitals({ ...customVitals, [ctrl.key]: val });
                    }}
                    className="w-full accent-[#0891b2]"
                  />
                </div>
              ))}
            </div>
          </div>
          <p className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-500">
            {t('simulatedValuesDisclaimer')}
          </p>
        </div>
      </div>

      {/* Multi-Channel Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="rounded-xl bg-white border border-[#dbe6f1] p-4">
          <h3 className="text-sm font-bold text-[#0b1b2e] mb-3">{t('hrActivityTrend')}</h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={readings} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2edf5" />
                <XAxis dataKey="timeLabel" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip contentStyle={{ backgroundColor: '#071426', border: 'none', borderRadius: 8, color: '#fff', fontSize: 11 }} />
                <Area type="monotone" dataKey="heartRate" name={`${t('heartRate')} (BPM)`} stroke="#e11d48" fill="#e11d48" fillOpacity={0.14} strokeWidth={2} isAnimationActive={false} />
                <Area type="monotone" dataKey="activity" name={t('activity')} stroke="#0d9488" fill="#0d9488" fillOpacity={0.1} strokeWidth={2} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="rounded-xl bg-white border border-[#dbe6f1] p-4">
          <h3 className="text-sm font-bold text-[#0b1b2e] mb-3">{t('bpTempTrend')}</h3>
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={readings} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2edf5" />
                <XAxis dataKey="timeLabel" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis yAxisId="bp" domain={[45, 205]} tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis yAxisId="temp" orientation="right" domain={[33, 42]} tick={{ fontSize: 10, fill: '#0d9488' }} />
                <Tooltip contentStyle={{ backgroundColor: '#071426', border: 'none', borderRadius: 8, color: '#fff', fontSize: 11 }} />
                <Line yAxisId="bp" type="monotone" dataKey="systolicBp" name={t('systolicBp')} stroke="#0891b2" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line yAxisId="bp" type="monotone" dataKey="diastolicBp" name={t('diastolicBp')} stroke="#6366f1" strokeWidth={2} dot={false} isAnimationActive={false} />
                <Line yAxisId="temp" type="monotone" dataKey="temperature" name={`${t('temperature')} (°C)`} stroke="#0d9488" strokeWidth={2} dot={false} isAnimationActive={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};
