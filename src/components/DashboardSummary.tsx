import React, { useMemo } from 'react';
import { STALLS_CATALOG, BOOKABLE_STALL_NUMBERS, formatInr } from '../data/stallsCatalog';
import type { BookingRecord } from '../types';

interface DashboardSummaryProps {
  bookings: BookingRecord[];
}

export const DashboardSummary: React.FC<DashboardSummaryProps> = ({ bookings }) => {
  const stats = useMemo(() => {
    const totalStalls = STALLS_CATALOG.length; // 58
    const totalBookable = BOOKABLE_STALL_NUMBERS.length; // 54
    const bookedCount = bookings.length;
    const availableCount = Math.max(0, totalBookable - bookedCount);

    let totalBookingAmount = 0;
    let totalAmountReceived = 0;
    let totalOutstandingBalance = 0;

    for (const b of bookings) {
      totalBookingAmount += b.totalAmount;
      totalAmountReceived += b.amountReceived;
      totalOutstandingBalance += b.balanceAmount;
    }

    return {
      totalStalls,
      totalBookable,
      availableCount,
      bookedCount,
      totalBookingAmount,
      totalAmountReceived,
      totalOutstandingBalance,
    };
  }, [bookings]);

  return (
    <section id="dashboard-summary" aria-label="Dashboard Summary">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3.5">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Stalls
          </div>
          <div className="mt-1.5 text-2xl font-extrabold font-mono-tabular text-slate-900">
            {stats.totalStalls}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {stats.totalBookable} bookable · {stats.totalStalls - stats.totalBookable} blocked
          </div>
        </div>

        <div className="bg-white border border-emerald-200 rounded-xl p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Available Stalls
          </div>
          <div className="mt-1.5 text-2xl font-extrabold font-mono-tabular text-emerald-900">
            {stats.availableCount}
          </div>
          <div className="mt-1 text-[11px] text-emerald-700">Ready for booking</div>
        </div>

        <div className="bg-white border border-pink-200 rounded-xl p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-pink-700">
            Booked Stalls
          </div>
          <div className="mt-1.5 text-2xl font-extrabold font-mono-tabular text-pink-900">
            {stats.bookedCount}
          </div>
          <div className="mt-1 text-[11px] text-pink-700">
            Out of {stats.totalBookable} bookable
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-slate-500">
            Total Booking Amount
          </div>
          <div className="mt-1.5 text-2xl font-extrabold font-mono-tabular text-slate-900">
            {formatInr(stats.totalBookingAmount)}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">Stall + Extra Charges</div>
        </div>

        <div className="bg-white border border-emerald-200 rounded-xl p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
            Amount Received
          </div>
          <div className="mt-1.5 text-2xl font-extrabold font-mono-tabular text-emerald-900">
            {formatInr(stats.totalAmountReceived)}
          </div>
          <div className="mt-1 text-[11px] text-emerald-700">Collected payments</div>
        </div>

        <div className="bg-white border border-amber-200 rounded-xl p-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-amber-800">
            Outstanding Balance
          </div>
          <div className="mt-1.5 text-2xl font-extrabold font-mono-tabular text-amber-900">
            {formatInr(stats.totalOutstandingBalance)}
          </div>
          <div className="mt-1 text-[11px] text-amber-800">Pending receivable</div>
        </div>
      </div>
    </section>
  );
};
