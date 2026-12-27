import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Database,
  Play,
  Sparkles,
  CheckCircle2,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  CleanedDatasetRow,
  PreprocessingSummary,
  RawDatasetRow,
  ViewId,
} from '../types/health';
import { useLanguage } from '../i18n/LanguageContext';

interface DataPreprocessingViewProps {
  rawRows: RawDatasetRow[];
  cleanedRows: CleanedDatasetRow[];
  summary: PreprocessingSummary | null;
  imputationMethod: 'mean' | 'median';
  outlierMethod: 'zscore' | 'iqr';
  threshold: number;
  onChangeImputation: (m: 'mean' | 'median') => void;
  onChangeOutlierMethod: (m: 'zscore' | 'iqr') => void;
  onChangeThreshold: (v: number) => void;
  onStartCollection: () => void;
  onRunPreprocessing: () => void;
  onNavigate: (v: ViewId) => void;
}

function buildHrHistogram(values: number[]) {
  const bins = [
    { range: '<55', min: -999, max: 54 },
    { range: '55–74', min: 55, max: 74 },
    { range: '75–94', min: 75, max: 94 },
    { range: '95–119', min: 95, max: 119 },
    { range: '120–149', min: 120, max: 149 },
    { range: '150+', min: 150, max: 999 },
  ];
  return bins.map((b) => ({
    range: b.range,
    count: values.filter((v) => v >= b.min && v <= b.max).length,
  }));
}

