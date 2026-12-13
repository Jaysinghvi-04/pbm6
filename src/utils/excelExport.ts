import * as XLSX from 'xlsx';
import type { BookingRecord } from '../types';
import { formatBookingDateDisplay } from './bookingMath';

export type ExportColumnKey =
  | 'serialNumber'
  | 'stallNumber'
  | 'ownerName'
  | 'mobileNumber'
  | 'category'
  | 'stallPrice'
  | 'itemsToBeSold'
  | 'totalAmount'
  | 'amountReceived'
  | 'balanceAmount'
  | 'paymentStatus'
  | 'bookingDate'
  | 'remarks';

export interface ExportColumnDef {
  key: ExportColumnKey;
  label: string;
  kind: 'integer' | 'currency' | 'mobile' | 'text';
  getRawValue: (booking: BookingRecord, rowIndex: number) => string | number;
  getPreviewDisplay: (booking: BookingRecord, rowIndex: number) => string;
}

function sanitizeExcelString(value: string): string {
  const str = value ?? '';
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

function formatCurrencyPreview(amount: number): string {
  return `₹${amount.toLocaleString('en-IN')}`;
}

export const EXPORT_COLUMNS: ExportColumnDef[] = [
  {
    key: 'serialNumber',
    label: 'Serial Number',
    kind: 'integer',
    getRawValue: (_b, idx) => idx + 1,
    getPreviewDisplay: (_b, idx) => String(idx + 1),
  },
  {
    key: 'stallNumber',
    label: 'Stall Number',
    kind: 'text',
    getRawValue: (b) => `Stall ${b.stallNumber}`,
    getPreviewDisplay: (b) => `Stall ${b.stallNumber}`,
  },
  {
    key: 'ownerName',
    label: 'Owner Name',
    kind: 'text',
    getRawValue: (b) => sanitizeExcelString(b.ownerName),
    getPreviewDisplay: (b) => b.ownerName,
  },
  {
    key: 'mobileNumber',
    label: 'Mobile Number',
    kind: 'mobile',
    getRawValue: (b) => String(b.mobileNumber ?? ''),
    getPreviewDisplay: (b) => b.mobileNumber || '—',
  },
  {
    key: 'category',
    label: 'Category',
    kind: 'text',
    getRawValue: (b) => sanitizeExcelString(b.category),
    getPreviewDisplay: (b) => b.category,
  },
  {
    key: 'stallPrice',
    label: 'Stall Price',
    kind: 'currency',
    getRawValue: (b) => b.stallPrice,
    getPreviewDisplay: (b) => formatCurrencyPreview(b.stallPrice),
  },
  {
    key: 'itemsToBeSold',
    label: 'Items to be Sold',
    kind: 'text',
    getRawValue: (b) => sanitizeExcelString(b.itemsToBeSold),
    getPreviewDisplay: (b) => b.itemsToBeSold,
  },
  {
    key: 'totalAmount',
    label: 'Total Amount',
    kind: 'currency',
    getRawValue: (b) => b.totalAmount,
    getPreviewDisplay: (b) => formatCurrencyPreview(b.totalAmount),
  },
  {
    key: 'amountReceived',
    label: 'Amount Received',
    kind: 'currency',
    getRawValue: (b) => b.amountReceived,
    getPreviewDisplay: (b) => formatCurrencyPreview(b.amountReceived),
  },
  {
    key: 'balanceAmount',
    label: 'Balance Amount',
    kind: 'currency',
    getRawValue: (b) => b.balanceAmount,
    getPreviewDisplay: (b) => formatCurrencyPreview(b.balanceAmount),
  },
  {
    key: 'paymentStatus',
    label: 'Payment Status',
    kind: 'text',
    getRawValue: (b) => sanitizeExcelString(b.paymentStatus),
    getPreviewDisplay: (b) => b.paymentStatus,
  },
  {
    key: 'bookingDate',
    label: 'Booking Date',
    kind: 'text',
    getRawValue: (b) => sanitizeExcelString(formatBookingDateDisplay(b.bookingDate)),
    getPreviewDisplay: (b) => formatBookingDateDisplay(b.bookingDate),
  },
  {
    key: 'remarks',
    label: 'Remarks',
    kind: 'text',
    getRawValue: (b) => sanitizeExcelString(b.remarks || ''),
    getPreviewDisplay: (b) => b.remarks || '—',
  },
];

export const ALL_EXPORT_COLUMN_KEYS: ExportColumnKey[] = EXPORT_COLUMNS.map((c) => c.key);

export function generateDynamicExportFilename(date = new Date()): string {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = String(date.getDate()).padStart(2, '0');
  const month = months[date.getMonth()];
  const year = date.getFullYear();
  return `Pushp_Baal_Mela_Bookings_${day}-${month}-${year}.xlsx`;
}

export function exportSelectedBookingsToExcel(
  records: BookingRecord[],
  selectedKeys: ExportColumnKey[],
): string {
  const selectedSet = new Set(selectedKeys);
  const columns = EXPORT_COLUMNS.filter((col) => selectedSet.has(col.key));
  if (columns.length === 0) {
    throw new Error('Select at least one column before exporting.');
  }

  const headerRow = columns.map((col) => col.label);
  const dataRows = records.map((booking, rowIdx) =>
    columns.map((col) => col.getRawValue(booking, rowIdx)),
  );

  const aoa = [headerRow, ...dataRows];
  const worksheet = XLSX.utils.aoa_to_sheet(aoa);

  // Enforce exact cell types/formats (text for mobile numbers, INR currency format for amounts)
  for (let r = 0; r < records.length; r++) {
    const excelRowIdx = r + 1;
    for (let c = 0; c < columns.length; c++) {
      const col = columns[c];
      const addr = XLSX.utils.encode_cell({ r: excelRowIdx, c });
      const cell = worksheet[addr];
      if (!cell) continue;

      if (col.kind === 'mobile') {
        cell.t = 's';
        cell.v = String(cell.v ?? '');
        cell.z = '@';
      } else if (col.kind === 'currency') {
        cell.t = 'n';
        cell.z = '"₹"#,##0';
      } else if (col.kind === 'integer') {
        cell.t = 'n';
        cell.z = '0';
      }
    }
  }

  // Auto-fit column widths from header + rendered data lengths
  worksheet['!cols'] = columns.map((col, colIdx) => {
    let maxLen = col.label.length;
    for (let r = 0; r < records.length; r++) {
      const displayStr = col.getPreviewDisplay(records[r], r);
      const rawStr = String(dataRows[r][colIdx] ?? '');
      const len = Math.max(displayStr.length, rawStr.length);
      if (len > maxLen) maxLen = len;
    }
    return { wch: Math.min(44, Math.max(12, maxLen + 4)) };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Stall Bookings');

  const filename = generateDynamicExportFilename();
  XLSX.writeFile(workbook, filename);
  return filename;
}

export function exportBookingsToExcel(
  records: BookingRecord[],
  scope: 'all' | 'filtered',
): string {
  const sorted = [...records].sort((a, b) => a.stallNumber - b.stallNumber);
  const label = scope === 'all' ? 'All' : 'Filtered';
  const baseName = generateDynamicExportFilename().replace('.xlsx', `_${label}.xlsx`);

  const columns = EXPORT_COLUMNS;
  const headerRow = columns.map((col) => col.label);
  const dataRows = sorted.map((booking, rowIdx) =>
    columns.map((col) => col.getRawValue(booking, rowIdx)),
  );
  const worksheet = XLSX.utils.aoa_to_sheet([headerRow, ...dataRows]);

  for (let r = 0; r < sorted.length; r++) {
    const excelRowIdx = r + 1;
    for (let c = 0; c < columns.length; c++) {
      const col = columns[c];
      const addr = XLSX.utils.encode_cell({ r: excelRowIdx, c });
      const cell = worksheet[addr];
      if (!cell) continue;
      if (col.kind === 'mobile') {
        cell.t = 's';
        cell.v = String(cell.v ?? '');
        cell.z = '@';
      } else if (col.kind === 'currency') {
        cell.t = 'n';
        cell.z = '"₹"#,##0';
      } else if (col.kind === 'integer') {
        cell.t = 'n';
        cell.z = '0';
      }
    }
  }

  worksheet['!cols'] = columns.map((col, colIdx) => {
    let maxLen = col.label.length;
    for (let r = 0; r < sorted.length; r++) {
      const len = Math.max(
        col.getPreviewDisplay(sorted[r], r).length,
        String(dataRows[r][colIdx] ?? '').length,
      );
      if (len > maxLen) maxLen = len;
    }
    return { wch: Math.min(44, Math.max(12, maxLen + 4)) };
  });

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Stall Bookings');
  XLSX.writeFile(workbook, baseName);
  return baseName;
}
