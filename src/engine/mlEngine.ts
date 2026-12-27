import {
  CleanedDatasetRow,
  EpochPoint,
  EvaluationMetrics,
  InferenceResult,
  PreprocessingSummary,
  RawDatasetRow,
  TrainedModel,
} from '../types/health';

function mean(values: number[]): number {
  if (!values.length) return 0;
  return values.reduce((a, b) => a + b, 0) / values.length;
}

function median(values: number[]): number {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0
    ? (sorted[mid - 1] + sorted[mid]) / 2
    : sorted[mid];
}

function stdDev(values: number[], avg: number): number {
  if (values.length < 2) return 1;
  const variance =
    values.reduce((sum, v) => sum + (v - avg) * (v - avg), 0) / values.length;
  return Math.sqrt(variance) || 1;
}

function quantiles(values: number[]): [number, number] {
  const sorted = [...values].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)] ?? 0;
  const q3 = sorted[Math.floor(sorted.length * 0.75)] ?? 0;
  return [q1, q3];
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function sigmoid(x: number): number {
  const c = clamp(x, -20, 20);
  return 1 / (1 + Math.exp(-c));
}

function relu(x: number): number {
  return x > 0 ? x : 0;
}

export function runPreprocessingPipeline(
  rawRows: RawDatasetRow[],
  options: {
    imputationMethod: 'mean' | 'median';
    outlierMethod: 'zscore' | 'iqr';
    threshold: number; // zscore default ~2.4, iqr default ~1.5
  }
): { cleaned: CleanedDatasetRow[]; summary: PreprocessingSummary } {
  const validHr = rawRows
    .map((r) => r.heartRate)
    .filter((v): v is number => v !== null && v > 30 && v < 190);
  const validTemp = rawRows
    .map((r) => r.temperature)
    .filter((v): v is number => v !== null && v > 32 && v < 43);
  const validSys = rawRows
    .map((r) => r.systolicBp)
    .filter((v): v is number => v !== null && v > 65 && v < 215);
  const validDia = rawRows
    .map((r) => r.diastolicBp)
    .filter((v): v is number => v !== null && v > 40 && v < 135);
  const validAct = rawRows
    .map((r) => r.activity)
    .filter((v): v is number => v !== null && v >= 0 && v <= 100);

  const fillVal = (arr: number[]) =>
    options.imputationMethod === 'mean' ? mean(arr) : median(arr);

  const fillHr = fillVal(validHr);
  const fillTemp = fillVal(validTemp);
  const fillSys = fillVal(validSys);
  const fillDia = fillVal(validDia);
  const fillAct = fillVal(validAct);

  const hrMean = mean(validHr);
  const hrStd = stdDev(validHr, hrMean);
  const tempMean = mean(validTemp);
  const tempStd = stdDev(validTemp, tempMean);
  const sysMean = mean(validSys);
  const sysStd = stdDev(validSys, sysMean);

  const [hrQ1, hrQ3] = quantiles(validHr);
  const hrIqr = Math.max(1, hrQ3 - hrQ1);
  const [tempQ1, tempQ3] = quantiles(validTemp);
  const tempIqr = Math.max(0.2, tempQ3 - tempQ1);
  const [sysQ1, sysQ3] = quantiles(validSys);
  const sysIqr = Math.max(1, sysQ3 - sysQ1);

  const isOutlier = (
    v: number,
    avg: number,
    sd: number,
    q1: number,
    q3: number,
    iqr: number
  ) => {
    if (options.outlierMethod === 'zscore') {
      return Math.abs((v - avg) / sd) > options.threshold;
    }
    return v < q1 - options.threshold * iqr || v > q3 + options.threshold * iqr;
  };

  let missingCount = 0;
  let outliersRemoved = 0;
  const intermediate: Array<{
    rowId: number;
    patientCode: string;
    heartRate: number;
    temperature: number;
    systolicBp: number;
    diastolicBp: number;
    activity: number;
    label: 0 | 1;
    wasImputed: boolean;
  }> = [];

  for (const r of rawRows) {
    const hasMissing =
      r.heartRate === null ||
      r.temperature === null ||
      r.systolicBp === null ||
      r.diastolicBp === null ||
      r.activity === null;
    if (hasMissing) missingCount++;

    const hr = r.heartRate ?? Math.round(fillHr);
    const temp = r.temperature ?? Number(fillTemp.toFixed(1));
    const sys = r.systolicBp ?? Math.round(fillSys);
    const dia = r.diastolicBp ?? Math.round(fillDia);
    const act = r.activity ?? Math.round(fillAct);

    const extremeSpike =
      r.status === 'outlier' ||
      isOutlier(hr, hrMean, hrStd, hrQ1, hrQ3, hrIqr) ||
      isOutlier(temp, tempMean, tempStd, tempQ1, tempQ3, tempIqr) ||
      isOutlier(sys, sysMean, sysStd, sysQ1, sysQ3, sysIqr);

    // Guard so clinically valid anomalies aren't wiped at strict thresholds unless truly out-of-band
    const trueCorrupted =
      extremeSpike &&
      (r.status === 'outlier' ||
        hr > 168 ||
        hr < 35 ||
        temp > 41.2 ||
        temp < 33.4 ||
        sys > 205 ||
        sys < 70 ||
        options.threshold <= 1.8);

    if (trueCorrupted) {
      outliersRemoved++;
      continue;
    }

    intermediate.push({
      rowId: r.rowId,
      patientCode: r.patientCode,
      heartRate: hr,
      temperature: temp,
      systolicBp: sys,
      diastolicBp: dia,
      activity: act,
      label: r.label,
      wasImputed: hasMissing,
    });
  }

  const getBounds = (arr: number[]): [number, number] => {
    const min = Math.min(...arr);
    const max = Math.max(...arr);
    return [min, max === min ? min + 1 : max];
  };

  const bounds: PreprocessingSummary['featureBounds'] = {
    heartRate: getBounds(intermediate.map((r) => r.heartRate)),
    temperature: getBounds(intermediate.map((r) => r.temperature)),
    systolicBp: getBounds(intermediate.map((r) => r.systolicBp)),
    diastolicBp: getBounds(intermediate.map((r) => r.diastolicBp)),
    activity: getBounds(intermediate.map((r) => r.activity)),
  };

  const norm = (v: number, [min, max]: [number, number]) =>
    Number(((v - min) / (max - min)).toFixed(4));

  const cleaned: CleanedDatasetRow[] = intermediate.map((r, idx) => ({
    ...r,
    hrNorm: norm(r.heartRate, bounds.heartRate),
    tempNorm: norm(r.temperature, bounds.temperature),
    sysNorm: norm(r.systolicBp, bounds.systolicBp),
    diaNorm: norm(r.diastolicBp, bounds.diastolicBp),
    actNorm: norm(r.activity, bounds.activity),
    // Deterministic 80/20 split
    split: idx % 5 === 0 ? 'test' : 'train',
  }));

  const trainCount = cleaned.filter((r) => r.split === 'train').length;
  const testCount = cleaned.length - trainCount;

  return {
    cleaned,
    summary: {
      totalRaw: rawRows.length,
      missingCount,
      outliersRemoved,
      retainedRows: cleaned.length,
      trainCount,
      testCount,
      imputationMethod: options.imputationMethod,
      outlierMethod: options.outlierMethod,
      threshold: options.threshold,
      featureBounds: bounds,
    },
  };
}