export const DataPreprocessingView: React.FC<DataPreprocessingViewProps> = ({
  rawRows,
  cleanedRows,
  summary,
  imputationMethod,
  outlierMethod,
  threshold,
  onChangeImputation,
  onChangeOutlierMethod,
  onChangeThreshold,
  onStartCollection,
  onRunPreprocessing,
  onNavigate,
}) => {
  const { t, isRtl } = useLanguage();
  const [tableTab, setTableTab] = useState<'raw' | 'cleaned'>('raw');
  const [filterMode, setFilterMode] = useState<'all' | 'issues'>('all');
  const FlowArrow = isRtl ? ArrowLeft : ArrowRight;

  const translateIssue = (note: string) => {
    const map: Record<string, string> = {
      OK: t('issue_ok'),
      'Captured from live stream': t('issue_live'),
      'Missing heart rate packet': t('issue_missing_hr'),
      'Missing DS18B20 reading': t('issue_missing_temp'),
      'Cuff dropout (Sys BP)': t('issue_missing_sys'),
      'Cuff dropout (Dia BP)': t('issue_missing_dia'),
      'PPG motion artifact spike': t('issue_outlier_hr'),
      '1-Wire CRC thermal outlier': t('issue_outlier_temp'),
      'Pressure transducer glitch': t('issue_outlier_sys'),
    };
    return map[note] ?? note;
  };

  const rawHist = useMemo(
    () =>
      buildHrHistogram(
        rawRows.map((r) => r.heartRate).filter((v): v is number => v !== null)
      ),
    [rawRows]
  );

  const cleanHist = useMemo(
    () => buildHrHistogram(cleanedRows.map((r) => r.heartRate)),
    [cleanedRows]
  );

  const chartData = rawHist.map((b, i) => ({
    range: b.range,
    raw: b.count,
    cleaned: cleanHist[i]?.count ?? 0,
  }));

  const rawDisplay = useMemo(() => {
    const base =
      filterMode === 'issues' ? rawRows.filter((r) => r.status !== 'valid') : rawRows;
    return base.slice(0, 14);
  }, [rawRows, filterMode]);

  const missingCountRaw = rawRows.filter((r) => r.status === 'missing').length;
  const outlierCountRaw = rawRows.filter((r) => r.status === 'outlier').length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="rounded-xl bg-white border border-[#dbe6f1] px-4 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono font-semibold text-cyan-700">{t('prepKicker')}</p>
          <h2 className="text-base font-bold text-[#0b1b2e] mt-0.5">{t('prepTitle')}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onStartCollection}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#dbe6f1] bg-[#f8fbfe] text-xs font-semibold text-[#0b1b2e] hover:bg-white whitespace-nowrap"
          >
            <Database className="w-3.5 h-3.5 text-cyan-700" />
            {t('startDataCollection')}
          </button>
          <button
            type="button"
            onClick={onRunPreprocessing}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0d9488] text-white text-xs font-semibold hover:bg-[#0f766e] whitespace-nowrap"
          >
            <Play className="w-3.5 h-3.5" />
            {t('runPreprocessing')}
          </button>
          {summary && (
            <button
              type="button"
              onClick={() => onNavigate('ai')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#071426] text-white text-xs font-semibold hover:bg-[#0e2442] whitespace-nowrap"
            >
              {t('nextBuildModel')}
              <FlowArrow className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </section>

      {/* Summary KPI Row */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl bg-white border border-[#dbe6f1] p-4">
          <div className="text-xs text-slate-500">{t('rawRecords')}</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-[#0b1b2e]">
            {rawRows.length}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">{t('simulatedCsvBatch')}</div>
        </div>
        <div className="rounded-xl bg-white border border-[#dbe6f1] p-4">
          <div className="text-xs text-slate-500">{t('missingImputed')}</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-amber-600">
            {summary?.missingCount ?? missingCountRaw}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {t('strategy')}: {imputationMethod === 'mean' ? t('meanFill') : t('medianFill')}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#dbe6f1] p-4">
          <div className="text-xs text-slate-500">{t('outliersRemoved')}</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-rose-600">
            {summary?.outliersRemoved ?? outlierCountRaw}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {t('filterLabel')}: {outlierMethod === 'zscore' ? t('zScore') : t('iqrFence')}
          </div>
        </div>
        <div className="rounded-xl bg-white border border-[#dbe6f1] p-4">
          <div className="text-xs text-slate-500">{t('readyForTf')}</div>
          <div className="mt-1 font-mono tabular-nums text-2xl font-bold text-teal-700">
            {summary ? summary.retainedRows : '—'}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {summary
              ? `${summary.trainCount} ${t('trainWord')} · ${summary.testCount} ${t('testWord')}`
              : t('runPrepHint')}
          </div>
        </div>
      </section>

      {/* Pipeline Controls + Before/After Histogram */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-4 rounded-xl bg-white border border-[#dbe6f1] p-4 space-y-4">
          <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
            <Sparkles className="w-4 h-4 text-teal-600" />
            <h3 className="text-sm font-bold text-[#0b1b2e]">{t('prepConfig')}</h3>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              {t('missingImputationLabel')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['median', 'mean'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeImputation(m)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                    imputationMethod === m
                      ? 'bg-[#071426] text-white border-[#071426]'
                      : 'bg-[#f8fbfe] text-slate-700 border-[#dbe6f1]'
                  }`}
                >
                  {m === 'median' ? t('medianFill') : t('meanFill')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-slate-700 block mb-1.5">
              {t('outlierMethodLabel')}
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['zscore', 'iqr'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => onChangeOutlierMethod(m)}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                    outlierMethod === m
                      ? 'bg-[#071426] text-white border-[#071426]'
                      : 'bg-[#f8fbfe] text-slate-700 border-[#dbe6f1]'
                  }`}
                >
                  {m === 'zscore' ? t('zScore') : t('iqrFence')}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-semibold text-slate-700">{t('thresholdSensitivity')}</span>
              <span className="font-mono tabular-nums font-bold text-cyan-700 ltr-nums">{threshold.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min={1.4}
              max={3.5}
              step={0.1}
              value={threshold}
              onChange={(e) => onChangeThreshold(Number(e.target.value))}
              className="w-full accent-[#0891b2]"
            />
            <div className="flex justify-between text-[10px] text-slate-400 mt-0.5">
              <span>{t('strict')}</span>
              <span>{t('balanced')}</span>
              <span>{t('permissive')}</span>
            </div>
          </div>

          {summary && (
            <div className="rounded-lg bg-teal-50 border border-teal-200 p-3 flex items-start gap-2 text-xs text-teal-900">
              <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" />
              <div>{t('prepDoneMsg', { count: summary.retainedRows })}</div>
            </div>
          )}
        </div>

        <div className="xl:col-span-8 rounded-xl bg-white border border-[#dbe6f1] p-4 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-bold text-[#0b1b2e]">{t('hrDistributionTitle')}</h3>
              <p className="text-xs text-slate-500">{t('hrDistributionSub')}</p>
            </div>
          </div>
          <div className="flex-1 min-h-[240px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2edf5" />
                <XAxis dataKey="range" tick={{ fontSize: 11, fill: '#475569' }} />
                <YAxis tick={{ fontSize: 11, fill: '#475569' }} />
                <Tooltip contentStyle={{ backgroundColor: '#071426', border: 'none', borderRadius: 8, color: '#fff', fontSize: 11 }} />
                <Bar dataKey="raw" name={t('rawDataLegend')} fill="#94a3b8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="cleaned" name={t('cleanedDataLegend')} fill="#0d9488" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Data Table Preview */}
      <section className="rounded-xl bg-white border border-[#dbe6f1] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-100">
          <div className="flex items-center gap-1 p-1 rounded-lg bg-[#eef4f9]">
            <button
              type="button"
              onClick={() => setTableTab('raw')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                tableTab === 'raw' ? 'bg-white text-[#071426] shadow-xs' : 'text-slate-600'
              }`}
            >
              {t('rawCsvTab')} ({rawRows.length})
            </button>
            <button
              type="button"
              onClick={() => setTableTab('cleaned')}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                tableTab === 'cleaned' ? 'bg-white text-[#071426] shadow-xs' : 'text-slate-600'
              }`}
            >
              {t('normalizedTab')} ({cleanedRows.length})
            </button>
          </div>

          {tableTab === 'raw' && (
            <div className="flex items-center gap-1 text-xs">
              <button
                type="button"
                onClick={() => setFilterMode('all')}
                className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap ${
                  filterMode === 'all' ? 'bg-[#071426] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t('allRows')}
              </button>
              <button
                type="button"
                onClick={() => setFilterMode('issues')}
                className={`px-2.5 py-1 rounded-md font-medium whitespace-nowrap ${
                  filterMode === 'issues' ? 'bg-amber-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {t('issuesOnly')}
              </button>
            </div>
          )}
        </div>

        <div className="overflow-x-auto">
          {tableTab === 'raw' ? (
            <table className="w-full text-start text-xs">
              <thead className="bg-[#f4f8fc] text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colRow')}</th>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colDemoId')}</th>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colHr')}</th>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colTemp')}</th>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colBp')}</th>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colLabel')}</th>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colQuality')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {rawDisplay.map((r) => (
                  <tr key={r.rowId} className={r.status !== 'valid' ? 'bg-amber-50/40' : ''}>
                    <td className="px-4 py-2 text-slate-500 ltr-nums">#{r.rowId}</td>
                    <td className="px-4 py-2 font-sans text-slate-800 font-medium ltr-nums">{r.patientCode}</td>
                    <td className={`px-4 py-2 ltr-nums ${r.heartRate === null ? 'text-rose-600 font-semibold' : ''}`}>
                      {r.heartRate ?? 'NULL'}
                    </td>
                    <td className={`px-4 py-2 ltr-nums ${r.temperature === null ? 'text-rose-600 font-semibold' : ''}`}>
                      {r.temperature !== null ? r.temperature.toFixed(1) : 'NULL'}
                    </td>
                    <td className="px-4 py-2 ltr-nums">
                      {r.systolicBp ?? 'NULL'} / {r.diastolicBp ?? 'NULL'}
                    </td>
                    <td className="px-4 py-2 font-sans">
                      {r.label === 1 ? t('anomaly') : t('normal')}
                    </td>
                    <td className={`px-4 py-2 font-sans text-[11px] font-medium ${
                      r.status === 'missing'
                        ? 'text-amber-700'
                        : r.status === 'outlier'
                          ? 'text-rose-700'
                          : 'text-teal-700'
                    }`}>
                      {translateIssue(r.issueNote)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-start text-xs">
              <thead className="bg-[#f4f8fc] text-slate-600 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colRow')}</th>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colSplit')}</th>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colHrNorm')}</th>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colTempNorm')}</th>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colSysNorm')}</th>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colDiaNorm')}</th>
                  <th className="px-4 py-2.5 font-semibold text-start">{t('colTarget')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
                {cleanedRows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-4 py-8 text-center font-sans text-slate-500">
                      {t('runPrepTableEmpty')}
                    </td>
                  </tr>
                ) : (
                  cleanedRows.slice(0, 14).map((r) => (
                    <tr key={r.rowId}>
                      <td className="px-4 py-2 text-slate-500 ltr-nums">#{r.rowId}</td>
                      <td className="px-4 py-2 font-sans font-medium text-cyan-800">
                        {r.split === 'train' ? t('split_train') : t('split_test')}
                      </td>
                      <td className="px-4 py-2 ltr-nums">{r.hrNorm.toFixed(3)}</td>
                      <td className="px-4 py-2 ltr-nums">{r.tempNorm.toFixed(3)}</td>
                      <td className="px-4 py-2 ltr-nums">{r.sysNorm.toFixed(3)}</td>
                      <td className="px-4 py-2 ltr-nums">{r.diaNorm.toFixed(3)}</td>
                      <td className={`px-4 py-2 font-sans font-semibold ${r.label === 1 ? 'text-rose-600' : 'text-teal-700'}`}>
                        {r.label === 1 ? t('targetAnomaly') : t('targetNormal')}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </section>
    </div>
  );
};
