import React, { useState } from 'react';
import { Check, Download, FileSpreadsheet, FileText, SlidersHorizontal, X } from 'lucide-react';
import { exportEventDataApi } from '../../api/events';
import {
  DEFAULT_EXPORT_OPTIONS,
  exportEventToExcel,
  exportEventToPdf,
  exportEventToCsv,
} from '../../utils/eventExporter';

const EXPORT_PRESETS = [
  {
    id: 'attendance',
    label: 'Attendance Sheet',
    hint: 'Compact check-in list',
    options: {
      confirmedOnly: true,
      columns: {
        regNo: true,
        teamName: true,
        role: true,
        usn: true,
        department: true,
        phone: true,
        email: false,
        track: false,
        payment: false,
        checkin: true,
        customAnswers: false,
      },
      includeTeamsSheet: false,
      includeExpensesSheet: false,
    },
  },
  {
    id: 'contacts',
    label: 'Student Contacts',
    hint: 'Names, USN, Phone & Email',
    options: {
      confirmedOnly: true,
      columns: {
        regNo: true,
        teamName: true,
        role: true,
        usn: true,
        department: true,
        phone: true,
        email: true,
        track: true,
        payment: false,
        checkin: false,
        customAnswers: false,
      },
      includeTeamsSheet: false,
      includeExpensesSheet: false,
    },
  },
  {
    id: 'full',
    label: 'Full Report',
    hint: 'All fields + Payments & Expenses',
    options: {
      confirmedOnly: false,
      columns: {
        regNo: true,
        teamName: true,
        role: true,
        usn: true,
        department: true,
        phone: true,
        email: true,
        track: true,
        payment: true,
        checkin: true,
        customAnswers: true,
      },
      includeTeamsSheet: true,
      includeExpensesSheet: true,
    },
  },
];

const FIELD_TOGGLES = [
  { key: 'usn', label: 'USN / ID' },
  { key: 'department', label: 'Department' },
  { key: 'phone', label: 'Phone' },
  { key: 'email', label: 'Email' },
  { key: 'teamName', label: 'Team Name' },
  { key: 'regNo', label: 'Reg #' },
  { key: 'track', label: 'Track' },
  { key: 'payment', label: 'Payment & UTR' },
  { key: 'checkin', label: 'Check-In / Sign' },
  { key: 'customAnswers', label: 'Custom Questions' },
];

