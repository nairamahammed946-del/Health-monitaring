export type ViewId =
  | 'dashboard'
  | 'device'
  | 'monitoring'
  | 'preprocessing'
  | 'ai'
  | 'evaluation'
  | 'deployment'
  | 'history'
  | 'alerts';

export type ScenarioMode =
  | 'normal'
  | 'abnormal'
  | 'fever'
  | 'tachycardia'
  | 'hypothermia'
  | 'custom';

export type HardwareComponentId =
  | 'raspberry_pi'
  | 'heart_sensor'
  | 'temp_sensor'
  | 'bp_module'
  | 'lcd'
  | 'bluetooth'
  | 'wifi'
  | 'potentiometer';

export interface VitalReading {
  id: string;
  timestamp: number;
  timeLabel: string;
  heartRate: number; // BPM
  temperature: number; // °C
  systolicBp: number; // mmHg
  diastolicBp: number; // mmHg
  activity: number; // 0-100 index
  spo2: number; // %
  scenario: ScenarioMode;
}

export interface RawDatasetRow {
  rowId: number;
  patientCode: string;
  heartRate: number | null;
  temperature: number | null;
  systolicBp: number | null;
  diastolicBp: number | null;
  activity: number | null;
  label: 0 | 1; // 0 = Normal, 1 = Anomaly
  status: 'valid' | 'missing' | 'outlier';
  issueNote: string;
}

export interface CleanedDatasetRow {
  rowId: number;
  patientCode: string;
  heartRate: number;
  temperature: number;
  systolicBp: number;
  diastolicBp: number;
  activity: number;
  hrNorm: number;
  tempNorm: number;
  sysNorm: number;
  diaNorm: number;
  actNorm: number;
  label: 0 | 1;
  split: 'train' | 'test';
  wasImputed: boolean;
}

export interface PreprocessingSummary {
  totalRaw: number;
  missingCount: number;
  outliersRemoved: number;
  retainedRows: number;
  trainCount: number;
  testCount: number;
  imputationMethod: 'mean' | 'median';
  outlierMethod: 'zscore' | 'iqr';
  threshold: number;
  featureBounds: {
    heartRate: [number, number];
    temperature: [number, number];
    systolicBp: [number, number];
    diastolicBp: [number, number];
    activity: [number, number];
  };
}

export interface EpochPoint {
  epoch: number;
  loss: number;
  valLoss: number;
  accuracy: number;
  valAccuracy: number;
}

export interface TrainedModel {
  id: string;
  name: string;
  trainedAt: number;
  hiddenUnits: [number, number];
  learningRate: number;
  epochs: number;
  w1: number[][];
  b1: number[];
  w2: number[][];
  b2: number[];
  w3: number[];
  b3: number;
  history: EpochPoint[];
  testPredictions: Array<{
    rowId: number;
    patientCode: string;
    actual: 0 | 1;
    probability: number;
  }>;
  featureBounds: PreprocessingSummary['featureBounds'];
}

export interface EvaluationMetrics {
  threshold: number;
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  auc: number;
  tp: number;
  fp: number;
  tn: number;
  fn: number;
  rocPoints: Array<{ fpr: number; tpr: number; threshold: number }>;
}

export interface InferenceResult {
  timestamp: number;
  probability: number; // 0-1 anomaly probability
  classification: 'Normal' | 'Warning' | 'Critical';
  confidence: number;
  riskFactors: string[];
  recommendation: string;
  activations: {
    input: number[];
    hidden1: number[];
    hidden2: number[];
    output: number;
  };
  source: 'Live Sensor Stream' | 'Manual Test Input';
  vitals: {
    heartRate: number;
    temperature: number;
    systolicBp: number;
    diastolicBp: number;
    activity: number;
  };
}

export interface DeploymentState {
  isDeployed: boolean;
  modelId: string | null;
  deployedAt: number | null;
  quantization: 'FP32' | 'INT8';
  threshold: number;
  edgeLatencyMs: number;
  memoryKb: number;
  powerMode: 'balanced' | 'performance' | 'low-power';
  targetDevice: string;
  otaPacketsSent: number;
}

export interface AlertItem {
  id: string;
  timestamp: number;
  timeLabel: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  message: string;
  metric: string;
  value: string;
  acknowledged: boolean;
}

export interface AlertThresholds {
  hrHigh: number;
  hrLow: number;
  tempHigh: number;
  tempLow: number;
  sysBpHigh: number;
  diaBpHigh: number;
  aiProbHigh: number;
}

export interface PatientSessionRecord {
  id: string;
  patientCode: string;
  label: string;
  dateLabel: string;
  timestamp: number;
  scenario: ScenarioMode;
  avgHeartRate: number;
  avgTemp: number;
  avgSysBp: number;
  avgDiaBp: number;
  avgSpo2: number;
  aiAnomalyScore: number; // 0-100
  outcome: 'Normal' | 'Warning' | 'Critical';
  durationMinutes: number;
  notes: string;
  samples: Array<{ step: string; hr: number; temp: number; sys: number }>;
}

export interface WorkflowStatus {
  collectData: boolean;
  preprocessData: boolean;
  buildModel: boolean;
  evaluateModel: boolean;
  deployModel: boolean;
}

export interface HardwareSpec {
  id: HardwareComponentId;
  name: string;
  shortName: string;
  model: string;
  category: string;
  description: string;
  pins: string[];
  protocol: string;
  operatingVoltage: string;
}