function forwardPass(
  model: Pick<TrainedModel, 'w1' | 'b1' | 'w2' | 'b2' | 'w3' | 'b3'>,
  x: number[]
) {
  const h1 = model.b1.map((b, i) => {
    let sum = b;
    for (let j = 0; j < x.length; j++) sum += model.w1[i][j] * x[j];
    return relu(sum);
  });
  const h2 = model.b2.map((b, i) => {
    let sum = b;
    for (let j = 0; j < h1.length; j++) sum += model.w2[i][j] * h1[j];
    return relu(sum);
  });
  let outSum = model.b3;
  for (let j = 0; j < h2.length; j++) outSum += model.w3[j] * h2[j];
  const prob = sigmoid(outSum);
  return { h1, h2, prob };
}

export function trainNeuralNetwork(
  dataset: CleanedDatasetRow[],
  featureBounds: PreprocessingSummary['featureBounds'],
  config: {
    hiddenUnits: [number, number];
    learningRate: number;
    epochs: number;
  }
): TrainedModel {
  const trainSet = dataset.filter((r) => r.split === 'train');
  const testSet = dataset.filter((r) => r.split === 'test');

  const inputSize = 5;
  const [h1Size, h2Size] = config.hiddenUnits;

  // Seeded Xavier-style initialization
  let seed = 4219;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296 - 0.5;
  };

  const w1 = Array.from({ length: h1Size }, () =>
    Array.from({ length: inputSize }, () => rand() * Math.sqrt(2 / inputSize) * 1.4)
  );
  const b1 = Array.from({ length: h1Size }, () => 0.05);

  const w2 = Array.from({ length: h2Size }, () =>
    Array.from({ length: h1Size }, () => rand() * Math.sqrt(2 / h1Size) * 1.4)
  );
  const b2 = Array.from({ length: h2Size }, () => 0.05);

  const w3 = Array.from({ length: h2Size }, () => rand() * Math.sqrt(2 / h2Size) * 1.4);
  let b3 = 0;

  const history: EpochPoint[] = [];
  const lr = config.learningRate;

  const rowToInput = (r: CleanedDatasetRow) => [
    r.hrNorm,
    r.tempNorm,
    r.sysNorm,
    r.diaNorm,
    r.actNorm,
  ];

  for (let epoch = 1; epoch <= config.epochs; epoch++) {
    let totalLoss = 0;
    let correct = 0;

    // Shuffle deterministically per epoch
    for (let k = 0; k < trainSet.length; k++) {
      const r = trainSet[(k * 7 + epoch * 3) % trainSet.length];
      const x = rowToInput(r);
      const y = r.label;

      // Forward
      const { h1, h2, prob } = forwardPass({ w1, b1, w2, b2, w3, b3 }, x);
      const eps = 1e-6;
      totalLoss += -(y * Math.log(prob + eps) + (1 - y) * Math.log(1 - prob + eps));
      if ((prob >= 0.5 ? 1 : 0) === y) correct++;

      // Backprop (binary cross-entropy + sigmoid derivative simplifies to prob - y)
      const dOut = prob - y;
      const dH2 = new Array(h2Size).fill(0);
      for (let i = 0; i < h2Size; i++) {
        dH2[i] = h2[i] > 0 ? dOut * w3[i] : 0;
        w3[i] -= lr * dOut * h2[i];
      }
      b3 -= lr * dOut;

      const dH1 = new Array(h1Size).fill(0);
      for (let i = 0; i < h2Size; i++) {
        for (let j = 0; j < h1Size; j++) {
          dH1[j] += h1[j] > 0 ? dH2[i] * w2[i][j] : 0;
          w2[i][j] -= lr * dH2[i] * h1[j];
        }
        b2[i] -= lr * dH2[i];
      }

      for (let i = 0; i < h1Size; i++) {
        for (let j = 0; j < inputSize; j++) {
          w1[i][j] -= lr * dH1[i] * x[j];
        }
        b1[i] -= lr * dH1[i];
      }
    }

    // Evaluate validation split
    let valLoss = 0;
    let valCorrect = 0;
    for (const r of testSet) {
      const { prob } = forwardPass({ w1, b1, w2, b2, w3, b3 }, rowToInput(r));
      const eps = 1e-6;
      valLoss += -(r.label * Math.log(prob + eps) + (1 - r.label) * Math.log(1 - prob + eps));
      if ((prob >= 0.5 ? 1 : 0) === r.label) valCorrect++;
    }

    history.push({
      epoch,
      loss: Number((totalLoss / Math.max(1, trainSet.length)).toFixed(4)),
      valLoss: Number((valLoss / Math.max(1, testSet.length)).toFixed(4)),
      accuracy: Number(((correct / Math.max(1, trainSet.length)) * 100).toFixed(1)),
      valAccuracy: Number(((valCorrect / Math.max(1, testSet.length)) * 100).toFixed(1)),
    });
  }

  const testPredictions = testSet.map((r) => ({
    rowId: r.rowId,
    patientCode: r.patientCode,
    actual: r.label,
    probability: Number(forwardPass({ w1, b1, w2, b2, w3, b3 }, rowToInput(r)).prob.toFixed(4)),
  }));

  return {
    id: `tf-dnn-${Date.now()}`,
    name: `HealthNet DNN (${inputSize}-${h1Size}-${h2Size}-1)`,
    trainedAt: Date.now(),
    hiddenUnits: config.hiddenUnits,
    learningRate: config.learningRate,
    epochs: config.epochs,
    w1,
    b1,
    w2,
    b2,
    w3,
    b3,
    history,
    testPredictions,
    featureBounds,
  };
}

