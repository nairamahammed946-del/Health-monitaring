import React from 'react';
import { Printer, X, FileJson, FileSpreadsheet } from 'lucide-react';
import {
  AlertItem,
  DeploymentState,
  EvaluationMetrics,
  InferenceResult,
  PreprocessingSummary,
  TrainedModel,
  VitalReading,
  WorkflowStatus,
} from '../types/health';
import { useLanguage } from '../i18n/LanguageContext';

interface ReportModalProps {
  open: boolean;
  onClose: () => void;
  isPowered: boolean;
  readings: VitalReading[];
  latestReading: VitalReading;
  preprocessingSummary: PreprocessingSummary | null;
  model: TrainedModel | null;
  evaluation: EvaluationMetrics | null;
  latestInference: InferenceResult | null;
  deployment: DeploymentState;
  alerts: AlertItem[];
  workflow: WorkflowStatus;
}

export const ReportModal: React.FC<ReportModalProps> = ({
  open,
  onClose,
  isPowered,
  readings,
  latestReading,
  preprocessingSummary,
  model,
  evaluation,
  latestInference,
  deployment,
  alerts,
  workflow,
}) => {
  const { t, lang } = useLanguage();
  if (!open) return null;

  const avgHr = Math.round(
    readings.reduce((a, r) => a + r.heartRate, 0) / Math.max(1, readings.length)
  );
  const avgTemp = (
    readings.reduce((a, r) => a + r.temperature, 0) / Math.max(1, readings.length)
  ).toFixed(1);
  const avgSys = Math.round(
    readings.reduce((a, r) => a + r.systolicBp, 0) / Math.max(1, readings.length)
  );
  const avgDia = Math.round(
    readings.reduce((a, r) => a + r.diastolicBp, 0) / Math.max(1, readings.length)
  );

  const downloadCsv = () => {
    const header = 'Timestamp,HeartRate_BPM,Temperature_C,Systolic_mmHg,Diastolic_mmHg,SpO2_Pct,Activity,Scenario\n';
    const body = readings
      .map(
        (r) =>
          `${r.timeLabel},${r.heartRate},${r.temperature},${r.systolicBp},${r.diastolicBp},${r.spo2},${r.activity},${r.scenario}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'smart-health-iot-simulated-telemetry.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const downloadJson = () => {
    const payload = {
      project: t('projectTitle'),
      language: lang,
      mode: t('simNoticeBody'),
      generatedAt: new Date().toISOString(),
      devicePowered: isPowered,
      workflow,
      vitalsSummary: { avgHr, avgTemp: Number(avgTemp), avgSys, avgDia, samplesCount: readings.length },
      latestReading,
      preprocessingSummary,
      modelSummary: model
        ? { name: model.name, epochs: model.epochs, learningRate: model.learningRate, hiddenUnits: model.hiddenUnits }
        : null,
      evaluation,
      latestInference,
      deployment,
      alertsCount: alerts.length,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'smart-health-iot-competition-report.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const workflowSteps = [
    { label: `1. ${t('step1Title')}`, done: workflow.collectData },
    { label: `2. ${t('step2Title')}`, done: workflow.preprocessData },
    { label: `3. ${t('step3Title')}`, done: workflow.buildModel },
    { label: `4. ${t('step4Title')}`, done: workflow.evaluateModel },
    { label: `5. ${t('step5Title')}`, done: workflow.deployModel },
  ];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#040d19]/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-modal-title"
    >
      <div className="print-only-full w-full max-w-3xl max-h-[90vh] flex flex-col rounded-xl bg-white border border-slate-200 overflow-hidden shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 px-6 py-5 bg-[#071426] text-white border-b border-cyan-500/20">
          <div>
            <p className="text-[11px] font-mono text-cyan-300">
              {t('reportKicker')}
            </p>
            <h2 id="report-modal-title" className="text-lg font-bold tracking-tight mt-1">
              {t('projectTitle')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('close')}
            className="no-print p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 text-sm text-slate-700">
          <div className="rounded-lg bg-[#f3f7fb] border border-slate-200 p-4 text-xs text-slate-600 leading-relaxed">
            {t('reportDisclaimer')}
          </div>

          <section>
            <h3 className="text-xs font-semibold text-[#0b1b2e] border-b border-slate-200 pb-2">
              {t('reportWorkflowHeading')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mt-3">
              {workflowSteps.map((s) => (
                <div
                  key={s.label}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 px-3 py-2 text-xs"
                >
                  <span className="font-medium text-slate-800">{s.label}</span>
                  <span className={`font-mono font-semibold shrink-0 ${s.done ? 'text-teal-700' : 'text-slate-400'}`}>
                    {s.done ? t('complete') : t('pending')}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section>
            <h3 className="text-xs font-semibold text-[#0b1b2e] border-b border-slate-200 pb-2">
              {t('reportTelemetryHeading', { count: readings.length })}
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-3">
              {[
                { label: t('avgHeartRate'), value: `${avgHr}`, unit: 'BPM' },
                { label: t('avgTemperature'), value: `${avgTemp}`, unit: '°C' },
                { label: t('avgBloodPressure'), value: `${avgSys}/${avgDia}`, unit: 'mmHg' },
                { label: t('deviceState'), value: isPowered ? t('active') : t('standby'), unit: t('virtualUnit') },
              ].map((m) => (
                <div key={m.label} className="rounded-lg border border-slate-200 p-3">
                  <div className="text-[11px] text-slate-500">{m.label}</div>
                  <div className="text-lg font-bold font-mono tabular-nums text-[#0b1b2e] mt-1">
                    <span className="ltr-nums">{m.value}</span>{' '}
                    <span className="text-[11px] font-normal text-slate-400">{m.unit}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <section className="rounded-lg border border-slate-200 p-4">
              <h3 className="text-xs font-semibold text-[#0b1b2e]">{t('reportPrepModelHeading')}</h3>
              <dl className="mt-2.5 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">{t('rawRecordsShort')}</dt>
                  <dd className="font-mono tabular-nums font-medium">{preprocessingSummary?.totalRaw ?? '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">{t('outliersRemoved')}</dt>
                  <dd className="font-mono tabular-nums font-medium">{preprocessingSummary?.outliersRemoved ?? '—'}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">{t('architecture')}</dt>
                  <dd className="font-mono font-medium ltr-nums">{model?.name ?? t('notTrained')}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">{t('accF1')}</dt>
                  <dd className="font-mono tabular-nums font-medium ltr-nums">
                    {evaluation ? `${evaluation.accuracy}% / ${evaluation.f1}%` : '—'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">{t('precRecall')}</dt>
                  <dd className="font-mono tabular-nums font-medium ltr-nums">
                    {evaluation ? `${evaluation.precision}% / ${evaluation.recall}%` : '—'}
                  </dd>
                </div>
              </dl>
            </section>

            <section className="rounded-lg border border-slate-200 p-4">
              <h3 className="text-xs font-semibold text-[#0b1b2e]">{t('reportDeployHeading')}</h3>
              <dl className="mt-2.5 space-y-1.5 text-xs">
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">{t('deploymentStatus')}</dt>
                  <dd className="font-mono font-medium text-teal-700">
                    {deployment.isDeployed ? t('deployedVirtualPi') : t('notDeployed')}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">{t('quantization')}</dt>
                  <dd className="font-mono font-medium ltr-nums">{deployment.quantization}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">{t('edgeLatency')}</dt>
                  <dd className="font-mono tabular-nums font-medium ltr-nums">{deployment.edgeLatencyMs} ms</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">{t('modelFootprint')}</dt>
                  <dd className="font-mono tabular-nums font-medium ltr-nums">{deployment.memoryKb} KB</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-slate-500">{t('loggedAlerts')}</dt>
                  <dd className="font-mono tabular-nums font-medium">{alerts.length}</dd>
                </div>
              </dl>
            </section>
          </div>
        </div>

        {/* Footer actions */}
        <div className="no-print flex flex-wrap items-center justify-end gap-2.5 px-6 py-4 bg-[#f3f7fb] border-t border-slate-200">
          <button
            type="button"
            onClick={downloadCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-teal-600" />
            {t('downloadCsv')}
          </button>
          <button
            type="button"
            onClick={downloadJson}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-800 hover:bg-slate-50 whitespace-nowrap"
          >
            <FileJson className="w-3.5 h-3.5 text-cyan-600" />
            {t('exportJson')}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#071426] text-xs font-semibold text-white hover:bg-[#0c213d] whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5 text-cyan-300" />
            {t('printReport')}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium text-slate-600 hover:text-slate-900 whitespace-nowrap"
          >
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
};