export default function ExportEventModal({
  event,
  isOpen,
  onClose,
  onExported,
  onError,
}) {
  const [exportingFormat, setExportingFormat] = useState('');
  const [activePreset, setActivePreset] = useState('attendance');
  const [options, setOptions] = useState(DEFAULT_EXPORT_OPTIONS);

  if (!isOpen || !event) return null;

  const targetId = event._id || event.id;
  const isBusy = Boolean(exportingFormat);

  const applyPreset = (preset) => {
    setActivePreset(preset.id);
    setOptions({
      confirmedOnly: preset.options.confirmedOnly,
      columns: { ...preset.options.columns },
      includeTeamsSheet: preset.options.includeTeamsSheet,
      includeExpensesSheet: preset.options.includeExpensesSheet,
    });
  };

  const toggleColumn = (key) => {
    setActivePreset('custom');
    setOptions((prev) => ({
      ...prev,
      columns: {
        ...prev.columns,
        [key]: !prev.columns[key],
      },
    }));
  };

  const handleSelectFormat = async (format) => {
    if (!targetId || isBusy) return;
    setExportingFormat(format);
    try {
      const res = await exportEventDataApi(targetId);
      const payload = res?.data || {};
      const info = payload.event || {};
      const evTitle = info.title || event.title || 'Event';

      let stats;
      let formatLabel;
      if (format === 'pdf') {
        stats = await exportEventToPdf(payload, evTitle, options);
        formatLabel = 'PDF Sheet';
      } else if (format === 'csv') {
        stats = exportEventToCsv(payload, evTitle, options);
        formatLabel = 'CSV';
      } else {
        stats = await exportEventToExcel(payload, evTitle, options);
        formatLabel = 'Excel (.xlsx)';
      }

      onExported?.({ format, formatLabel, evTitle, stats });
      onClose?.();
    } catch (err) {
      onError?.(err?.message || 'Failed to export event data.');
    } finally {
      setExportingFormat('');
    }
  };

  return (
    <div
      className="fixed inset-0 z-[130] bg-slate-900/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      onClick={() => !isBusy && onClose?.()}
    >
      <div
        className="w-full max-w-lg bg-white rounded-t-3xl rounded-b-none sm:rounded-2xl border border-slate-200 p-4 sm:p-6 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl space-y-4 animate-view-fade max-h-[92dvh] sm:max-h-[92vh] overflow-y-auto overscroll-contain"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-extrabold text-slate-900">Export Event Student Sheet</h3>
            <p className="text-xs text-slate-500 mt-0.5 truncate max-w-full">
              {event.title}
            </p>
          </div>
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onClose?.()}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer disabled:opacity-40"
            aria-label="Close export modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Step 1: Choose What to Include */}
        <div className="p-3.5 rounded-xl bg-slate-50/90 border border-slate-200/90 space-y-3">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#FF6B00]" />
              <span>What do you want to download?</span>
            </span>

            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.confirmedOnly}
                onChange={(e) => {
                  setActivePreset('custom');
                  setOptions((p) => ({ ...p, confirmedOnly: e.target.checked }));
                }}
                className="w-3.5 h-3.5 text-[#FF6B00] rounded cursor-pointer"
              />
              <span>Confirmed teams only</span>
            </label>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {EXPORT_PRESETS.map((preset) => {
              const selected = activePreset === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyPreset(preset)}
                  className={`p-2 rounded-xl border text-left transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#FFF7ED] border-[#FF6B00] ring-1 ring-[#FF6B00]/25'
                      : 'bg-white border-slate-200 hover:border-orange-300'
                  }`}
                >
                  <div className="text-[11px] font-extrabold text-slate-900 leading-tight">
                    {preset.label}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 leading-snug">
                    {preset.hint}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Granular Column Checkboxes */}
          <div className="flex flex-wrap gap-1.5 pt-1">
            {FIELD_TOGGLES.map((f) => {
              const on = Boolean(options.columns[f.key]);
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => toggleColumn(f.key)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-colors cursor-pointer ${
                    on
                      ? 'bg-orange-50 border-[#FF6B00]/50 text-[#FF6B00]'
                      : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300'
                  }`}
                >
                  {on && <Check className="w-3 h-3" />}
                  <span>{f.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-1 border-t border-slate-200/80 text-[11px] text-slate-600 font-medium">
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.includeTeamsSheet}
                onChange={(e) => {
                  setActivePreset('custom');
                  setOptions((p) => ({ ...p, includeTeamsSheet: e.target.checked }));
                }}
                className="w-3.5 h-3.5 text-[#FF6B00] rounded cursor-pointer"
              />
              <span>Add Teams Summary sheet (Excel)</span>
            </label>
            <label className="inline-flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={options.includeExpensesSheet}
                onChange={(e) => {
                  setActivePreset('custom');
                  setOptions((p) => ({ ...p, includeExpensesSheet: e.target.checked }));
                }}
                className="w-3.5 h-3.5 text-[#FF6B00] rounded cursor-pointer"
              />
              <span>Add Expenses sheet (Excel)</span>
            </label>
          </div>
        </div>

        {/* Step 2: Choose Format */}
        <div className="space-y-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleSelectFormat('excel')}
              className="p-3 rounded-xl border border-emerald-200 bg-emerald-50/70 hover:bg-emerald-50 hover:border-emerald-400 text-left flex items-center gap-2.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                <FileSpreadsheet className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-extrabold text-slate-900">
                  {exportingFormat === 'excel' ? 'Generating...' : 'Download Excel (.xlsx)'}
                </div>
                <div className="text-[10.5px] text-slate-600 truncate">
                  Clean spreadsheet rows
                </div>
              </div>
              <Download className="w-3.5 h-3.5 text-emerald-700 flex-shrink-0" />
            </button>

            <button
              type="button"
              disabled={isBusy}
              onClick={() => handleSelectFormat('pdf')}
              className="p-3 rounded-xl border border-orange-200 bg-orange-50/70 hover:bg-orange-50 hover:border-[#FF6B00] text-left flex items-center gap-2.5 transition-all cursor-pointer disabled:opacity-50"
            >
              <div className="w-9 h-9 rounded-xl bg-[#FF6B00] text-white flex items-center justify-center flex-shrink-0 shadow-xs">
                <FileText className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-xs font-extrabold text-slate-900">
                  {exportingFormat === 'pdf' ? 'Generating...' : 'Download PDF (.pdf)'}
                </div>
                <div className="text-[10.5px] text-slate-600 truncate">
                  Print-ready A4 sheet
                </div>
              </div>
              <Download className="w-3.5 h-3.5 text-[#FF6B00] flex-shrink-0" />
            </button>
          </div>

          <button
            type="button"
            disabled={isBusy}
            onClick={() => handleSelectFormat('csv')}
            className="w-full px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-slate-100 text-left flex items-center justify-between gap-3 transition-all cursor-pointer disabled:opacity-50"
          >
            <span className="text-[11px] font-semibold text-slate-700">
              {exportingFormat === 'csv' ? 'Generating CSV...' : 'Or download lightweight CSV (.csv)'}
            </span>
            <Download className="w-3.5 h-3.5 text-slate-500 flex-shrink-0" />
          </button>
        </div>
      </div>
    </div>
  );
}
