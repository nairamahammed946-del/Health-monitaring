import React from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Cpu,
  Radio,
  Rocket,
  ShieldCheck,
} from 'lucide-react';
import {
  DeploymentState,
  TrainedModel,
  ViewId,
  VitalReading,
} from '../types/health';
import { useLanguage } from '../i18n/LanguageContext';

interface VirtualDeploymentViewProps {
  model: TrainedModel | null;
  deployment: DeploymentState;
  latestReading: VitalReading;
  isPowered: boolean;
  isDeploying: boolean;
  deployProgress: number;
  onDeployModel: (quantization: 'FP32' | 'INT8', powerMode: DeploymentState['powerMode']) => void;
  onUpdatePowerMode: (mode: DeploymentState['powerMode']) => void;
  onNavigate: (v: ViewId) => void;
}

export const VirtualDeploymentView: React.FC<VirtualDeploymentViewProps> = ({
  model,
  deployment,
  latestReading,
  isPowered,
  isDeploying,
  deployProgress,
  onDeployModel,
  onUpdatePowerMode,
  onNavigate,
}) => {
  const { t, isRtl } = useLanguage();
  const [selectedQuant, setSelectedQuant] = React.useState<'FP32' | 'INT8'>(
    deployment.quantization
  );
  const FlowArrow = isRtl ? ArrowLeft : ArrowRight;

  const stages = [
    { label: t('deployStage1'), threshold: 25 },
    { label: t('deployStage2', { quant: selectedQuant }), threshold: 55 },
    { label: t('deployStage3'), threshold: 82 },
    { label: t('deployStage4'), threshold: 100 },
  ];

  const estLatency = selectedQuant === 'INT8' ? 14.2 : 28.6;
  const estMemory = selectedQuant === 'INT8' ? 42 : 118;

  const powerLabels: Record<DeploymentState['powerMode'], string> = {
    'low-power': t('power_low'),
    balanced: t('power_balanced'),
    performance: t('power_performance'),
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="rounded-xl bg-white border border-[#dbe6f1] px-4 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono font-semibold text-cyan-700">{t('deployKicker')}</p>
          <h2 className="text-base font-bold text-[#0b1b2e] mt-0.5">{t('deployTitle')}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!model || isDeploying}
            onClick={() => onDeployModel(selectedQuant, deployment.powerMode)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0d9488] text-white text-xs font-semibold hover:bg-[#0f766e] disabled:opacity-60 whitespace-nowrap"
          >
            <Rocket className="w-3.5 h-3.5" />
            {isDeploying ? `${t('deploying')} (${deployProgress}%)...` : t('deployModel')}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#071426] text-white text-xs font-semibold hover:bg-[#0e2442] whitespace-nowrap"
          >
            {t('viewLiveDevice')}
            <FlowArrow className="w-3.5 h-3.5" />
          </button>
        </div>
      </section>

      {/* Main Deployment Stage */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-7 rounded-xl bg-circuit-grid border border-navy-700/80 p-5 text-white flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-cyan-500/15">
              <div className="flex items-center gap-2">
                <Cpu className="w-4 h-4 text-cyan-300" />
                <h3 className="text-sm font-semibold">{t('targetPiTitle')}</h3>
              </div>
              <span
                className={`font-mono text-xs font-semibold ${
                  deployment.isDeployed ? 'text-teal-300' : 'text-amber-300'
                }`}
              >
                {deployment.isDeployed ? t('modelActive') : t('awaitingDeploy')}
              </span>
            </div>

            <div className="mt-5 space-y-3">
              {stages.map((st, idx) => {
                const done = deployment.isDeployed && !isDeploying ? true : deployProgress >= st.threshold;
                return (
                  <div
                    key={st.label}
                    className={`flex items-center justify-between gap-2 rounded-lg border px-4 py-3 text-xs transition-colors ${
                      done
                        ? 'bg-teal-500/15 border-teal-400/50 text-teal-100'
                        : 'bg-[#0b1f3a]/80 border-cyan-500/15 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-mono text-[11px] text-cyan-300 ltr-nums">0{idx + 1}</span>
                      <span className="font-medium">{st.label}</span>
                    </div>
                    <span className="font-mono text-[11px] shrink-0">
                      {done ? <CheckCircle2 className="w-4 h-4 text-teal-300" /> : t('pending')}
                    </span>
                  </div>
                );
              })}
            </div>

            {/* Progress bar */}
            <div className="mt-5">
              <div className="flex justify-between text-[11px] font-mono text-cyan-200/80 mb-1.5">
                <span>{t('otaSyncProgress')}</span>
                <span className="tabular-nums ltr-nums">
                  {deployment.isDeployed && !isDeploying ? 100 : deployProgress}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#06b6d4] to-[#14b8a6] transition-all duration-300"
                  style={{ width: `${deployment.isDeployed && !isDeploying ? 100 : deployProgress}%` }}
                />
              </div>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-cyan-500/15 flex flex-wrap items-center justify-between gap-2 text-xs text-cyan-100/85 font-mono">
            <span>
              {t('deviceStreamLabel')}:{' '}
              <span className="ltr-nums">
                {isPowered ? `HR ${latestReading.heartRate} · ${latestReading.temperature.toFixed(1)}°C` : t('poweredOff')}
              </span>
            </span>
            <span>{t('simulatedEdgeTarget')}</span>
          </div>
        </div>

        {/* Optimization Controls */}
        <div className="xl:col-span-5 rounded-xl bg-white border border-[#dbe6f1] p-5 flex flex-col justify-between space-y-5">
          <div>
            <h3 className="text-sm font-bold text-[#0b1b2e]">{t('optProfileTitle')}</h3>
            <p className="text-xs text-slate-500 mt-1">{t('optProfileDesc')}</p>

            <div className="grid grid-cols-2 gap-3 mt-4">
              {(['INT8', 'FP32'] as const).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => setSelectedQuant(q)}
                  className={`rounded-xl border p-3.5 text-start transition-colors ${
                    selectedQuant === q
                      ? 'bg-[#071426] text-white border-[#071426]'
                      : 'bg-[#f8fbfe] text-[#0b1b2e] border-[#dbe6f1] hover:border-cyan-400'
                  }`}
                >
                  <div className="font-mono text-sm font-bold ltr-nums">{q}</div>
                  <div className={`text-[11px] mt-1 ${selectedQuant === q ? 'text-cyan-200' : 'text-slate-500'}`}>
                    {q === 'INT8' ? t('int8Desc') : t('fp32Desc')}
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-4">
              <div className="text-xs font-semibold text-slate-700 mb-2">{t('powerProfile')}</div>
              <div className="grid grid-cols-3 gap-2">
                {(['low-power', 'balanced', 'performance'] as const).map((pm) => (
                  <button
                    key={pm}
                    type="button"
                    onClick={() => onUpdatePowerMode(pm)}
                    className={`py-2 px-2 rounded-lg border text-[11px] font-semibold whitespace-nowrap ${
                      deployment.powerMode === pm
                        ? 'bg-teal-600 text-white border-teal-600'
                        : 'bg-[#f8fbfe] text-slate-700 border-[#dbe6f1]'
                    }`}
                  >
                    {powerLabels[pm]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 pt-4 border-t border-slate-100">
            <div className="rounded-lg bg-[#f4f8fc] p-3">
              <div className="text-[11px] text-slate-500">{t('estLatency')}</div>
              <div className="mt-1 font-mono tabular-nums text-xl font-bold text-[#0b1b2e] ltr-nums text-start">
                {estLatency} <span className="text-xs font-normal text-slate-400">ms</span>
              </div>
            </div>
            <div className="rounded-lg bg-[#f4f8fc] p-3">
              <div className="text-[11px] text-slate-500">{t('modelFootprint')}</div>
              <div className="mt-1 font-mono tabular-nums text-xl font-bold text-[#0b1b2e] ltr-nums text-start">
                {estMemory} <span className="text-xs font-normal text-slate-400">KB</span>
              </div>
            </div>
          </div>

          {deployment.isDeployed && (
            <div className="rounded-lg bg-teal-50 border border-teal-200 p-3 flex items-start gap-2 text-xs text-teal-900">
              <ShieldCheck className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <div>
                {t('deployedBanner', {
                  device: deployment.targetDevice,
                  quant: deployment.quantization,
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Edge Runtime Summary Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white border border-[#dbe6f1] p-4">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Radio className="w-3.5 h-3.5 text-cyan-600" />
            <span>{t('activeRuntime')}</span>
          </div>
          <div className="mt-1 font-mono text-base font-bold text-[#0b1b2e]">
            {deployment.isDeployed ? t('tfliteVirtual') : t('draftHost')}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#dbe6f1] p-4">
          <div className="text-xs text-slate-500">{t('otaPacketsVerified')}</div>
          <div className="mt-1 font-mono tabular-nums text-base font-bold text-[#0b1b2e]">
            {deployment.otaPacketsSent}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#dbe6f1] p-4">
          <div className="text-xs text-slate-500">{t('decisionThreshold')}</div>
          <div className="mt-1 font-mono tabular-nums text-base font-bold text-[#0b1b2e] ltr-nums text-start">
            {deployment.threshold.toFixed(2)}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#dbe6f1] p-4">
          <div className="text-xs text-slate-500">{t('activeModel')}</div>
          <div className="mt-1 font-mono text-xs font-bold text-teal-700 truncate ltr-nums text-start">
            {model?.name ?? t('noneTrained')}
          </div>
        </div>
      </section>
    </div>
  );
};
