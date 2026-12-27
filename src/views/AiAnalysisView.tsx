import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BrainCircuit,
  CheckCircle2,
  Play,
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
} from 'recharts';
import {
  InferenceResult,
  TrainedModel,
  ViewId,
  VitalReading,
} from '../types/health';
import { useLanguage } from '../i18n/LanguageContext';

interface AiAnalysisViewProps {
  model: TrainedModel | null;
  latestReading: VitalReading;
  latestInference: InferenceResult | null;
  isTraining: boolean;
  onTrainModel: (config: { hiddenUnits: [number, number]; learningRate: number; epochs: number }) => void;
  onRunInferenceOnVitals: (
    vitals: {
      heartRate: number;
      temperature: number;
      systolicBp: number;
      diastolicBp: number;
      activity: number;
    },
    source: InferenceResult['source']
  ) => void;
  onNavigate: (v: ViewId) => void;
}

const INPUT_LABELS = ['HR', 'Temp', 'Sys', 'Dia', 'Act'];

export const AiAnalysisView: React.FC<AiAnalysisViewProps> = ({
  model,
  latestReading,
  latestInference,
  isTraining,
  onTrainModel,
  onRunInferenceOnVitals,
  onNavigate,
}) => {
  const { t, isRtl, translateStatus } = useLanguage();
  const [hidden1, setHidden1] = useState(8);
  const [hidden2, setHidden2] = useState(6);
  const [learningRate, setLearningRate] = useState(0.06);
  const [epochs, setEpochs] = useState(40);
  const FlowArrow = isRtl ? ArrowLeft : ArrowRight;

  const [manual, setManual] = useState({
    heartRate: 118,
    temperature: 38.7,
    systolicBp: 152,
    diastolicBp: 95,
    activity: 20,
  });

  const activations = latestInference?.activations;
  const h1Count = Math.min(8, activations?.hidden1.length ?? hidden1);
  const h2Count = Math.min(6, activations?.hidden2.length ?? hidden2);

  const layerX = [60, 195, 330, 465];
  const nodePositions = (count: number, x: number) => {
    const height = 220;
    const step = count > 1 ? height / (count - 1) : 0;
    const startY = count > 1 ? 30 : 140;
    return Array.from({ length: count }, (_, i) => ({ x, y: startY + i * step }));
  };

  const inNodes = nodePositions(5, layerX[0]);
  const h1Nodes = nodePositions(h1Count, layerX[1]);
  const h2Nodes = nodePositions(h2Count, layerX[2]);
  const outNodes = nodePositions(1, layerX[3]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="rounded-xl bg-white border border-[#dbe6f1] px-4 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono font-semibold text-cyan-700">{t('aiKicker')}</p>
          <h2 className="text-base font-bold text-[#0b1b2e] mt-0.5">{t('aiTitle')}</h2>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isTraining}
            onClick={() =>
              onTrainModel({ hiddenUnits: [hidden1, hidden2], learningRate, epochs })
            }
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0d9488] text-white text-xs font-semibold hover:bg-[#0f766e] disabled:opacity-60 whitespace-nowrap"
          >
            <BrainCircuit className="w-3.5 h-3.5" />
            {isTraining ? t('trainingDnn') : t('trainModel')}
          </button>
          <button
            type="button"
            onClick={() =>
              onRunInferenceOnVitals(
                {
                  heartRate: latestReading.heartRate,
                  temperature: latestReading.temperature,
                  systolicBp: latestReading.systolicBp,
                  diastolicBp: latestReading.diastolicBp,
                  activity: latestReading.activity,
                },
                'Live Sensor Stream'
              )
            }
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#071426] text-white text-xs font-semibold hover:bg-[#0d2444] whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            {t('runAiAnalysis')}
          </button>
          {model && (
            <button
              type="button"
              onClick={() => onNavigate('evaluation')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#dbe6f1] bg-[#f8fbfe] text-xs font-semibold text-[#0b1b2e] hover:bg-white whitespace-nowrap"
            >
              {t('evaluateModelBtn')}
              <FlowArrow className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Architecture Visualizer + Hyperparameters */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-7 rounded-xl bg-circuit-grid border border-navy-700/80 p-4 text-white flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-3 border-b border-cyan-500/15">
            <div>
              <h3 className="text-sm font-semibold text-white ltr-nums text-start">
                {model ? model.name : `HealthNet DNN (5-${hidden1}-${hidden2}-1)`}
              </h3>
              <p className="text-[11px] text-cyan-200/75">{t('nnSubtitle')}</p>
            </div>
            <span className="font-mono tabular-nums text-xs text-cyan-300 shrink-0">
              {latestInference
                ? `${(latestInference.probability * 100).toFixed(1)}% ${t('riskWord')}`
                : t('ready')}
            </span>
          </div>

          <div dir="ltr" className="flex-1 flex items-center justify-center py-2">
            <svg viewBox="0 0 535 280" className="w-full max-w-[560px] h-auto" role="img" aria-label={t('nnSubtitle')}>
              {inNodes.map((a, i) =>
                h1Nodes.map((b, j) => (
                  <line
                    key={`ih-${i}-${j}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="rgba(34, 211, 238, 0.22)"
                    strokeWidth="1"
                  />
                ))
              )}
              {h1Nodes.map((a, i) =>
                h2Nodes.map((b, j) => (
                  <line
                    key={`hh-${i}-${j}`}
                    x1={a.x}
                    y1={a.y}
                    x2={b.x}
                    y2={b.y}
                    stroke="rgba(20, 184, 166, 0.25)"
                    strokeWidth="1"
                  />
                ))
              )}
              {h2Nodes.map((a, i) => (
                <line
                  key={`ho-${i}`}
                  x1={a.x}
                  y1={a.y}
                  x2={outNodes[0].x}
                  y2={outNodes[0].y}
                  stroke={
                    latestInference?.classification === 'Critical'
                      ? 'rgba(251, 113, 133, 0.55)'
                      : 'rgba(34, 211, 238, 0.45)'
                  }
                  strokeWidth="1.4"
                />
              ))}

              {inNodes.map((n, i) => {
                const val = activations?.input[i] ?? 0.4;
                return (
                  <g key={`in-${i}`}>
                    <circle
                      cx={n.x}
                      cy={n.y}
                      r={13}
                      fill="#0b2442"
                      stroke="#22d3ee"
                      strokeWidth={1.5 + Math.min(1.8, Math.max(0, val))}
                    />
                    <text
                      x={n.x - 24}
                      y={n.y + 4}
                      textAnchor="end"
                      fill="#bae6fd"
                      fontSize="11"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {INPUT_LABELS[i]}
                    </text>
                  </g>
                );
              })}

              {h1Nodes.map((n, i) => {
                const act = activations?.hidden1[i] ?? 0;
                const intensity = Math.min(1, act / 1.8);
                return (
                  <circle
                    key={`h1-${i}`}
                    cx={n.x}
                    cy={n.y}
                    r={10}
                    fill={`rgba(6, 182, 212, ${0.18 + intensity * 0.72})`}
                    stroke="#67e8f9"
                    strokeWidth="1.4"
                  />
                );
              })}

              {h2Nodes.map((n, i) => {
                const act = activations?.hidden2[i] ?? 0;
                const intensity = Math.min(1, act / 1.8);
                return (
                  <circle
                    key={`h2-${i}`}
                    cx={n.x}
                    cy={n.y}
                    r={10}
                    fill={`rgba(20, 184, 166, ${0.18 + intensity * 0.72})`}
                    stroke="#5eead4"
                    strokeWidth="1.4"
                  />
                );
              })}

              <circle
                cx={outNodes[0].x}
                cy={outNodes[0].y}
                r={22}
                fill={
                  latestInference?.classification === 'Critical'
                    ? '#be123c'
                    : latestInference?.classification === 'Warning'
                      ? '#b45309'
                      : '#0d9488'
                }
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={outNodes[0].x}
                y={outNodes[0].y + 4}
                textAnchor="middle"
                fill="#ffffff"
                fontSize="11"
                fontWeight="700"
                fontFamily="IBM Plex Mono, monospace"
              >
                {latestInference ? `${(latestInference.probability * 100).toFixed(0)}%` : '—'}
              </text>

              <text x={layerX[0]} y={272} textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="Cairo, Plus Jakarta Sans, sans-serif">
                {t('inputLayer')}
              </text>
              <text x={layerX[1]} y={272} textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="Cairo, Plus Jakarta Sans, sans-serif">
                {t('denseLayer')} ({hidden1})
              </text>
              <text x={layerX[2]} y={272} textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="Cairo, Plus Jakarta Sans, sans-serif">
                {t('denseLayer')} ({hidden2})
              </text>
              <text x={layerX[3]} y={272} textAnchor="middle" fill="#94a3b8" fontSize="10" fontFamily="Cairo, Plus Jakarta Sans, sans-serif">
                {t('anomalyOutput')}
              </text>
            </svg>
          </div>
        </div>

        {/* Hyperparameter Controls */}
        <div className="xl:col-span-5 rounded-xl bg-white border border-[#dbe6f1] p-4 flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center gap-2 pb-2.5 border-b border-slate-100">
              <Sliders className="w-4 h-4 text-cyan-700" />
              <h3 className="text-sm font-bold text-[#0b1b2e]">{t('hyperparameters')}</h3>
            </div>
            <p className="text-xs text-slate-500 mt-2">{t('hyperparametersDesc')}</p>
            <div className="space-y-3 mt-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{t('hiddenLayer1')}</span>
                  <span className="font-mono tabular-nums font-semibold">{hidden1}</span>
                </div>
                <input type="range" min={4} max={12} value={hidden1} onChange={(e) => setHidden1(Number(e.target.value))} className="w-full accent-[#0891b2]" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{t('hiddenLayer2')}</span>
                  <span className="font-mono tabular-nums font-semibold">{hidden2}</span>
                </div>
                <input type="range" min={3} max={10} value={hidden2} onChange={(e) => setHidden2(Number(e.target.value))} className="w-full accent-[#0891b2]" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{t('learningRate')}</span>
                  <span className="font-mono tabular-nums font-semibold ltr-nums">{learningRate.toFixed(3)}</span>
                </div>
                <input type="range" min={0.01} max={0.14} step={0.01} value={learningRate} onChange={(e) => setLearningRate(Number(e.target.value))} className="w-full accent-[#0891b2]" />
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="font-medium text-slate-700">{t('trainingEpochs')}</span>
                  <span className="font-mono tabular-nums font-semibold">{epochs}</span>
                </div>
                <input type="range" min={15} max={80} step={5} value={epochs} onChange={(e) => setEpochs(Number(e.target.value))} className="w-full accent-[#0891b2]" />
              </div>
            </div>
          </div>

          {model && (
            <div className="rounded-lg bg-[#f3f7fb] border border-[#dbe6f1] p-3 text-xs flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-teal-800 font-medium">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0" />
                <span>{t('latestTrainComplete')}</span>
              </div>
              <span className="font-mono tabular-nums font-bold text-[#0b1b2e]">
                <span className="ltr-nums">{model.history[model.history.length - 1]?.valAccuracy ?? 0}%</span> {t('valAcc')}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Training Curves + Interactive Test Inference */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-6 rounded-xl bg-white border border-[#dbe6f1] p-4 flex flex-col">
          <h3 className="text-sm font-bold text-[#0b1b2e] mb-3">{t('lossCurveTitle')}</h3>
          <div className="flex-1 min-h-[220px]">
            {model ? (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={model.history} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2edf5" />
                  <XAxis dataKey="epoch" tick={{ fontSize: 10, fill: '#64748b' }} />
                  <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#071426', border: 'none', borderRadius: 8, color: '#fff', fontSize: 11 }} />
                  <Line type="monotone" dataKey="loss" name={t('trainLossLegend')} stroke="#0891b2" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="valLoss" name={t('valLossLegend')} stroke="#f59e0b" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">
                {t('trainToInspectLoss')}
              </div>
            )}
          </div>
        </div>

        <div className="xl:col-span-6 rounded-xl bg-white border border-[#dbe6f1] p-4 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2 mb-3">
              <h3 className="text-sm font-bold text-[#0b1b2e]">{t('manualAiTester')}</h3>
              <button
                type="button"
                onClick={() => onRunInferenceOnVitals(manual, 'Manual Test Input')}
                className="px-3 py-1.5 rounded-lg bg-[#0d9488] text-white text-xs font-semibold hover:bg-[#0f766e] whitespace-nowrap"
              >
                {t('testSample')}
              </button>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              {[
                { k: 'heartRate' as const, label: t('heartRate'), unit: 'BPM', min: 40, max: 180, step: 1 },
                { k: 'temperature' as const, label: t('temperature'), unit: '°C', min: 34, max: 41, step: 0.1 },
                { k: 'systolicBp' as const, label: t('systolicBp'), unit: 'mmHg', min: 80, max: 200, step: 1 },
                { k: 'diastolicBp' as const, label: t('diastolicBp'), unit: 'mmHg', min: 50, max: 120, step: 1 },
                { k: 'activity' as const, label: t('activity'), unit: '/100', min: 0, max: 100, step: 1 },
              ].map((f) => (
                <label key={f.k} className="block rounded-lg border border-[#e2edf5] bg-[#f8fbfe] p-2.5">
                  <span className="text-[11px] text-slate-500">{f.label}</span>
                  <div className="mt-1 flex items-center gap-1">
                    <input
                      type="number"
                      min={f.min}
                      max={f.max}
                      step={f.step}
                      value={manual[f.k]}
                      onChange={(e) => setManual({ ...manual, [f.k]: Number(e.target.value) })}
                      className="w-full font-mono tabular-nums font-bold text-[#0b1b2e] bg-transparent outline-none ltr-nums text-start"
                    />
                    <span className="text-[10px] text-slate-400 shrink-0">{f.unit}</span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {latestInference && (
            <div className="mt-4 pt-3 border-t border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-slate-500">
                  {t('latestInferenceLabel')} (
                  {latestInference.source === 'Live Sensor Stream' ? t('sourceLive') : t('sourceManual')})
                </span>
                <span
                  className={`font-mono font-bold ${
                    latestInference.classification === 'Critical'
                      ? 'text-rose-600'
                      : latestInference.classification === 'Warning'
                        ? 'text-amber-600'
                        : 'text-teal-700'
                  }`}
                >
                  {translateStatus(latestInference.classification)} · {latestInference.confidence}% {t('confidenceWord')}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                {latestInference.recommendation}
              </p>
              <div className="mt-2 text-[11px] text-slate-500">
                {t('factorsLabel')}: {latestInference.riskFactors.join(' · ')}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
