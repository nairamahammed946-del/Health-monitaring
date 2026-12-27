/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FileText, Menu, CheckCircle2, AlertTriangle, X, Globe } from 'lucide-react';
import {
  AlertItem,
  AlertThresholds,
  CleanedDatasetRow,
  DeploymentState,
  HardwareComponentId,
  InferenceResult,
  PatientSessionRecord,
  PreprocessingSummary,
  RawDatasetRow,
  ScenarioMode,
  TrainedModel,
  ViewId,
  VitalReading,
  WorkflowStatus,
} from './types/health';
import {
  createInitialPatientHistory,
  formatClockTime,
  generateInitialReadings,
  generateRawHealthDataset,
  generateSimulatedReading,
} from './engine/simulationData';
import {
  evaluateModel,
  runInference,
  runPreprocessingPipeline,
  trainNeuralNetwork,
} from './engine/mlEngine';
import { SidebarNav } from './components/SidebarNav';
import { ReportModal } from './components/ReportModal';
import { MainDashboardView } from './views/MainDashboardView';
import { VirtualDeviceView } from './views/VirtualDeviceView';
import { LiveMonitoringView } from './views/LiveMonitoringView';
import { DataPreprocessingView } from './views/DataPreprocessingView';
import { AiAnalysisView } from './views/AiAnalysisView';
import { ModelEvaluationView } from './views/ModelEvaluationView';
import { VirtualDeploymentView } from './views/VirtualDeploymentView';
import { PatientHistoryView } from './views/PatientHistoryView';
import { AlertsCenterView } from './views/AlertsCenterView';
import { useLanguage } from './i18n/LanguageContext';
import { TranslationKey } from './i18n/translations';

const HISTORY_STORAGE_KEY = 'vitalsense_iot_history_v1';
const ALERTS_STORAGE_KEY = 'vitalsense_iot_alerts_v1';

interface ToastNotice {
  id: string;
  title: string;
  message: string;
  tone: 'info' | 'warning' | 'success';
}

const VIEW_TITLE_KEYS: Record<ViewId, TranslationKey> = {
  dashboard: 'nav_dashboard',
  device: 'nav_device',
  monitoring: 'nav_monitoring',
  preprocessing: 'nav_preprocessing',
  ai: 'nav_ai',
  evaluation: 'nav_evaluation',
  deployment: 'nav_deployment',
  history: 'nav_history',
  alerts: 'nav_alerts',
};

