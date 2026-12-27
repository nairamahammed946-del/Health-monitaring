import React from 'react';
import {
  Activity,
  Bluetooth,
  BrainCircuit,
  Cpu,
  LayoutDashboard,
  ChevronDown,
} from 'lucide-react';
import { ViewId, VitalReading } from '../types/health';
import { useLanguage } from '../i18n/LanguageContext';

interface DataFlowDiagramProps {
  isPowered: boolean;
  reading: VitalReading;
  aiStatus: 'Normal' | 'Warning' | 'Critical';
  aiProbability: number;
  isModelDeployed: boolean;
  packetCount: number;
  onNavigate: (view: ViewId) => void;
}

export const DataFlowDiagram: React.FC<DataFlowDiagramProps> = ({
  isPowered,
  reading,
  aiStatus,
  aiProbability,
  isModelDeployed,
  packetCount,
  onNavigate,
}) => {
  const { t, translateStatus } = useLanguage();
  const isCritical = isPowered && aiStatus === 'Critical';
  const isWarning = isPowered && aiStatus === 'Warning';

  const strokeColor = !isPowered
    ? '#2b4363'
    : isCritical
      ? '#fb7185'
      : isWarning
        ? '#f59e0b'
        : '#22d3ee';

  const nodes: Array<{
    id: string;
    title: string;
    subtitle: string;
    metric: string;
    icon: React.ReactNode;
    view: ViewId;
    accentClass: string;
  }> = [
    {
      id: 'sensors',
      title: t('node_sensors'),
      subtitle: t('node_sensors_sub'),
      metric: isPowered
        ? `${reading.heartRate} BPM · ${reading.temperature.toFixed(1)}°C`
        : t('idle'),
      icon: <Activity className="w-4 h-4" />,
      view: 'monitoring',
      accentClass: isPowered
        ? 'border-cyan-400/45 text-cyan-200'
        : 'border-slate-700/70 text-slate-400',
    },
    {
      id: 'bluetooth',
      title: t('node_bluetooth'),
      subtitle: t('node_bluetooth_sub'),
      metric: isPowered ? `UART · ${packetCount} ${t('pkts')}` : t('disconnected'),
      icon: <Bluetooth className="w-4 h-4" />,
      view: 'device',
      accentClass: isPowered
        ? 'border-sky-400/45 text-sky-200'
        : 'border-slate-700/70 text-slate-400',
    },
    {
      id: 'pi',
      title: t('node_pi'),
      subtitle: t('node_pi_sub'),
      metric: isPowered ? t('collectingParsing') : t('poweredOff'),
      icon: <Cpu className="w-4 h-4" />,
      view: 'device',
      accentClass: isPowered
        ? 'border-teal-400/50 text-teal-200'
        : 'border-slate-700/70 text-slate-400',
    },
    {
      id: 'model',
      title: t('node_model'),
      subtitle: isModelDeployed ? t('node_model_sub_deployed') : t('node_model_sub_draft'),
      metric: isPowered
        ? `${translateStatus(aiStatus)} · ${(aiProbability * 100).toFixed(0)}%`
        : t('standby'),
      icon: <BrainCircuit className="w-4 h-4" />,
      view: 'ai',
      accentClass: !isPowered
        ? 'border-slate-700/70 text-slate-400'
        : isCritical
          ? 'border-rose-400/70 text-rose-200'
          : isWarning
            ? 'border-amber-400/65 text-amber-200'
            : 'border-teal-400/60 text-cyan-200',
    },
    {
      id: 'dashboard',
      title: t('node_dashboard'),
      subtitle: t('node_dashboard_sub'),
      metric: isPowered ? t('streamingLive') : t('paused'),
      icon: <LayoutDashboard className="w-4 h-4" />,
      view: 'dashboard',
      accentClass: isPowered
        ? 'border-cyan-400/55 text-cyan-100'
        : 'border-slate-700/70 text-slate-400',
    },
  ];

  return (
    <div className="relative h-full flex flex-col justify-between rounded-xl bg-circuit-grid border border-navy-700/80 p-4 text-white overflow-hidden">
      <div className="flex items-center justify-between gap-2 pb-3 border-b border-cyan-500/15">
        <div>
          <h3 className="text-sm font-semibold tracking-tight text-white">
            {t('liveDataPipeline')}
          </h3>
          <p className="text-[11px] text-cyan-200/70 mt-0.5">
            {t('clickNodeHint')}
          </p>
        </div>
        <span
          className={`text-[11px] font-mono tabular-nums shrink-0 ${
            !isPowered
              ? 'text-slate-400'
              : isCritical
                ? 'text-rose-300'
                : isWarning
                  ? 'text-amber-300'
                  : 'text-cyan-300'
          }`}
        >
          {isPowered ? (isCritical ? t('alertFlow') : t('active')) : t('stopped')}
        </span>
      </div>

      {/* Animated Vertical Data Pipeline */}
      <div className="relative flex-1 flex flex-col justify-between py-3 gap-0">
        {nodes.map((node, index) => (
          <React.Fragment key={node.id}>
            <button
              type="button"
              onClick={() => onNavigate(node.view)}
              className={`group relative z-10 w-full flex items-center gap-3 rounded-lg bg-[#0b1f3a]/90 border px-3 py-2.5 text-start transition-all duration-200 hover:bg-[#102c52] hover:border-cyan-300/70 focus-visible:outline-2 focus-visible:outline-cyan-400 ${node.accentClass}`}
            >
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-md border ${
                  !isPowered
                    ? 'bg-slate-800/70 border-slate-700 text-slate-400'
                    : isCritical && node.id === 'model'
                      ? 'bg-rose-500/20 border-rose-400/50 text-rose-300'
                      : isWarning && node.id === 'model'
                        ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                        : 'bg-cyan-500/15 border-cyan-400/40 text-cyan-300'
                }`}
              >
                {node.icon}
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-white truncate">
                    {node.title}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2 mt-0.5 text-[11px]">
                  <span className="text-slate-300/80 truncate">{node.subtitle}</span>
                  <span className="font-mono tabular-nums text-[10px] text-cyan-300 whitespace-nowrap shrink-0 ltr-nums">
                    {node.metric}
                  </span>
                </div>
              </div>
            </button>

            {index < nodes.length - 1 && (
              <div className="relative h-6 flex items-center justify-center">
                <svg
                  viewBox="0 0 60 28"
                  className="h-7 w-14 overflow-visible"
                  aria-hidden="true"
                >
                  <line
                    x1="30"
                    y1="0"
                    x2="30"
                    y2="28"
                    stroke="rgba(56, 189, 248, 0.2)"
                    strokeWidth="2"
                  />
                  {isPowered && (
                    <>
                      <line
                        x1="30"
                        y1="0"
                        x2="30"
                        y2="28"
                        stroke={strokeColor}
                        strokeWidth="2"
                        strokeDasharray="4 6"
                        className={isCritical ? 'animate-flow-dash-fast' : 'animate-flow-dash'}
                      />
                      <circle r="3" fill={strokeColor}>
                        <animateMotion
                          dur={isCritical ? '0.65s' : '1.15s'}
                          begin={`${index * 0.18}s`}
                          repeatCount="indefinite"
                          path="M 30 0 L 30 28"
                        />
                      </circle>
                    </>
                  )}
                </svg>
                <ChevronDown
                  className={`absolute bottom-0 w-3 h-3 pointer-events-none ${
                    !isPowered
                      ? 'text-slate-600'
                      : isCritical
                        ? 'text-rose-400'
                        : 'text-cyan-400'
                  }`}
                />
              </div>
            )}
          </React.Fragment>
        ))}
      </div>

      <div className="pt-2.5 border-t border-cyan-500/15 flex items-center justify-between text-[11px] font-mono tabular-nums text-cyan-200/75">
        <span>{t('signalPath')}</span>
        <span className="ltr-nums">
          {isPowered ? `2.4 GHz · ${reading.spo2.toFixed(0)}% SpO₂` : t('offlineSim')}
        </span>
      </div>
    </div>
  );
};
