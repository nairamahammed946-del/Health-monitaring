import React from 'react';
import { ArrowLeft, ArrowRight, Gauge } from 'lucide-react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EvaluationMetrics, TrainedModel, ViewId } from '../types/health';
import { useLanguage } from '../i18n/LanguageContext';

interface ModelEvaluationViewProps {
  model: TrainedModel | null;
  evaluation: EvaluationMetrics | null;
  threshold: number;
  onChangeThreshold: (v: number) => void;
  onNavigate: (v: ViewId) => void;
}

export const ModelEvaluationView: React.FC<ModelEvaluationViewProps> = ({
  model,
  evaluation,
  threshold,
  onChangeThreshold,
  onNavigate,
}) => {
  const { t, isRtl } = useLanguage();
  const FlowArrow = isRtl ? ArrowLeft : ArrowRight;

  if (!model || !evaluation) {
    return (
      <div className="rounded-xl bg-white border border-[#dbe6f1] p-10 text-center">
        <Gauge className="w-8 h-8 text-cyan-700 mx-auto" />
        <h2 className="text-base font-bold text-[#0b1b2e] mt-3">{t('noModelTitle')}</h2>
        <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">{t('noModelDesc')}</p>
        <button
          type="button"
          onClick={() => onNavigate('ai')}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0d9488] text-white text-xs font-semibold hover:bg-[#0f766e]"
        >
          {t('goToStep3')}
        </button>
      </div>
    );
  }

  const metricCards = [
    { label: t('metricAccuracy'), value: `${evaluation.accuracy}%`, note: t('metricAccuracyNote') },
    { label: t('metricPrecision'), value: `${evaluation.precision}%`, note: t('metricPrecisionNote') },
    { label: t('metricRecall'), value: `${evaluation.recall}%`, note: t('metricRecallNote') },
    { label: t('metricF1'), value: `${evaluation.f1}%`, note: t('metricF1Note') },
    { label: t('metricAuc'), value: `${evaluation.auc.toFixed(3)}`, note: t('metricAucNote') },
  ];

  const totalSamples = Math.max(1, evaluation.tp + evaluation.fp + evaluation.tn + evaluation.fn);

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="rounded-xl bg-white border border-[#dbe6f1] px-4 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono font-semibold text-cyan-700">
            {t('evalKicker', { count: totalSamples })}
          </p>
          <h2 className="text-base font-bold text-[#0b1b2e] mt-0.5">{t('evalTitle')}</h2>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('deployment')}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#071426] text-white text-xs font-semibold hover:bg-[#0e2442] whitespace-nowrap"
        >
          {t('nextVirtualDeployment')}
          <FlowArrow className="w-3.5 h-3.5" />
        </button>
      </section>

      {/* Metrics Row */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
        {metricCards.map((m) => (
          <div key={m.label} className="rounded-xl bg-white border border-[#dbe6f1] p-4">
            <div className="text-xs font-medium text-slate-500">{m.label}</div>
            <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0b1b2e] ltr-nums text-start">
              {m.value}
            </div>
            <div className="mt-1 text-[11px] text-teal-700">{m.note}</div>
          </div>
        ))}
      </section>

      {/* Threshold Slider */}
      <section className="rounded-xl bg-white border border-[#dbe6f1] p-4 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-bold text-[#0b1b2e]">{t('thresholdTitle')}</h3>
          <p className="text-xs text-slate-500">{t('thresholdDesc')}</p>
        </div>
        <div className="flex items-center gap-3 min-w-[240px]">
          <input
            type="range"
            min={0.15}
            max={0.85}
            step={0.05}
            value={threshold}
            onChange={(e) => onChangeThreshold(Number(e.target.value))}
            className="flex-1 accent-[#0891b2]"
          />
          <span className="font-mono tabular-nums text-sm font-bold text-cyan-800 w-12 text-end ltr-nums">
            {threshold.toFixed(2)}
          </span>
        </div>
      </section>

      {/* Confusion Matrix + ROC Curve */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-5 rounded-xl bg-white border border-[#dbe6f1] p-4 flex flex-col">
          <h3 className="text-sm font-bold text-[#0b1b2e]">{t('confusionMatrix')}</h3>
          <p className="text-xs text-slate-500 mt-0.5">{t('confusionSub')}</p>

          <div className="mt-5 flex-1 flex flex-col justify-center">
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div />
              <div className="text-center font-semibold text-slate-500 pb-1">{t('predNormal')}</div>
              <div className="text-center font-semibold text-slate-500 pb-1">{t('predAnomaly')}</div>

              <div className="flex items-center justify-end pe-2 font-semibold text-slate-500 text-end">
                {t('actualNormal')}
              </div>
              <div className="rounded-lg bg-teal-600/15 border border-teal-500/40 p-4 text-center">
                <div className="font-mono tabular-nums text-2xl font-bold text-teal-900">
                  {evaluation.tn}
                </div>
                <div className="text-[11px] font-medium text-teal-800 mt-0.5">{t('trueNegative')}</div>
              </div>
              <div className="rounded-lg bg-amber-500/15 border border-amber-500/40 p-4 text-center">
                <div className="font-mono tabular-nums text-2xl font-bold text-amber-900">
                  {evaluation.fp}
                </div>
                <div className="text-[11px] font-medium text-amber-800 mt-0.5">{t('falsePositive')}</div>
              </div>

              <div className="flex items-center justify-end pe-2 font-semibold text-slate-500 text-end">
                {t('actualAnomaly')}
              </div>
              <div className="rounded-lg bg-rose-500/15 border border-rose-500/40 p-4 text-center">
                <div className="font-mono tabular-nums text-2xl font-bold text-rose-900">
                  {evaluation.fn}
                </div>
                <div className="text-[11px] font-medium text-rose-800 mt-0.5">{t('falseNegative')}</div>
              </div>
              <div className="rounded-lg bg-cyan-600/20 border border-cyan-500/45 p-4 text-center">
                <div className="font-mono tabular-nums text-2xl font-bold text-cyan-950">
                  {evaluation.tp}
                </div>
                <div className="text-[11px] font-medium text-cyan-900 mt-0.5">{t('truePositive')}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="xl:col-span-7 rounded-xl bg-white border border-[#dbe6f1] p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-bold text-[#0b1b2e]">{t('rocCurveTitle')}</h3>
              <p className="text-xs text-slate-500">{t('rocCurveSub')}</p>
            </div>
            <span className="font-mono tabular-nums text-xs font-bold text-teal-700 ltr-nums">
              AUC {evaluation.auc.toFixed(3)}
            </span>
          </div>
          <div className="flex-1 min-h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={evaluation.rocPoints} margin={{ top: 8, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2edf5" />
                <XAxis dataKey="fpr" type="number" domain={[0, 1]} tick={{ fontSize: 10, fill: '#64748b' }} label={{ value: t('fprAxis'), position: 'insideBottomRight', offset: -2, fontSize: 10, fill: '#64748b' }} />
                <YAxis type="number" domain={[0, 1]} tick={{ fontSize: 10, fill: '#64748b' }} />
                <Tooltip contentStyle={{ backgroundColor: '#071426', border: 'none', borderRadius: 8, color: '#fff', fontSize: 11 }} />
                <Area type="monotone" dataKey="tpr" name={t('tprLegend')} stroke="#0891b2" strokeWidth={2.4} fill="#06b6d4" fillOpacity={0.18} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Accuracy Over Epochs */}
      <section className="rounded-xl bg-white border border-[#dbe6f1] p-4">
        <h3 className="text-sm font-bold text-[#0b1b2e] mb-3">{t('accEpochTitle')}</h3>
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={model.history} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2edf5" />
              <XAxis dataKey="epoch" tick={{ fontSize: 10, fill: '#64748b' }} />
              <YAxis domain={[40, 100]} tick={{ fontSize: 10, fill: '#64748b' }} />
              <Tooltip contentStyle={{ backgroundColor: '#071426', border: 'none', borderRadius: 8, color: '#fff', fontSize: 11 }} />
              <Line type="monotone" dataKey="accuracy" name={t('trainAccLegend')} stroke="#0d9488" strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="valAccuracy" name={t('valAccLegend')} stroke="#0891b2" strokeWidth={2} strokeDasharray="5 4" dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};