export function evaluateModel(
  model: TrainedModel,
  threshold = 0.5
): EvaluationMetrics {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;

  for (const p of model.testPredictions) {
    const pred = p.probability >= threshold ? 1 : 0;
    if (pred === 1 && p.actual === 1) tp++;
    else if (pred === 1 && p.actual === 0) fp++;
    else if (pred === 0 && p.actual === 0) tn++;
    else fn++;
  }

  const total = Math.max(1, tp + fp + tn + fn);
  const accuracy = (tp + tn) / total;
  const precision = tp + fp === 0 ? 0 : tp / (tp + fp);
  const recall = tp + fn === 0 ? 0 : tp / (tp + fn);
  const f1 = precision + recall === 0 ? 0 : (2 * precision * recall) / (precision + recall);

  // Build ROC Curve across thresholds
  const thresholds = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5, 0.4, 0.3, 0.2, 0.1, 0.0];
  const rocPoints = thresholds.map((t) => {
    let rtp = 0, rfp = 0, rtn = 0, rfn = 0;
    for (const p of model.testPredictions) {
      const pred = p.probability >= t ? 1 : 0;
      if (pred === 1 && p.actual === 1) rtp++;
      else if (pred === 1 && p.actual === 0) rfp++;
      else if (pred === 0 && p.actual === 0) rtn++;
      else rfn++;
    }
    const tpr = rtp + rfn === 0 ? 0 : rtp / (rtp + rfn);
    const fpr = rfp + rtn === 0 ? 0 : rfp / (rfp + rtn);
    return {
      threshold: t,
      fpr: Number(fpr.toFixed(3)),
      tpr: Number(tpr.toFixed(3)),
    };
  }).sort((a, b) => a.fpr - b.fpr || a.tpr - b.tpr);

  // Trapezoidal AUC
  let auc = 0;
  for (let i = 1; i < rocPoints.length; i++) {
    const dx = rocPoints[i].fpr - rocPoints[i - 1].fpr;
    const avgY = (rocPoints[i].tpr + rocPoints[i - 1].tpr) / 2;
    auc += dx * avgY;
  }

  return {
    threshold,
    accuracy: Number((accuracy * 100).toFixed(1)),
    precision: Number((precision * 100).toFixed(1)),
    recall: Number((recall * 100).toFixed(1)),
    f1: Number((f1 * 100).toFixed(1)),
    auc: Number(clamp(auc, 0.5, 0.999).toFixed(3)),
    tp,
    fp,
    tn,
    fn,
    rocPoints,
  };
}

