import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Pencil,
  Trash2,
  Download,
  ArrowUpDown,
  FileSpreadsheet,
  CheckCircle2,
} from 'lucide-react';
import { formatInr } from '../data/stallsCatalog';
import { formatBookingDateDisplay } from '../utils/bookingMath';
import { exportBookingsToExcel } from '../utils/excelExport';
import { SelectiveExportPanel } from './SelectiveExportPanel';
import type { BookingCategory, BookingRecord, PaymentStatus } from '../types';

interface BookingTableProps {
  bookings: BookingRecord[];
  loading: boolean;
  onAddBooking: () => void;
  onEditBooking: (booking: BookingRecord) => void;
  onDeleteBooking: (booking: BookingRecord) => void;
}

type SortOption =
  | 'stall-asc'
  | 'stall-desc'
  | 'date-desc'
  | 'date-asc';

const CATEGORY_FILTERS: Array<'All' | BookingCategory> = [
  'All',
  'Shopping',
  'Opposite Food Zone',
  'Food',
  'Games',
];

const PAYMENT_FILTERS: Array<'All' | PaymentStatus> = [
  'All',
  'Paid',
  'Partially Paid',
  'Pending',
];

function getStatusBadgeClasses(status: PaymentStatus): string {
  if (status === 'Paid') return 'bg-emerald-100 text-emerald-800 border-emerald-200';
  if (status === 'Partially Paid') return 'bg-amber-100 text-amber-900 border-amber-200';
  return 'bg-red-100 text-red-800 border-red-200';
}

