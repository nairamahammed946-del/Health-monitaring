import React from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  HeartPulse,
  Maximize2,
  Play,
  ShieldAlert,
  Square,
  Thermometer,
  Gauge,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertItem,
  HardwareComponentId,
  InferenceResult,
  ScenarioMode,
  ViewId,
  VitalReading,
  WorkflowStatus,
} from '../types/health';
import { IoTDevice3D } from '../components/IoTDevice3D';
import { DataFlowDiagram } from '../components/DataFlowDiagram';
import { LiveEcgCanvas } from '../components/LiveEcgCanvas';
import { useLanguage } from '../i18n/LanguageContext';

interface MainDashboardViewProps {
  isPowered: boolean;
  scenario: ScenarioMode;
  readings: VitalReading[];
  latestReading: VitalReading;
  latestInference: InferenceResult | null;
  alerts: AlertItem[];
  isModelDeployed: boolean;
  packetCount: number;
  workflow: WorkflowStatus;
  onStartDevice: () => void;
  onStopDevice: () => void;
  onSetScenario: (scenario: ScenarioMode) => void;
  onRunAiAnalysis: () => void;
  onNavigate: (view: ViewId) => void;
  onInspectComponent: (id: HardwareComponentId) => void;
}

export const MainDashboardView: React.FC<MainDashboardViewProps> = ({
  isPowered,
  scenario,
  readings,
  latestReading,
  latestInference,
  alerts,
  isModelDeployed,
  packetCount,
  workflow,
  onStartDevice,
  onStopDevice,
  onSetScenario,
  onRunAiAnalysis,
  onNavigate,
  onInspectComponent,
}) => {
  const { t, isRtl, translateStatus } = useLanguage();
  const aiStatus = latestInference?.classification ?? 'Normal';
  const aiProb = latestInference?.probability ?? 0.08;
  const recentAlerts = alerts.slice(0, 3);
  const FlowArrow = isRtl ? ArrowLeft : ArrowRight;

  const workflowSteps: Array<{
    step: number;
    title: string;
    detail: string;
    view: ViewId;
    done: boolean;
  }> = [
    {
      step: 1,
      title: t('step1Title'),
      detail: t('step1Detail'),
      view: 'monitoring',
      done: workflow.collectData,
    },
    {
      step: 2,
      title: t('step2Title'),
      detail: t('step2Detail'),
      view: 'preprocessing',
      done: workflow.preprocessData,
    },
    {
      step: 3,
      title: t('step3Title'),
      detail: t('step3Detail'),
      view: 'ai',
      done: workflow.buildModel,
    },
    {
      step: 4,
      title: t('step4Title'),
      detail: t('step4Detail'),
      view: 'evaluation',
      done: workflow.evaluateModel,
    },
    {
      step: 5,
      title: t('step5Title'),
      detail: t('step5Detail'),
      view: 'deployment',
      done: workflow.deployModel,
    },
  ];

  const scenarioTone =
    !isPowered
      ? 'text-slate-500'
      : aiStatus === 'Critical'
        ? 'text-rose-600'
        : aiStatus === 'Warning'
          ? 'text-amber-600'
          : 'text-teal-700';

  return (
    <div className="space-y-5">
      {/* Live Demo Control Strip */}
      <section className="rounded-xl bg-white border border-[#dbe6f1] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={isPowered ? onStopDevice : onStartDevice}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
              isPowered
                ? 'bg-rose-600 text-white hover:bg-rose-700'
                : 'bg-[#071426] text-white hover:bg-[#0d2444]'
            }`}
          >
            {isPowered ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPowered ? t('stopDevice') : t('startDevice')}
          </button>

          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#eef4f9] border border-[#dbe6f1]">
            <button
              type="button"
              onClick={() => onSetScenario('normal')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                scenario === 'normal'
                  ? 'bg-white text-[#071426] shadow-xs'
                  : 'text-slate-600 hover:text-[#071426]'
              }`}
            >
              {t('normalScenario')}
            </button>
            <button
              type="button"
              onClick={() => onSetScenario('abnormal')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                scenario === 'abnormal'
                  ? 'bg-rose-600 text-white shadow-xs'
                  : 'text-slate-600 hover:text-rose-700'
              }`}
            >
              {t('abnormalScenario')}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="text-xs text-slate-600 flex items-center gap-2">
            <span className="font-medium text-slate-500">{t('virtualDeviceLabel')}</span>
            <span className={`font-mono font-semibold ${isPowered ? 'text-teal-700' : 'text-slate-500'}`}>
              {isPowered ? t('running') : t('standby')}
            </span>
            <span aria-hidden="true" className="text-slate-300">·</span>
            <span className="font-mono text-slate-500">{t('demoData')}</span>
          </div>
          <button
            type="button"
            onClick={onRunAiAnalysis}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0d9488] text-white text-xs font-semibold hover:bg-[#0f766e] transition-colors whitespace-nowrap"
          >
            <BrainCircuit className="w-3.5 h-3.5" />
            {t('runAiAnalysis')}
          </button>
        </div>
      </section>

      {/* Main 3-Column Synchronized Presentation Screen */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        {/* Realistic 3D Virtual IoT Health Monitoring Device */}
        <div className="xl:col-span-5 flex flex-col rounded-xl bg-[#071426] border border-navy-700/80 overflow-hidden min-h-[430px] xl:min-h-[520px]">
          <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-cyan-500/15">
            <div>
              <h2 className="text-sm font-semibold text-white">{t('virtualIotHealthDevice')}</h2>
              <p className="text-[11px] text-cyan-200/70">{t('deviceHint')}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('device')}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md bg-white/5 border border-cyan-400/25 text-[11px] font-medium text-cyan-200 hover:bg-cyan-500/15 whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3 h-3" />
              {t('workbench')}
            </button>
          </div>
          <div className="relative flex-1 min-h-[340px]">
            <IoTDevice3D
              isPowered={isPowered}
              reading={latestReading}
              aiStatus={aiStatus}
              isModelDeployed={isModelDeployed}
              compact
              onSelectComponent={(id) => {
                onInspectComponent(id);
                onNavigate('device');
              }}
            />
          </div>
          <div className="px-4 py-2.5 border-t border-cyan-500/15 flex items-center justify-between text-[11px] font-mono tabular-nums text-cyan-100/80">
            <span className="ltr-nums">
              LCD: {isPowered ? `Heart Beat ${latestReading.heartRate} · ${latestReading.temperature.toFixed(1)}C` : t('poweredOff')}
            </span>
            <span className="text-cyan-300">
              {isPowered ? t('btWifiActive') : t('standby')}
            </span>
          </div>
        </div>

        {/* CENTER: Animated Data Flow Visualization */}
        <div className="xl:col-span-3 min-h-[420px] xl:min-h-[520px]">
          <DataFlowDiagram
            isPowered={isPowered}
            reading={latestReading}
            aiStatus={aiStatus}
            aiProbability={aiProb}
            isModelDeployed={isModelDeployed}
            packetCount={packetCount}
            onNavigate={onNavigate}
          />
        </div>

        {/* Live Healthcare Dashboard */}
        <div className="xl:col-span-4 flex flex-col gap-3">
          {/* 4 Live Sensor Readouts */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-white border border-[#dbe6f1] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>{t('heartRate')}</span>
                <HeartPulse className="w-3.5 h-3.5 text-rose-500 shrink-0" />
              </div>
              <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-[#0b1b2e]">
                <span className="ltr-nums">{isPowered ? latestReading.heartRate : '--'}</span>
                <span className="text-xs font-medium text-slate-400 ms-1">BPM</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{t('normalHrRange')}</div>
            </div>

            <div className="rounded-xl bg-white border border-[#dbe6f1] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>{t('temperature')}</span>
                <Thermometer className="w-3.5 h-3.5 text-teal-600 shrink-0" />
              </div>
              <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-[#0b1b2e]">
                <span className="ltr-nums">{isPowered ? latestReading.temperature.toFixed(1) : '--'}</span>
                <span className="text-xs font-medium text-slate-400 ms-1">°C</span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{t('ds18b20Sim')}</div>
            </div>

            <div className="rounded-xl bg-white border border-[#dbe6f1] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>{t('bloodPressure')}</span>
                <Gauge className="w-3.5 h-3.5 text-cyan-600 shrink-0" />
              </div>
              <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-[#0b1b2e] ltr-nums text-start">
                {isPowered ? `${latestReading.systolicBp}/${latestReading.diastolicBp}` : '--/--'}
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{t('bpUnitLabel')}</div>
            </div>

            <div className="rounded-xl bg-white border border-[#dbe6f1] p-3.5">
              <div className="flex items-center justify-between text-[11px] font-medium text-slate-500">
                <span>{t('spo2Activity')}</span>
                <Activity className="w-3.5 h-3.5 text-sky-600 shrink-0" />
              </div>
              <div className="mt-1.5 font-mono tabular-nums text-2xl font-bold text-[#0b1b2e]">
                <span className="ltr-nums">{isPowered ? `${latestReading.spo2.toFixed(0)}%` : '--'}</span>
                <span className="text-xs font-medium text-slate-400 ms-1.5">
                  {t('actShort')} {isPowered ? latestReading.activity : '--'}
                </span>
              </div>
              <div className="mt-1 text-[11px] text-slate-500">{t('derivedEstimate')}</div>
            </div>
          </div>

          {/* Live ECG + Trend Chart */}
          <div className="rounded-xl bg-white border border-[#dbe6f1] p-3.5 flex-1 flex flex-col">
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-xs font-semibold text-[#0b1b2e]">{t('liveHeartSignal')}</h3>
              <button
                type="button"
                onClick={() => onNavigate('monitoring')}
                className="text-[11px] font-semibold text-cyan-700 hover:text-cyan-900 whitespace-nowrap"
              >
                {t('fullMonitor')}
              </button>
            </div>
            <LiveEcgCanvas
              heartRate={latestReading.heartRate}
              isPowered={isPowered}
              scenario={scenario}
              height={96}
            />
            <div className="h-[104px] mt-3 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={readings.slice(-14)} margin={{ top: 4, right: 4, left: -24, bottom: 0 }}>
                  <defs>
                    <linearGradient id="dashHrFill" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={aiStatus === 'Critical' ? '#e11d48' : '#0891b2'} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={aiStatus === 'Critical' ? '#e11d48' : '#0891b2'} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="timeLabel" tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} interval="preserveStartEnd" />
                  <YAxis domain={[40, 165]} tick={{ fontSize: 10, fill: '#64748b' }} tickLine={false} axisLine={false} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#071426',
                      border: '1px solid rgba(34,211,238,0.3)',
                      borderRadius: 8,
                      color: '#f8fafc',
                      fontSize: 11,
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="heartRate"
                    name={`${t('heartRate')} (BPM)`}
                    stroke={aiStatus === 'Critical' ? '#e11d48' : '#0891b2'}
                    strokeWidth={2}
                    fill="url(#dashHrFill)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Synchronized AI Assessment + Alerts */}
          <div className="rounded-xl bg-white border border-[#dbe6f1] p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0b1b2e]">
                {aiStatus === 'Critical' ? (
                  <ShieldAlert className="w-4 h-4 text-rose-600 shrink-0" />
                ) : aiStatus === 'Warning' ? (
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                )}
                <span>{t('tfAnalysis')}</span>
              </div>
              <span className={`font-mono tabular-nums text-xs font-bold ${scenarioTone}`}>
                {isPowered ? `${translateStatus(aiStatus)} · ${(aiProb * 100).toFixed(0)}%` : t('standby')}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
              {isPowered
                ? latestInference?.riskFactors[0] ?? t('monitoringPackets')
                : t('startDeviceHint')}
            </p>
            {recentAlerts.length > 0 && (
              <div className="mt-2.5 pt-2.5 border-t border-slate-100 space-y-1">
                {recentAlerts.slice(0, 2).map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-slate-700 truncate">{a.title}</span>
                    <span className="font-mono tabular-nums text-slate-400 shrink-0 ltr-nums">{a.timeLabel}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </section>

      {/* Preserved 5-Step Project Workflow Navigator */}
      <section className="rounded-xl bg-white border border-[#dbe6f1] p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <div>
            <h2 className="text-sm font-bold text-[#0b1b2e]">{t('projectWorkflow')}</h2>
            <p className="text-xs text-slate-500">{t('workflowSubtitle')}</p>
          </div>
          <span className="font-mono tabular-nums text-xs font-semibold text-teal-700">
            <span className="ltr-nums">{Object.values(workflow).filter(Boolean).length} / 5</span> {t('completedCount')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {workflowSteps.map((s) => (
            <button
              key={s.step}
              type="button"
              onClick={() => onNavigate(s.view)}
              className={`group flex flex-col justify-between rounded-lg border p-3.5 text-start transition-all duration-150 hover:border-cyan-500/70 hover:bg-[#f6fbff] ${
                s.done
                  ? 'border-teal-500/40 bg-teal-50/40'
                  : 'border-[#dbe6f1] bg-white'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold text-cyan-700">
                    {t('stepLabel')} {s.step}
                  </span>
                  <span
                    className={`font-mono text-[10px] font-semibold ${
                      s.done ? 'text-teal-700' : 'text-slate-400'
                    }`}
                  >
                    {s.done ? t('done') : t('open')}
                  </span>
                </div>
                <div className="mt-1.5 text-xs font-bold text-[#0b1b2e] leading-snug">
                  {s.title}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">{s.detail}</div>
              </div>
              <div className="mt-3 flex items-center gap-1 text-[11px] font-semibold text-cyan-700 transition-transform">
                {t('explore')} <FlowArrow className="w-3 h-3" />
              </div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