export default function App() {
  const { t, lang, isRtl, setLang, translateStatus, translateScenario } = useLanguage();

  const [activeView, setActiveView] = useState<ViewId>('dashboard');
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const [selectedHardware, setSelectedHardware] = useState<HardwareComponentId>('raspberry_pi');

  // Virtual IoT device state
  const [isPowered, setIsPowered] = useState(true);
  const [scenario, setScenario] = useState<ScenarioMode>('normal');
  const [packetCount, setPacketCount] = useState(42);
  const [readings, setReadings] = useState<VitalReading[]>(() =>
    generateInitialReadings('normal', 20)
  );
  const [customVitals, setCustomVitals] = useState({
    heartRate: 88,
    temperature: 37.2,
    systolicBp: 126,
    diastolicBp: 82,
    activity: 35,
  });

  // Preprocessing & Dataset state
  const [rawDataset, setRawDataset] = useState<RawDatasetRow[]>(() =>
    generateRawHealthDataset(240, 2026)
  );
  const [imputationMethod, setImputationMethod] = useState<'mean' | 'median'>('median');
  const [outlierMethod, setOutlierMethod] = useState<'zscore' | 'iqr'>('zscore');
  const [outlierThreshold, setOutlierThreshold] = useState(2.4);

  const initialPrep = useMemo(
    () =>
      runPreprocessingPipeline(generateRawHealthDataset(240, 2026), {
        imputationMethod: 'median',
        outlierMethod: 'zscore',
        threshold: 2.4,
      }),
    []
  );

  const [cleanedRows, setCleanedRows] = useState<CleanedDatasetRow[]>(initialPrep.cleaned);
  const [prepSummary, setPrepSummary] = useState<PreprocessingSummary | null>(initialPrep.summary);
  const [isCollectingDataset, setIsCollectingDataset] = useState(false);

  // Trained TensorFlow-simulated Neural Network
  const initialModel = useMemo(
    () =>
      trainNeuralNetwork(initialPrep.cleaned, initialPrep.summary.featureBounds, {
        hiddenUnits: [8, 6],
        learningRate: 0.06,
        epochs: 35,
      }),
    [initialPrep]
  );

  const [model, setModel] = useState<TrainedModel | null>(initialModel);
  const [isTraining, setIsTraining] = useState(false);
  const [evalThreshold, setEvalThreshold] = useState(0.5);
  const [latestInference, setLatestInference] = useState<InferenceResult | null>(null);

  // Deployment state
  const [deployment, setDeployment] = useState<DeploymentState>({
    isDeployed: true,
    modelId: initialModel.id,
    deployedAt: Date.now(),
    quantization: 'INT8',
    threshold: 0.5,
    edgeLatencyMs: 14.2,
    memoryKb: 42,
    powerMode: 'balanced',
    targetDevice: 'Virtual Raspberry Pi 4B',
    otaPacketsSent: 24,
  });
  const [isDeploying, setIsDeploying] = useState(false);
  const [deployProgress, setDeployProgress] = useState(100);

  // Workflow completion tracker preserving the 5 project steps
  const [workflow, setWorkflow] = useState<WorkflowStatus>({
    collectData: true,
    preprocessData: true,
    buildModel: true,
    evaluateModel: false,
    deployModel: true,
  });

  // Alert thresholds & persisted history/alerts
  const [thresholds, setThresholds] = useState<AlertThresholds>({
    hrHigh: 110,
    hrLow: 55,
    tempHigh: 38.2,
    tempLow: 35.4,
    sysBpHigh: 145,
    diaBpHigh: 92,
    aiProbHigh: 0.7,
  });

  const [patientHistory, setPatientHistory] = useState<PatientSessionRecord[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return createInitialPatientHistory();
  });

  const [alerts, setAlerts] = useState<AlertItem[]>(() => {
    try {
      const saved = localStorage.getItem(ALERTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [
      {
        id: 'init-alert-1',
        timestamp: Date.now() - 1000 * 60 * 18,
        timeLabel: formatClockTime(Date.now() - 1000 * 60 * 18),
        severity: 'warning',
        title: t('initAlertTitle'),
        message: t('initAlertMsg'),
        metric: t('initAlertMetric'),
        value: t('nominalBaseline'),
        acknowledged: true,
      },
    ];
  });

  const [toasts, setToasts] = useState<ToastNotice[]>([]);

  // Localize inference risk factors & recommendation dynamically on render
  const localizedInference = useMemo<InferenceResult | null>(() => {
    if (!latestInference) return null;
    const v = latestInference.vitals;
    const riskFactors: string[] = [];
    if (v.heartRate > 105) riskFactors.push(t('rfElevatedHr', { v: v.heartRate }));
    else if (v.heartRate < 56) riskFactors.push(t('rfLowHr', { v: v.heartRate }));
    if (v.temperature >= 38.0) riskFactors.push(t('rfHighTemp', { v: v.temperature.toFixed(1) }));
    else if (v.temperature <= 35.5) riskFactors.push(t('rfLowTemp', { v: v.temperature.toFixed(1) }));
    if (v.systolicBp >= 140 || v.diastolicBp >= 90)
      riskFactors.push(t('rfHighBp', { s: v.systolicBp, d: v.diastolicBp }));
    else if (v.systolicBp <= 95) riskFactors.push(t('rfLowBp', { s: v.systolicBp }));

    const recommendation =
      latestInference.classification === 'Critical'
        ? t('recCritical')
        : latestInference.classification === 'Warning'
          ? t('recWarning')
          : t('recNormal');

    return {
      ...latestInference,
      riskFactors: riskFactors.length ? riskFactors : [t('rfAllNominal')],
      recommendation,
    };
  }, [latestInference, t]);

  const pushToast = useCallback((title: string, message: string, tone: ToastNotice['tone'] = 'info') => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [{ id, title, message, tone }, ...prev.slice(0, 2)]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3800);
  }, []);

  // Persist history & alerts in localStorage
  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(patientHistory.slice(0, 40)));
    } catch {
      // ignore quota errors
    }
  }, [patientHistory]);

  useEffect(() => {
    try {
      localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(alerts.slice(0, 50)));
    } catch {
      // ignore quota errors
    }
  }, [alerts]);

  // Mark Step 4 completed once user visits Model Evaluation
  useEffect(() => {
    if (activeView === 'evaluation' && model && !workflow.evaluateModel) {
      setWorkflow((w) => ({ ...w, evaluateModel: true }));
    }
  }, [activeView, model, workflow.evaluateModel]);

  const latestReading = readings[readings.length - 1];
  const tickRef = useRef(21);
  const lastAlertRef = useRef(0);

  // Keep refs to translation functions for interval callbacks
  const tRef = useRef(t);
  tRef.current = t;

  // Real-time simulated telemetry loop
  useEffect(() => {
    if (!isPowered) return;

    const timer = window.setInterval(() => {
      tickRef.current += 1;
      const next = generateSimulatedReading(scenario, tickRef.current, customVitals);
      setReadings((prev) => [...prev.slice(-27), next]);
      setPacketCount((c) => c + 1);

      if (model) {
        const res = runInference(
          model,
          {
            heartRate: next.heartRate,
            temperature: next.temperature,
            systolicBp: next.systolicBp,
            diastolicBp: next.diastolicBp,
            activity: next.activity,
          },
          deployment.threshold,
          'Live Sensor Stream'
        );
        setLatestInference(res);

        const now = Date.now();
        const breachedHr = next.heartRate >= thresholds.hrHigh || next.heartRate <= thresholds.hrLow;
        const breachedTemp = next.temperature >= thresholds.tempHigh || next.temperature <= thresholds.tempLow;
        const breachedBp = next.systolicBp >= thresholds.sysBpHigh;
        const breachedAi = res.probability >= thresholds.aiProbHigh;

        if ((breachedHr || breachedTemp || breachedBp || breachedAi) && now - lastAlertRef.current > 8500) {
          lastAlertRef.current = now;
          const tr = tRef.current;
          const isCritical = res.classification === 'Critical' || breachedTemp || next.heartRate > 125;
          const title = breachedTemp
            ? tr('alertElevatedTemp')
            : breachedHr
              ? next.heartRate > 100
                ? tr('alertElevatedHr')
                : tr('alertLowHr')
              : tr('alertTfAnomaly');
          const metric = breachedTemp ? tr('temperature') : breachedHr ? tr('heartRate') : tr('tfAnalysis');
          const value = breachedTemp
            ? `${next.temperature.toFixed(1)} °C`
            : breachedHr
              ? `${next.heartRate} BPM`
              : `${(res.probability * 100).toFixed(0)}%`;

          const alert: AlertItem = {
            id: `al-${now}`,
            timestamp: now,
            timeLabel: formatClockTime(now),
            severity: isCritical ? 'critical' : 'warning',
            title,
            message: `${tr('demoData')} · ${metric}: ${value}`,
            metric,
            value,
            acknowledged: false,
          };
          setAlerts((prev) => [alert, ...prev.slice(0, 39)]);
        }
      }
    }, 1600);

    return () => window.clearInterval(timer);
  }, [isPowered, scenario, customVitals, model, deployment.threshold, thresholds]);

  useEffect(() => {
    if (model && !latestInference && latestReading) {
      setLatestInference(
        runInference(
          model,
          {
            heartRate: latestReading.heartRate,
            temperature: latestReading.temperature,
            systolicBp: latestReading.systolicBp,
            diastolicBp: latestReading.diastolicBp,
            activity: latestReading.activity,
          },
          deployment.threshold,
          'Live Sensor Stream'
        )
      );
    }
  }, [model, latestInference, latestReading, deployment.threshold]);

  const evaluation = useMemo(
    () => (model ? evaluateModel(model, evalThreshold) : null),
    [model, evalThreshold]
  );

  const unacknowledgedAlerts = alerts.filter((a) => !a.acknowledged).length;

  // Interactive Handlers
  const handleStartDevice = useCallback(() => {
    setIsPowered(true);
    pushToast(t('toastStartedTitle'), t('toastStartedMsg'), 'success');
  }, [pushToast, t]);

  const handleStopDevice = useCallback(() => {
    setIsPowered(false);
    pushToast(t('toastStoppedTitle'), t('toastStoppedMsg'), 'info');
  }, [pushToast, t]);

  const handleSetScenario = useCallback(
    (nextScenario: ScenarioMode) => {
      setScenario(nextScenario);
      const immediate = generateSimulatedReading(nextScenario, tickRef.current + 1, customVitals);
      tickRef.current += 1;
      setReadings((prev) => [...prev.slice(-27), immediate]);
      if (!isPowered) setIsPowered(true);

      if (model) {
        const res = runInference(
          model,
          {
            heartRate: immediate.heartRate,
            temperature: immediate.temperature,
            systolicBp: immediate.systolicBp,
            diastolicBp: immediate.diastolicBp,
            activity: immediate.activity,
          },
          deployment.threshold,
          'Live Sensor Stream'
        );
        setLatestInference(res);
      }

      if (nextScenario === 'abnormal' || nextScenario === 'fever' || nextScenario === 'tachycardia') {
        pushToast(t('toastAbnormalTitle'), t('toastAbnormalMsg'), 'warning');
      } else {
        pushToast(
          t('toastScenarioTitle'),
          t('toastScenarioMsg', { scenario: translateScenario(nextScenario) }),
          'info'
        );
      }
    },
    [customVitals, deployment.threshold, isPowered, model, pushToast, t, translateScenario]
  );

  const handleRunAiAnalysis = useCallback(() => {
    if (!model) {
      pushToast(t('toastNoModelTitle'), t('toastNoModelMsg'), 'warning');
      return;
    }
    const res = runInference(
      model,
      {
        heartRate: latestReading.heartRate,
        temperature: latestReading.temperature,
        systolicBp: latestReading.systolicBp,
        diastolicBp: latestReading.diastolicBp,
        activity: latestReading.activity,
      },
      deployment.threshold,
      'Live Sensor Stream'
    );
    setLatestInference(res);
    pushToast(
      t('toastAiResultTitle', { cls: translateStatus(res.classification) }),
      t('toastAiResultMsg', {
        prob: (res.probability * 100).toFixed(1),
        conf: res.confidence,
      }),
      res.classification === 'Critical' ? 'warning' : 'success'
    );
  }, [model, latestReading, deployment.threshold, pushToast, t, translateStatus]);

  const handleStartCollection = useCallback(() => {
    setIsCollectingDataset(true);
    pushToast(t('toastCollectingTitle'), t('toastCollectingMsg'), 'info');
    window.setTimeout(() => {
      const nextSeed = 2026 + Math.floor(Math.random() * 900);
      const batch = generateRawHealthDataset(260, nextSeed);
      const liveRows: RawDatasetRow[] = readings.slice(-6).map((r, i) => ({
        rowId: i + 1,
        patientCode: 'LIVE-SIM',
        heartRate: r.heartRate,
        temperature: r.temperature,
        systolicBp: r.systolicBp,
        diastolicBp: r.diastolicBp,
        activity: r.activity,
        label: r.heartRate > 105 || r.temperature > 38.0 || r.systolicBp > 140 ? 1 : 0,
        status: 'valid',
        issueNote: 'Captured from live stream',
      }));
      setRawDataset([
        ...liveRows,
        ...batch.map((b, idx) => ({ ...b, rowId: idx + liveRows.length + 1 })),
      ]);
      setIsCollectingDataset(false);
      setWorkflow((w) => ({ ...w, collectData: true }));
      pushToast(
        tRef.current('toastCollectedTitle'),
        tRef.current('toastCollectedMsg', { count: batch.length + liveRows.length }),
        'success'
      );
    }, 650);
  }, [pushToast, readings, t]);

  const handleRunPreprocessing = useCallback(() => {
    const result = runPreprocessingPipeline(rawDataset, {
      imputationMethod,
      outlierMethod,
      threshold: outlierThreshold,
    });
    setCleanedRows(result.cleaned);
    setPrepSummary(result.summary);
    setWorkflow((w) => ({ ...w, preprocessData: true }));
    pushToast(
      t('toastPrepTitle'),
      t('toastPrepMsg', {
        missing: result.summary.missingCount,
        outliers: result.summary.outliersRemoved,
      }),
      'success'
    );
  }, [rawDataset, imputationMethod, outlierMethod, outlierThreshold, pushToast, t]);

  const handleTrainModel = useCallback(
    (config: { hiddenUnits: [number, number]; learningRate: number; epochs: number }) => {
      if (cleanedRows.length === 0 || !prepSummary) {
        pushToast(t('toastPrepFirstTitle'), t('toastPrepFirstMsg'), 'warning');
        return;
      }
      setIsTraining(true);
      window.setTimeout(() => {
        const trained = trainNeuralNetwork(cleanedRows, prepSummary.featureBounds, config);
        setModel(trained);
        setIsTraining(false);
        setWorkflow((w) => ({ ...w, buildModel: true, evaluateModel: false }));
        const finalAcc = trained.history[trained.history.length - 1]?.valAccuracy ?? 0;
        pushToast(
          tRef.current('toastTrainedTitle'),
          tRef.current('toastTrainedMsg', { name: trained.name, acc: finalAcc }),
          'success'
        );
      }, 420);
    },
    [cleanedRows, prepSummary, pushToast, t]
  );

  const handleRunInferenceOnVitals = useCallback(
    (
      vitals: {
        heartRate: number;
        temperature: number;
        systolicBp: number;
        diastolicBp: number;
        activity: number;
      },
      source: InferenceResult['source']
    ) => {
      if (!model) return;
      const res = runInference(model, vitals, deployment.threshold, source);
      setLatestInference(res);
      pushToast(
        t('toastAnalysisTitle', { cls: translateStatus(res.classification) }),
        t('toastAnalysisMsg', {
          prob: (res.probability * 100).toFixed(1),
          source: source === 'Live Sensor Stream' ? t('sourceLive') : t('sourceManual'),
        }),
        res.classification === 'Critical' ? 'warning' : 'success'
      );
    },
    [model, deployment.threshold, pushToast, t, translateStatus]
  );

  const handleDeployModel = useCallback(
    (quantization: 'FP32' | 'INT8', powerMode: DeploymentState['powerMode']) => {
      if (!model) return;
      setIsDeploying(true);
      setDeployProgress(18);
      window.setTimeout(() => setDeployProgress(52), 320);
      window.setTimeout(() => setDeployProgress(82), 680);
      window.setTimeout(() => {
        setDeployProgress(100);
        setIsDeploying(false);
        setDeployment({
          isDeployed: true,
          modelId: model.id,
          deployedAt: Date.now(),
          quantization,
          threshold: evalThreshold,
          edgeLatencyMs: quantization === 'INT8' ? 14.2 : 28.6,
          memoryKb: quantization === 'INT8' ? 42 : 118,
          powerMode,
          targetDevice: 'Virtual Raspberry Pi 4B',
          otaPacketsSent: deployment.otaPacketsSent + 18,
        });
        setWorkflow((w) => ({ ...w, deployModel: true }));
        pushToast(
          tRef.current('toastDeployedTitle'),
          tRef.current('toastDeployedMsg', { name: model.name, quant: quantization }),
          'success'
        );
      }, 1050);
    },
    [model, evalThreshold, deployment.otaPacketsSent, pushToast]
  );

  const handleSaveSnapshot = useCallback(() => {
    const recent = readings.slice(-6);
    const avgHr = Math.round(recent.reduce((a, r) => a + r.heartRate, 0) / Math.max(1, recent.length));
    const avgTemp = Number((recent.reduce((a, r) => a + r.temperature, 0) / Math.max(1, recent.length)).toFixed(1));
    const avgSys = Math.round(recent.reduce((a, r) => a + r.systolicBp, 0) / Math.max(1, recent.length));
    const avgDia = Math.round(recent.reduce((a, r) => a + r.diastolicBp, 0) / Math.max(1, recent.length));
    const avgSpo2 = Number((recent.reduce((a, r) => a + r.spo2, 0) / Math.max(1, recent.length)).toFixed(1));
    const prob = Math.round((latestInference?.probability ?? 0.12) * 100);
    const outcome = latestInference?.classification ?? 'Normal';

    const newRec: PatientSessionRecord = {
      id: `sess-${Date.now()}`,
      patientCode: `DEMO-${String(Math.floor(100 + Math.random() * 899))}`,
      label: t('liveCaptureLabel', { scenario: translateScenario(scenario) }),
      dateLabel: `${t('todayPrefix')} · ${formatClockTime(Date.now()).slice(0, 5)}`,
      timestamp: Date.now(),
      scenario,
      avgHeartRate: avgHr,
      avgTemp,
      avgSysBp: avgSys,
      avgDiaBp: avgDia,
      avgSpo2,
      aiAnomalyScore: prob,
      outcome,
      durationMinutes: 2,
      notes: t('liveCaptureNotes'),
      samples: recent.map((r, idx) => ({
        step: `T${idx + 1}`,
        hr: r.heartRate,
        temp: r.temperature,
        sys: r.systolicBp,
      })),
    };
    setPatientHistory((prev) => [newRec, ...prev]);
    pushToast(t('toastSavedTitle'), t('toastSavedMsg', { code: newRec.patientCode }), 'success');
  }, [readings, latestInference, scenario, pushToast, t, translateScenario]);

  const handleSimulateAlert = useCallback(() => {
    const now = Date.now();
    const alert: AlertItem = {
      id: `sim-al-${now}`,
      timestamp: now,
      timeLabel: formatClockTime(now),
      severity: 'critical',
      title: t('alertSimCritTitle'),
      message: t('alertSimCritMsg'),
      metric: t('alertHrAiMetric'),
      value: '134 BPM · 88%',
      acknowledged: false,
    };
    setAlerts((prev) => [alert, ...prev]);
    pushToast(t('toastTestAlertTitle'), t('toastTestAlertMsg'), 'warning');
  }, [pushToast, t]);

  return (
    <div dir={isRtl ? 'rtl' : 'ltr'} className="min-h-screen flex bg-clinical-canvas text-[#0b1b2e]">
      <SidebarNav
        activeView={activeView}
        onSelectView={setActiveView}
        unacknowledgedAlerts={unacknowledgedAlerts}
        workflow={workflow}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Clean One-Row Top Bar with Language Switcher */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 backdrop-blur-sm border-b border-[#dbe6f1] px-4 lg:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label={t('openMenu')}
              className="lg:hidden p-2 -ms-1 rounded-lg text-slate-600 hover:bg-slate-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-base font-bold tracking-tight text-[#0b1b2e] truncate">
                {t(VIEW_TITLE_KEYS[activeView])}
              </h1>
              <p className="text-[11px] text-slate-500 truncate hidden sm:block">
                {t('projectSubtitle')}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            {/* Bilingual Language Switcher */}
            <div
              className="hidden sm:flex items-center gap-1 p-1 rounded-lg bg-[#eef4f9] border border-[#dbe6f1]"
              role="group"
              aria-label="Language switcher"
            >
              <Globe className="w-3.5 h-3.5 text-slate-500 ms-1.5 me-0.5 shrink-0" />
              <button
                type="button"
                onClick={() => setLang('en')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  lang === 'en'
                    ? 'bg-white text-[#071426] shadow-xs'
                    : 'text-slate-600 hover:text-[#071426]'
                }`}
              >
                English 🇬🇧
              </button>
              <button
                type="button"
                onClick={() => setLang('ar')}
                className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  lang === 'ar'
                    ? 'bg-white text-[#071426] shadow-xs'
                    : 'text-slate-600 hover:text-[#071426]'
                }`}
              >
                العربية 🇪🇬
              </button>
            </div>

            <button
              type="button"
              onClick={() => setReportOpen(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#071426] text-white text-xs font-semibold hover:bg-[#0e2442] transition-colors whitespace-nowrap shrink-0"
            >
              <FileText className="w-3.5 h-3.5 text-cyan-300" />
              {t('generateReport')}
            </button>
          </div>
        </header>

        {/* Active Page Content */}
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          {activeView === 'dashboard' && (
            <MainDashboardView
              isPowered={isPowered}
              scenario={scenario}
              readings={readings}
              latestReading={latestReading}
              latestInference={localizedInference}
              alerts={alerts}
              isModelDeployed={deployment.isDeployed}
              packetCount={packetCount}
              workflow={workflow}
              onStartDevice={handleStartDevice}
              onStopDevice={handleStopDevice}
              onSetScenario={handleSetScenario}
              onRunAiAnalysis={handleRunAiAnalysis}
              onNavigate={setActiveView}
              onInspectComponent={setSelectedHardware}
            />
          )}

          {activeView === 'device' && (
            <VirtualDeviceView
              isPowered={isPowered}
              reading={latestReading}
              aiStatus={localizedInference?.classification ?? 'Normal'}
              isModelDeployed={deployment.isDeployed}
              selectedComponent={selectedHardware}
              onSelectComponent={setSelectedHardware}
              onStartDevice={handleStartDevice}
              onStopDevice={handleStopDevice}
            />
          )}

          {activeView === 'monitoring' && (
            <LiveMonitoringView
              isPowered={isPowered}
              scenario={scenario}
              readings={readings}
              latestReading={latestReading}
              customVitals={customVitals}
              isCollectingDataset={isCollectingDataset}
              collectedSamplesCount={rawDataset.length}
              onStartDevice={handleStartDevice}
              onStopDevice={handleStopDevice}
              onSetScenario={handleSetScenario}
              onUpdateCustomVitals={setCustomVitals}
              onStartCollection={handleStartCollection}
              onSaveSnapshot={handleSaveSnapshot}
            />
          )}

          {activeView === 'preprocessing' && (
            <DataPreprocessingView
              rawRows={rawDataset}
              cleanedRows={cleanedRows}
              summary={prepSummary}
              imputationMethod={imputationMethod}
              outlierMethod={outlierMethod}
              threshold={outlierThreshold}
              onChangeImputation={setImputationMethod}
              onChangeOutlierMethod={setOutlierMethod}
              onChangeThreshold={setOutlierThreshold}
              onStartCollection={handleStartCollection}
              onRunPreprocessing={handleRunPreprocessing}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'ai' && (
            <AiAnalysisView
              model={model}
              latestReading={latestReading}
              latestInference={localizedInference}
              isTraining={isTraining}
              onTrainModel={handleTrainModel}
              onRunInferenceOnVitals={handleRunInferenceOnVitals}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'evaluation' && (
            <ModelEvaluationView
              model={model}
              evaluation={evaluation}
              threshold={evalThreshold}
              onChangeThreshold={setEvalThreshold}
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'deployment' && (
            <VirtualDeploymentView
              model={model}
              deployment={deployment}
              latestReading={latestReading}
              isPowered={isPowered}
              isDeploying={isDeploying}
              deployProgress={deployProgress}
              onDeployModel={handleDeployModel}
              onUpdatePowerMode={(mode) =>
                setDeployment((d) => ({ ...d, powerMode: mode }))
              }
              onNavigate={setActiveView}
            />
          )}

          {activeView === 'history' && (
            <PatientHistoryView
              records={patientHistory}
              onSaveSnapshot={handleSaveSnapshot}
              onDeleteRecord={(id) =>
                setPatientHistory((prev) => prev.filter((r) => r.id !== id))
              }
            />
          )}

          {activeView === 'alerts' && (
            <AlertsCenterView
              alerts={alerts}
              thresholds={thresholds}
              onAcknowledge={(id) =>
                setAlerts((prev) =>
                  prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a))
                )
              }
              onAcknowledgeAll={() =>
                setAlerts((prev) => prev.map((a) => ({ ...a, acknowledged: true })))
              }
              onClearResolved={() =>
                setAlerts((prev) => prev.filter((a) => !a.acknowledged))
              }
              onUpdateThresholds={setThresholds}
              onSimulateAlert={handleSimulateAlert}
            />
          )}
        </main>
      </div>

      {/* Report Modal */}
      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        isPowered={isPowered}
        readings={readings}
        latestReading={latestReading}
        preprocessingSummary={prepSummary}
        model={model}
        evaluation={evaluation}
        latestInference={localizedInference}
        deployment={deployment}
        alerts={alerts}
        workflow={workflow}
      />

      {/* Live Toast Notifications */}
      {toasts.length > 0 && (
        <div
          className={`no-print fixed bottom-4 z-50 flex flex-col gap-2 w-80 max-w-[calc(100vw-2rem)] ${
            isRtl ? 'left-4' : 'right-4'
          }`}
        >
          {toasts.map((toast) => (
            <div
              key={toast.id}
              className="flex items-start gap-2.5 rounded-lg bg-[#071426] border border-cyan-500/30 text-white px-3.5 py-3 shadow-lg"
            >
              {toast.tone === 'warning' ? (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              ) : (
                <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0 mt-0.5" />
              )}
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold">{toast.title}</div>
                <div className="text-[11px] text-slate-300 mt-0.5 leading-snug">{toast.message}</div>
              </div>
              <button
                type="button"
                aria-label={t('dismissNotice')}
                onClick={() => setToasts((prev) => prev.filter((item) => item.id !== toast.id))}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