export const BookingTable: React.FC<BookingTableProps> = ({
  bookings,
  loading,
  onAddBooking,
  onEditBooking,
  onDeleteBooking,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'All' | BookingCategory>('All');
  const [paymentFilter, setPaymentFilter] = useState<'All' | PaymentStatus>('All');
  const [sortBy, setSortBy] = useState<SortOption>('stall-asc');
  const [exportSelectorOpen, setExportSelectorOpen] = useState(false);
  const [exportSuccessMessage, setExportSuccessMessage] = useState<string | null>(null);
  const sectionRef = useRef<HTMLElement | null>(null);

  const filteredBookings = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return bookings
      .filter((b) => {
        if (categoryFilter !== 'All' && b.category !== categoryFilter) {
          return false;
        }
        if (paymentFilter !== 'All' && b.paymentStatus !== paymentFilter) {
          return false;
        }
        if (!q) return true;
        return (
          String(b.stallNumber).includes(q) ||
          b.ownerName.toLowerCase().includes(q) ||
          b.mobileNumber.includes(q)
        );
      })
      .sort((a, b) => {
        if (sortBy === 'stall-desc') {
          return b.stallNumber - a.stallNumber;
        }
        if (sortBy === 'date-desc') {
          const dA = a.bookingDate || '';
          const dB = b.bookingDate || '';
          if (dA !== dB) return dB.localeCompare(dA);
          return a.stallNumber - b.stallNumber;
        }
        if (sortBy === 'date-asc') {
          const dA = a.bookingDate || '';
          const dB = b.bookingDate || '';
          if (dA !== dB) return dA.localeCompare(dB);
          return a.stallNumber - b.stallNumber;
        }
        return a.stallNumber - b.stallNumber;
      });
  }, [bookings, searchQuery, categoryFilter, paymentFilter, sortBy]);

  useEffect(() => {
    if (!exportSelectorOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setExportSelectorOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [exportSelectorOpen]);

  const handleOpenSelectiveExport = () => {
    setExportSuccessMessage(null);
    setExportSelectorOpen(true);
    setTimeout(() => {
      sectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 30);
  };

  return (
    <>
      {/* Full-viewport blur & darken backdrop placed below the elevated booking table section */}
      {exportSelectorOpen && (
        <div
          aria-hidden="true"
          onClick={() => setExportSelectorOpen(false)}
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm transition-opacity duration-200"
        />
      )}

      <section
        ref={sectionRef}
        id="booking-management"
        aria-labelledby="booking-management-heading"
        className={`bg-white border border-slate-200 rounded-xl overflow-hidden transition-all duration-200 ${
          exportSelectorOpen ? 'relative z-50 shadow-2xl ring-2 ring-slate-900/20' : ''
        }`}
      >
        <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <h2
              id="booking-management-heading"
              className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight"
            >
              3. Stall Booking Management Table
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
              Complete booking ledger synchronised with the ground layout. Click any row to edit or cancel.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleOpenSelectiveExport}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export to Excel</span>
            </button>

            <button
              type="button"
              disabled={bookings.length === 0}
              onClick={() => exportBookingsToExcel(bookings, 'all')}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-semibold text-emerald-800 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 disabled:opacity-45 rounded-lg transition-colors whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Export All ({bookings.length})</span>
            </button>

            <button
              type="button"
              disabled={exportSelectorOpen}
              onClick={onAddBooking}
              className="inline-flex items-center justify-center gap-2 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Booking</span>
            </button>
          </div>
        </div>

        {/* Success Notification after Selective Export */}
        {exportSuccessMessage && (
          <div className="mx-4 sm:mx-6 mt-4 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-900 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              <span>{exportSuccessMessage}</span>
            </div>
            <button
              type="button"
              onClick={() => setExportSuccessMessage(null)}
              className="text-xs font-semibold text-emerald-800 hover:underline"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Prominent Selective Export Interface displayed directly above the sharp booking table */}
        {exportSelectorOpen && (
          <SelectiveExportPanel
            filteredBookings={filteredBookings}
            totalBookingsCount={bookings.length}
            onClose={() => setExportSelectorOpen(false)}
            onExportSuccess={(msg) => setExportSuccessMessage(msg)}
          />
        )}

        {/* Search, Category Filter, Payment Status Filter & Sort Toolbar */}
        <div className="px-4 sm:px-6 py-3.5 border-b border-slate-200 bg-slate-50 space-y-3">
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by stall number, owner name, or mobile..."
                aria-label="Search bookings by stall number, owner name, or mobile number"
                className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900 focus:border-slate-900"
              />
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-1.5">
                <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                <label htmlFor="booking-sort-select" className="text-xs font-medium text-slate-600">
                  Sort:
                </label>
                <select
                  id="booking-sort-select"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  <option value="stall-asc">Stall No. (Ascending)</option>
                  <option value="stall-desc">Stall No. (Descending)</option>
                  <option value="date-desc">Booking Date (Newest First)</option>
                  <option value="date-asc">Booking Date (Oldest First)</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <label htmlFor="payment-filter-select" className="text-xs font-medium text-slate-600">
                  Payment:
                </label>
                <select
                  id="payment-filter-select"
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value as 'All' | PaymentStatus)}
                  className="px-2.5 py-1.5 text-xs font-semibold bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-2 focus:ring-slate-900"
                >
                  {PAYMENT_FILTERS.map((status) => (
                    <option key={status} value={status}>
                      {status === 'All' ? 'All Statuses' : status}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Category Filter Buttons */}
          <div
            role="group"
            aria-label="Filter bookings by category"
            className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg"
          >
            {CATEGORY_FILTERS.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  categoryFilter === cat
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Booking Management Table (kept sharp during export selection) */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1320px]">
            <thead>
              <tr className="bg-slate-900 text-white text-xs">
                <th className="py-3 px-3 font-semibold whitespace-nowrap">S.No.</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Stall No.</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Stall Owner Name</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Mobile Number</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Stall Category</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap text-right">Stall Price</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Items / Products to be Sold</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap text-right">Total Amount</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap text-right">Amount Received</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap text-right">Balance Amount</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Payment Status</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Booking Date</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap">Additional Remarks</th>
                <th className="py-3 px-3 font-semibold whitespace-nowrap text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
              {filteredBookings.length === 0 ? (
                <tr>
                  <td colSpan={14} className="py-12 px-4 text-center text-slate-500">
                    {loading ? (
                      <p className="font-medium text-slate-700">Loading live bookings...</p>
                    ) : bookings.length === 0 ? (
                      <div className="space-y-2">
                        <p className="font-medium text-slate-700">No stalls are booked yet.</p>
                        <p className="text-xs text-slate-500">
                          Select an available stall on the Ground Layout above or click Add Booking.
                        </p>
                      </div>
                    ) : (
                      <p className="font-medium text-slate-700">
                        No bookings match your current search or filter criteria.
                      </p>
                    )}
                  </td>
                </tr>
              ) : (
                filteredBookings.map((booking, index) => (
                  <tr
                    key={booking.id}
                    onClick={() => {
                      if (!exportSelectorOpen) onEditBooking(booking);
                    }}
                    className={`transition-colors ${
                      exportSelectorOpen ? 'bg-white' : 'hover:bg-slate-50 cursor-pointer'
                    }`}
                  >
                    <td className="py-3 px-3 font-mono-tabular text-slate-500 whitespace-nowrap">
                      {index + 1}
                    </td>
                    <td className="py-3 px-3 font-mono-tabular font-bold text-slate-900 whitespace-nowrap">
                      Stall {booking.stallNumber}
                    </td>
                    <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                      {booking.ownerName}
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-slate-700 whitespace-nowrap">
                      {booking.mobileNumber}
                    </td>
                    <td className="py-3 px-3 text-slate-700 font-medium whitespace-nowrap">
                      {booking.category}
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-right text-slate-800 whitespace-nowrap">
                      {formatInr(booking.stallPrice)}
                    </td>
                    <td className="py-3 px-3 text-slate-700 max-w-[240px]">
                      <span className="line-clamp-2">{booking.itemsToBeSold}</span>
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-right font-bold text-slate-900 whitespace-nowrap">
                      {formatInr(booking.totalAmount)}
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-right text-emerald-800 font-semibold whitespace-nowrap">
                      {formatInr(booking.amountReceived)}
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-right text-amber-900 font-semibold whitespace-nowrap">
                      {formatInr(booking.balanceAmount)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <span
                        className={`inline-block px-2 py-0.5 text-xs font-semibold rounded border ${getStatusBadgeClasses(
                          booking.paymentStatus,
                        )}`}
                      >
                        {booking.paymentStatus}
                      </span>
                    </td>
                    <td className="py-3 px-3 font-mono-tabular text-slate-700 whitespace-nowrap">
                      {formatBookingDateDisplay(booking.bookingDate)}
                    </td>
                    <td className="py-3 px-3 text-slate-600 max-w-[200px]">
                      <span className="line-clamp-2">{booking.remarks || '—'}</span>
                    </td>
                    <td
                      className="py-3 px-3 whitespace-nowrap text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <span className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          disabled={exportSelectorOpen}
                          onClick={() => onEditBooking(booking)}
                          aria-label={`Edit booking for Stall ${booking.stallNumber}`}
                          className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 disabled:opacity-40 rounded-md transition-colors"
                          title="Edit Booking"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          disabled={exportSelectorOpen}
                          onClick={() => onDeleteBooking(booking)}
                          aria-label={`Cancel booking for Stall ${booking.stallNumber}`}
                          className="p-1.5 text-slate-600 hover:text-red-700 hover:bg-red-50 disabled:opacity-40 rounded-md transition-colors"
                          title="Delete / Cancel Booking"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
};
