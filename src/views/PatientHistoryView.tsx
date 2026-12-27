import React, { useMemo, useState } from 'react';
import {
  BookmarkPlus,
  Download,
  Search,
  Trash2,
} from 'lucide-react';
import {
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  CartesianGrid,
} from 'recharts';
import { PatientSessionRecord } from '../types/health';
import { useLanguage } from '../i18n/LanguageContext';

interface PatientHistoryViewProps {
  records: PatientSessionRecord[];
  onSaveSnapshot: () => void;
  onDeleteRecord: (id: string) => void;
}

export const PatientHistoryView: React.FC<PatientHistoryViewProps> = ({
  records,
  onSaveSnapshot,
  onDeleteRecord,
}) => {
  const { t, translateStatus } = useLanguage();
  const [query, setQuery] = useState('');
  const [outcomeFilter, setOutcomeFilter] = useState<'All' | 'Normal' | 'Warning' | 'Critical'>('All');
  const [selectedId, setSelectedId] = useState<string>(records[0]?.id ?? '');

  const filtered = useMemo(() => {
    return records.filter((r) => {
      const matchesOutcome = outcomeFilter === 'All' || r.outcome === outcomeFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        r.patientCode.toLowerCase().includes(q) ||
        r.label.toLowerCase().includes(q) ||
        r.scenario.toLowerCase().includes(q);
      return matchesOutcome && matchesQuery;
    });
  }, [records, query, outcomeFilter]);

  const selected =
    filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null;

  const exportCsv = () => {
    const header = 'SessionID,DemoID,Label,Date,Scenario,AvgHR,AvgTemp,AvgBP,Spo2,AIScore,Outcome\n';
    const body = filtered
      .map(
        (r) =>
          `${r.id},${r.patientCode},"${r.label}","${r.dateLabel}",${r.scenario},${r.avgHeartRate},${r.avgTemp},${r.avgSysBp}/${r.avgDiaBp},${r.avgSpo2},${r.aiAnomalyScore},${r.outcome}`
      )
      .join('\n');
    const blob = new Blob([header + body], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'simulated-patient-history.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const statusFilterLabel = (s: typeof outcomeFilter) => {
    if (s === 'All') return t('all');
    return translateStatus(s);
  };

  const getRecordLabel = (rec: PatientSessionRecord) => {
    switch (rec.id) {
      case 'sess-101': return t('sess_101_label');
      case 'sess-102': return t('sess_102_label');
      case 'sess-103': return t('sess_103_label');
      case 'sess-104': return t('sess_104_label');
      case 'sess-105': return t('sess_105_label');
      default: return rec.label;
    }
  };

  const getRecordDate = (rec: PatientSessionRecord) => {
    switch (rec.id) {
      case 'sess-101': return t('sess_101_date');
      case 'sess-102': return t('sess_102_date');
      case 'sess-103': return t('sess_103_date');
      case 'sess-104': return t('sess_104_date');
      case 'sess-105': return t('sess_105_date');
      default: return rec.dateLabel;
    }
  };

  const getRecordNotes = (rec: PatientSessionRecord) => {
    switch (rec.id) {
      case 'sess-101': return t('sess_101_notes');
      case 'sess-102': return t('sess_102_notes');
      case 'sess-103': return t('sess_103_notes');
      case 'sess-104': return t('sess_104_notes');
      case 'sess-105': return t('sess_105_notes');
      default: return rec.notes;
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="rounded-xl bg-white border border-[#dbe6f1] px-4 py-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-mono font-semibold text-cyan-700">{t('historyKicker')}</p>
          <h2 className="text-base font-bold text-[#0b1b2e] mt-0.5">{t('historyTitle')}</h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSaveSnapshot}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#0d9488] text-white text-xs font-semibold hover:bg-[#0f766e] whitespace-nowrap"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            {t('saveLiveSnapshot')}
          </button>
          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border border-[#dbe6f1] bg-[#f8fbfe] text-xs font-semibold text-[#0b1b2e] hover:bg-white whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-cyan-700" />
            {t('exportCsv')}
          </button>
        </div>
      </section>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[220px] max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('searchPlaceholder')}
            className="w-full ps-9 pe-3 py-2 rounded-lg bg-white border border-[#dbe6f1] text-xs text-[#0b1b2e] outline-none focus:border-cyan-500"
          />
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg bg-white border border-[#dbe6f1]">
          {(['All', 'Normal', 'Warning', 'Critical'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setOutcomeFilter(status)}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold whitespace-nowrap ${
                outcomeFilter === status
                  ? 'bg-[#071426] text-white'
                  : 'text-slate-600 hover:text-[#0b1b2e]'
              }`}
            >
              {statusFilterLabel(status)}
            </button>
          ))}
        </div>
      </div>

      {/* Table + Selected Session Inspector */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-7 rounded-xl bg-white border border-[#dbe6f1] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-start text-xs">
              <thead className="bg-[#f4f8fc] border-b border-slate-200 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-semibold text-start">{t('colDemoId')}</th>
                  <th className="px-4 py-3 font-semibold text-start">{t('colSession')}</th>
                  <th className="px-4 py-3 font-semibold text-start">{t('colAvgVitals')}</th>
                  <th className="px-4 py-3 font-semibold text-start">{t('colAiScore')}</th>
                  <th className="px-4 py-3 font-semibold text-start">{t('colOutcome')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-8 text-center text-slate-500">
                      {t('noMatchingRecords')}
                    </td>
                  </tr>
                ) : (
                  filtered.map((rec) => {
                    const isSelected = selected?.id === rec.id;
                    return (
                      <tr
                        key={rec.id}
                        onClick={() => setSelectedId(rec.id)}
                        className={`cursor-pointer transition-colors ${
                          isSelected ? 'bg-[#eef6fc]' : 'hover:bg-slate-50'
                        }`}
                      >
                        <td className="px-4 py-3 font-mono font-semibold text-[#0b1b2e] whitespace-nowrap ltr-nums">
                          {rec.patientCode}
                        </td>
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#0b1b2e]">{getRecordLabel(rec)}</div>
                          <div className="text-[11px] text-slate-500">{getRecordDate(rec)}</div>
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums text-slate-700 whitespace-nowrap ltr-nums">
                          {rec.avgHeartRate} bpm · {rec.avgTemp.toFixed(1)}°C
                        </td>
                        <td className="px-4 py-3 font-mono tabular-nums font-semibold ltr-nums">
                          {rec.aiAnomalyScore}%
                        </td>
                        <td
                          className={`px-4 py-3 font-semibold whitespace-nowrap ${
                            rec.outcome === 'Critical'
                              ? 'text-rose-600'
                              : rec.outcome === 'Warning'
                                ? 'text-amber-600'
                                : 'text-teal-700'
                          }`}
                        >
                          {translateStatus(rec.outcome)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Selected Detail Card */}
        <div className="xl:col-span-5 rounded-xl bg-white border border-[#dbe6f1] p-4 flex flex-col justify-between">
          {selected ? (
            <>
              <div>
                <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <div className="text-[11px] font-mono text-cyan-700">
                      <span className="ltr-nums">{selected.patientCode}</span> · {getRecordDate(selected)}
                    </div>
                    <h3 className="text-base font-bold text-[#0b1b2e] mt-0.5">{getRecordLabel(selected)}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onDeleteRecord(selected.id)}
                    aria-label={t('deleteSessionRecord')}
                    className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2.5 my-4">
                  <div className="rounded-lg bg-[#f4f8fc] p-2.5">
                    <div className="text-[10px] text-slate-500">{t('heartRate')}</div>
                    <div className="font-mono tabular-nums text-sm font-bold text-[#0b1b2e] mt-0.5 ltr-nums text-start">
                      {selected.avgHeartRate} BPM
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#f4f8fc] p-2.5">
                    <div className="text-[10px] text-slate-500">{t('temperature')}</div>
                    <div className="font-mono tabular-nums text-sm font-bold text-[#0b1b2e] mt-0.5 ltr-nums text-start">
                      {selected.avgTemp.toFixed(1)} °C
                    </div>
                  </div>
                  <div className="rounded-lg bg-[#f4f8fc] p-2.5">
                    <div className="text-[10px] text-slate-500">{t('bloodPressure')}</div>
                    <div className="font-mono tabular-nums text-sm font-bold text-[#0b1b2e] mt-0.5 ltr-nums text-start">
                      {selected.avgSysBp}/{selected.avgDiaBp}
                    </div>
                  </div>
                </div>

                <div className="h-44 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={selected.samples} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e2edf5" />
                      <XAxis dataKey="step" tick={{ fontSize: 10, fill: '#64748b' }} />
                      <YAxis tick={{ fontSize: 10, fill: '#64748b' }} />
                      <Tooltip contentStyle={{ backgroundColor: '#071426', border: 'none', borderRadius: 8, color: '#fff', fontSize: 11 }} />
                      <Line type="monotone" dataKey="hr" name={`${t('heartRate')} (BPM)`} stroke="#e11d48" strokeWidth={2} />
                      <Line type="monotone" dataKey="sys" name={t('systolicBp')} stroke="#0891b2" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 text-xs text-slate-600 leading-relaxed">
                <span className="font-semibold text-[#0b1b2e]">{t('sessionNotes')}: </span>
                {getRecordNotes(selected)}
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-xs text-slate-500">
              {t('selectSessionPrompt')}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
