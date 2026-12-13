import React, { useMemo, useState } from 'react';
import {
  FileSpreadsheet,
  X,
  CheckSquare,
  Square,
  RotateCcw,
  AlertTriangle,
  Download,
} from 'lucide-react';
import {
  ALL_EXPORT_COLUMN_KEYS,
  EXPORT_COLUMNS,
  exportSelectedBookingsToExcel,
  generateDynamicExportFilename,
  type ExportColumnKey,
} from '../utils/excelExport';
import type { BookingRecord } from '../types';

interface SelectiveExportPanelProps {
  filteredBookings: BookingRecord[];
  totalBookingsCount: number;
  onClose: () => void;
  onExportSuccess: (message: string) => void;
}

export const SelectiveExportPanel: React.FC<SelectiveExportPanelProps> = ({
  filteredBookings,
  totalBookingsCount,
  onClose,
  onExportSuccess,
}) => {
  const [selectedKeys, setSelectedKeys] = useState<ExportColumnKey[]>(ALL_EXPORT_COLUMN_KEYS);
  const [validationError, setValidationError] = useState<string | null>(null);

  const selectedSet = useMemo(() => new Set(selectedKeys), [selectedKeys]);
  const selectedColumns = useMemo(
    () => EXPORT_COLUMNS.filter((col) => selectedSet.has(col.key)),
    [selectedSet],
  );
  const previewRows = useMemo(() => filteredBookings.slice(0, 4), [filteredBookings]);
  const previewFilename = useMemo(() => generateDynamicExportFilename(), []);

  const toggleColumn = (key: ExportColumnKey) => {
    setValidationError(null);
    setSelectedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key],
    );
  };

  const handleSelectAll = () => {
    setValidationError(null);
    setSelectedKeys(ALL_EXPORT_COLUMN_KEYS);
  };

  const handleDeselectAll = () => {
    setSelectedKeys([]);
  };

  const handleClearSelection = () => {
    setSelectedKeys([]);
  };

  const handleExport = () => {
    if (selectedColumns.length === 0) {
      setValidationError('Please select at least one column to export.');
      return;
    }
    if (filteredBookings.length === 0) {
      setValidationError('No matching booking records are available to export.');
      return;
    }

    try {
      const filename = exportSelectedBookingsToExcel(filteredBookings, selectedKeys);
      onExportSuccess(
        `Exported ${filteredBookings.length} booking record${
          filteredBookings.length === 1 ? '' : 's'
        } (${selectedColumns.length} column${
          selectedColumns.length === 1 ? '' : 's'
        }) to ${filename}.`,
      );
      onClose();
    } catch (err) {
      setValidationError(
        err instanceof Error ? err.message : 'Unable to generate Excel file.',
      );
    }
  };

  const isFilteredSubset = filteredBookings.length !== totalBookingsCount;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="selective-export-title"
      className="border-b-2 border-slate-900 bg-white transition-all duration-200 animate-[fadeSlideIn_180ms_ease-out]"
    >
      {/* Header */}
      <div className="px-4 sm:px-6 py-4 bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-emerald-600/20 border border-emerald-400/30">
            <FileSpreadsheet className="w-5 h-5 text-emerald-300" />
          </div>
          <div>
            <h3 id="selective-export-title" className="text-base sm:text-lg font-bold tracking-tight">
              Smart Selective Excel Export
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Choose exact columns to include in <span className="font-mono-tabular text-white">{previewFilename}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close export column selector"
          className="p-2 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="p-4 sm:p-6 space-y-5 bg-slate-50/70">
        {/* Selection Controls & Live Counters */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleSelectAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <CheckSquare className="w-3.5 h-3.5 text-emerald-700" />
              <span>Select All</span>
            </button>

            <button
              type="button"
              onClick={handleDeselectAll}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <Square className="w-3.5 h-3.5 text-slate-500" />
              <span>Deselect All</span>
            </button>

            <button
              type="button"
              onClick={handleClearSelection}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5 text-slate-500" />
              <span>Clear Selection</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 font-semibold text-slate-800 font-mono-tabular">
              {selectedColumns.length} / {EXPORT_COLUMNS.length} columns selected
            </span>
            <span className="px-3 py-1.5 rounded-lg bg-emerald-50 border border-emerald-200 font-semibold text-emerald-900 font-mono-tabular">
              {filteredBookings.length} {isFilteredSubset ? `filtered (of ${totalBookingsCount})` : ''} record{filteredBookings.length === 1 ? '' : 's'} ready
            </span>
          </div>
        </div>

        {/* 17-Column Checkbox Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {EXPORT_COLUMNS.map((col) => {
            const checked = selectedSet.has(col.key);
            return (
              <label
                key={col.key}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-lg border text-xs font-medium cursor-pointer transition-all select-none ${
                  checked
                    ? 'bg-white border-slate-900 text-slate-900 shadow-xs'
                    : 'bg-slate-100/80 border-slate-200 text-slate-600 hover:bg-white'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggleColumn(col.key)}
                  className="w-4 h-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 shrink-0"
                />
                <span className="leading-tight">{col.label}</span>
              </label>
            );
          })}
        </div>

        {/* Live Export Preview */}
        <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-3.5 py-2.5 border-b border-slate-200 bg-slate-100/70 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wide text-slate-700">
              Export Preview (Sample Rows · Selected Columns Only)
            </span>
            <span className="text-[11px] text-slate-500">
              Showing {previewRows.length} of {filteredBookings.length} matching records
            </span>
          </div>

          {selectedColumns.length === 0 ? (
            <div className="py-6 px-4 text-center text-xs text-red-700 font-medium">
              No columns selected. Select at least one column above to preview and export.
            </div>
          ) : previewRows.length === 0 ? (
            <div className="py-6 px-4 text-center text-xs text-slate-500">
              No booking records match your current search or filters.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-800 text-white">
                    {selectedColumns.map((col) => (
                      <th
                        key={col.key}
                        className={`py-2 px-3 font-semibold whitespace-nowrap ${
                          col.kind === 'currency' || col.kind === 'integer' ? 'text-right' : ''
                        }`}
                      >
                        {col.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {previewRows.map((booking, idx) => (
                    <tr key={booking.id} className="bg-white">
                      {selectedColumns.map((col) => (
                        <td
                          key={col.key}
                          className={`py-2 px-3 whitespace-nowrap ${
                            col.kind === 'currency' || col.kind === 'integer'
                              ? 'text-right font-mono-tabular'
                              : col.kind === 'mobile'
                              ? 'font-mono-tabular'
                              : ''
                          } text-slate-800`}
                        >
                          {col.getPreviewDisplay(booking, idx)}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {(validationError || selectedColumns.length === 0) && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-900 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
            <span>
              {validationError ?? 'Select at least one column before exporting to Excel.'}
            </span>
          </div>
        )}

        {/* Footer Actions */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <p className="text-xs text-slate-500">
            The live booking table below remains visible so you can review records while picking columns.
          </p>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs sm:text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-100 rounded-lg transition-colors"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleExport}
              disabled={selectedColumns.length === 0 || filteredBookings.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-45 rounded-lg transition-colors"
            >
              <Download className="w-4 h-4" />
              <span>
                Download Excel ({filteredBookings.length} record{filteredBookings.length === 1 ? '' : 's'})
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