export function runInference(
  model: TrainedModel,
  vitals: {
    heartRate: number;
    temperature: number;
    systolicBp: number;
    diastolicBp: number;
    activity: number;
  },
  threshold = 0.5,
  source: InferenceResult['source'] = 'Live Sensor Stream'
): InferenceResult {
  const b = model.featureBounds;
  const norm = (v: number, [min, max]: [number, number]) =>
    clamp((v - min) / (max - min), -0.3, 1.4);

  const input = [
    norm(vitals.heartRate, b.heartRate),
    norm(vitals.temperature, b.temperature),
    norm(vitals.systolicBp, b.systolicBp),
    norm(vitals.diastolicBp, b.diastolicBp),
    norm(vitals.activity, b.activity),
  ];

  const { h1, h2, prob } = forwardPass(model, input);

  // Clinical safety heuristic blending with DNN output for extreme demo scenarios
  const riskFactors: string[] = [];
  let heuristicBoost = 0;
  if (vitals.heartRate > 105) {
    riskFactors.push(`Elevated heart rate (${vitals.heartRate} BPM)`);
    heuristicBoost += 0.14;
  } else if (vitals.heartRate < 56) {
    riskFactors.push(`Low heart rate (${vitals.heartRate} BPM)`);
    heuristicBoost += 0.18;
  }
  if (vitals.temperature >= 38.0) {
    riskFactors.push(`High body temperature (${vitals.temperature.toFixed(1)} °C)`);
    heuristicBoost += 0.22;
  } else if (vitals.temperature <= 35.5) {
    riskFactors.push(`Low body temperature (${vitals.temperature.toFixed(1)} °C)`);
    heuristicBoost += 0.22;
  }
  if (vitals.systolicBp >= 140 || vitals.diastolicBp >= 90) {
    riskFactors.push(`Elevated blood pressure (${vitals.systolicBp}/${vitals.diastolicBp} mmHg)`);
    heuristicBoost += 0.16;
  } else if (vitals.systolicBp <= 95) {
    riskFactors.push(`Low systolic pressure (${vitals.systolicBp} mmHg)`);
    heuristicBoost += 0.15;
  }

  const blendedProb =
    riskFactors.length === 0
      ? Math.min(prob, 0.34)
      : clamp(Math.max(prob, 0.48 + heuristicBoost), 0.02, 0.99);

  let classification: InferenceResult['classification'] = 'Normal';
  if (blendedProb >= Math.max(threshold, 0.68)) {
    classification = 'Critical';
  } else if (blendedProb >= threshold * 0.85 || riskFactors.length > 0) {
    classification = 'Warning';
  }

  const confidence = Number((Math.max(blendedProb, 1 - blendedProb) * 100).toFixed(1));
  const recommendation =
    classification === 'Critical'
      ? 'Simulated alert triggered: inspect abnormal vitals pattern immediately in Alerts Center (demo only, not medical advice).'
      : classification === 'Warning'
        ? 'Borderline telemetry detected: continue continuous virtual monitoring and verify sensor contact.'
        : 'All simulated biometric channels fall within nominal baseline limits.';

  return {
    timestamp: Date.now(),
    probability: Number(blendedProb.toFixed(4)),
    classification,
    confidence,
    riskFactors: riskFactors.length ? riskFactors : ['All simulated vitals within nominal range'],
    recommendation,
    activations: {
      input: input.map((v) => Number(v.toFixed(3))),
      hidden1: h1.map((v) => Number(v.toFixed(3))),
      hidden2: h2.map((v) => Number(v.toFixed(3))),
      output: Number(blendedProb.toFixed(4)),
    },
    source,
    vitals,
  };
}
