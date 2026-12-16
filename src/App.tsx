import { useEffect, useMemo, useState } from 'react';
import {
  collection,
  doc,
  limit,
  onSnapshot,
  query,
  runTransaction,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { AlertCircle, CheckCircle2, X } from 'lucide-react';
import { db, handleFirestoreError, OperationType } from './lib/firebase';
import {
  getFixedCategoryForStall,
  STALLS_BY_NUMBER,
} from './data/stallsCatalog';
import {
  calculateBookingFinancials,
  calculateBookingFinancialsFromSelection,
  toIsoDateFromDate,
} from './utils/bookingMath';
import { DashboardSummary } from './components/DashboardSummary';
import { GroundLayout } from './components/GroundLayout';
import { PricingChart } from './components/PricingChart';
import { BookingTable } from './components/BookingTable';
import { BookingModal, type BookingModalMode } from './components/BookingModal';
import type {
  BookingFormPayload,
  BookingRecord,
  StallCatalogItem,
} from './types';

function toDateOrNull(value: unknown): Date | null {
  if (value instanceof Timestamp) return value.toDate();
  return null;
}

interface NotificationState {
  type: 'success' | 'error';
  message: string;
}

export default function App() {
  const [bookings, setBookings] = useState<BookingRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState<NotificationState | null>(null);

  // Modal State
  const [bookingModalOpen, setBookingModalOpen] = useState(false);
  const [modalStall, setModalStall] = useState<StallCatalogItem | null>(null);
  const [modalMode, setModalMode] = useState<BookingModalMode>('create');

  const bookingsByStall = useMemo(() => {
    const map: Record<number, BookingRecord> = {};
    for (const b of bookings) {
      map[b.stallNumber] = b;
    }
    return map;
  }, [bookings]);

  const showNotice = (type: 'success' | 'error', message: string) => {
    setNotification({ type, message });
  };

  useEffect(() => {
    if (!notification || notification.type !== 'success') return;
    const timer = window.setTimeout(() => setNotification(null), 5000);
    return () => window.clearTimeout(timer);
  }, [notification]);

  // Direct real-time Firestore listener across all connected visitors
  useEffect(() => {
    const bookingsQuery = query(collection(db, 'bookings'), limit(100));
    const unsubBookings = onSnapshot(
      bookingsQuery,
      (snapshot) => {
        const rows: BookingRecord[] = snapshot.docs.map((d) => {
          const data = d.data();
          const stallNumber = Number(data.stallNumber);
          const createdAt = toDateOrNull(data.createdAt);
          const financials = calculateBookingFinancials({
            stallNumber,
            extraTables: typeof data.extraTables === 'number' ? data.extraTables : 0,
            extraElectricPoints:
              typeof data.extraElectricPoints === 'number' ? data.extraElectricPoints : 0,
            extraTableCharges:
              typeof data.extraTableCharges === 'number' ? data.extraTableCharges : 0,
            extraElectricCharges:
              typeof data.extraElectricCharges === 'number' ? data.extraElectricCharges : 0,
            amountReceived: typeof data.amountReceived === 'number' ? data.amountReceived : 0,
          });

          return {
            id: d.id,
            stallNumber,
            ownerName: String(data.ownerName ?? ''),
            mobileNumber: String(data.mobileNumber ?? ''),
            category: getFixedCategoryForStall(stallNumber),
            stallPrice: financials.stallPrice,
            itemsToBeSold: String(data.itemsToBeSold ?? ''),
            extraTables: financials.extraTables,
            extraElectricPoints: financials.extraElectricPoints,
            extraTableCharges: financials.extraTableCharges,
            extraElectricCharges: financials.extraElectricCharges,
            totalAmount: financials.totalAmount,
            amountReceived: financials.amountReceived,
            balanceAmount: financials.balanceAmount,
            paymentStatus: financials.paymentStatus,
            bookingDate:
              typeof data.bookingDate === 'string' && data.bookingDate
                ? data.bookingDate
                : toIsoDateFromDate(createdAt),
            remarks: typeof data.remarks === 'string' ? data.remarks : '',
            createdAt,
            updatedAt: toDateOrNull(data.updatedAt),
            createdBy: String(data.createdBy ?? ''),
            createdByName: String(data.createdByName ?? ''),
            updatedBy: String(data.updatedBy ?? ''),
            updatedByName: String(data.updatedByName ?? ''),
          };
        });
        setBookings(rows);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        const msg = error instanceof Error ? error.message : String(error);
        showNotice('error', `Unable to sync live bookings: ${msg}`);
      },
    );

    return () => {
      unsubBookings();
    };
  }, []);

  // Booking Actions
  const handleSelectStallFromMap = (stall: StallCatalogItem) => {
    setModalStall(stall);
    if (!stall.isBookable) {
      setModalMode('view');
    } else if (bookingsByStall[stall.stallNumber]) {
      setModalMode('view');
    } else {
      setModalMode('create');
    }
    setBookingModalOpen(true);
  };

  const handleOpenAddBooking = () => {
    setModalStall(null);
    setModalMode('create');
    setBookingModalOpen(true);
  };

  const handleOpenEditFromTable = (booking: BookingRecord) => {
    const stall = STALLS_BY_NUMBER[booking.stallNumber] ?? null;
    setModalStall(stall);
    setModalMode('edit');
    setBookingModalOpen(true);
  };

  const handleOpenDeleteFromTable = (booking: BookingRecord) => {
    const stall = STALLS_BY_NUMBER[booking.stallNumber] ?? null;
    setModalStall(stall);
    setModalMode('confirm-cancel');
    setBookingModalOpen(true);
  };

  const handleSaveNewBooking = async (payload: BookingFormPayload) => {
    const stallId = String(payload.stallNumber);
    const fixedCategory = getFixedCategoryForStall(payload.stallNumber);
    const financials = calculateBookingFinancialsFromSelection({
      stallNumber: payload.stallNumber,
      hasExtraTable: payload.extraTables > 0,
      hasExtraElectric: payload.extraElectricPoints > 0,
      amountReceived: payload.amountReceived,
    });
    const bookingRef = doc(db, 'bookings', stallId);

    try {
      await runTransaction(db, async (tx) => {
        const existingSnap = await tx.get(bookingRef);
        if (existingSnap.exists()) {
          throw new Error(
            `Stall ${payload.stallNumber} was just booked by another user. Please choose an available stall.`,
          );
        }
        tx.set(bookingRef, {
          stallNumber: payload.stallNumber,
          ownerName: payload.ownerName,
          mobileNumber: payload.mobileNumber,
          category: fixedCategory,
          stallPrice: financials.stallPrice,
          itemsToBeSold: payload.itemsToBeSold,
          extraTables: financials.extraTables,
          extraElectricPoints: financials.extraElectricPoints,
          extraTableCharges: financials.extraTableCharges,
          extraElectricCharges: financials.extraElectricCharges,
          totalAmount: financials.totalAmount,
          amountReceived: financials.amountReceived,
          balanceAmount: financials.balanceAmount,
          paymentStatus: financials.paymentStatus,
          bookingDate: payload.bookingDate,
          remarks: payload.remarks,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          createdBy: 'public',
          createdByName: 'Team Member',
          updatedBy: 'public',
          updatedByName: 'Team Member',
        });
      });
      showNotice(
        'success',
        `Stall ${payload.stallNumber} booked for ${payload.ownerName} and synced in real time.`,
      );
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes('already booked') || error.message.includes('just booked'))
      ) {
        showNotice('error', error.message);
        throw error;
      }
      try {
        handleFirestoreError(error, OperationType.WRITE, `bookings/${stallId}`);
      } catch (wrapped) {
        const msg = wrapped instanceof Error ? wrapped.message : 'Unable to save booking.';
        showNotice('error', msg);
        throw new Error(msg);
      }
    }
  };

  const handleUpdateExistingBooking = async (
    originalStallNumber: number,
    payload: BookingFormPayload,
  ) => {
    const origId = String(originalStallNumber);
    const targetId = String(payload.stallNumber);
    const fixedCategory = getFixedCategoryForStall(payload.stallNumber);
    const financials = calculateBookingFinancialsFromSelection({
      stallNumber: payload.stallNumber,
      hasExtraTable: payload.extraTables > 0,
      hasExtraElectric: payload.extraElectricPoints > 0,
      amountReceived: payload.amountReceived,
    });
    const origRef = doc(db, 'bookings', origId);
    const targetRef = doc(db, 'bookings', targetId);

    try {
      await runTransaction(db, async (tx) => {
        const origSnap = await tx.get(origRef);
        if (!origSnap.exists()) {
          throw new Error(
            `Booking for Stall ${originalStallNumber} no longer exists (it may have been deleted by another user).`,
          );
        }
        if (origId === targetId) {
          tx.update(origRef, {
            ownerName: payload.ownerName,
            mobileNumber: payload.mobileNumber,
            category: fixedCategory,
            itemsToBeSold: payload.itemsToBeSold,
            stallPrice: financials.stallPrice,
            extraTables: financials.extraTables,
            extraElectricPoints: financials.extraElectricPoints,
            extraTableCharges: financials.extraTableCharges,
            extraElectricCharges: financials.extraElectricCharges,
            totalAmount: financials.totalAmount,
            amountReceived: financials.amountReceived,
            balanceAmount: financials.balanceAmount,
            paymentStatus: financials.paymentStatus,
            bookingDate: payload.bookingDate,
            remarks: payload.remarks,
            updatedAt: serverTimestamp(),
            updatedBy: 'public',
            updatedByName: 'Team Member',
          });
        } else {
          const targetSnap = await tx.get(targetRef);
          if (targetSnap.exists()) {
            throw new Error(
              `Stall ${payload.stallNumber} was just booked by another user. Please pick another stall.`,
            );
          }
          tx.set(targetRef, {
            stallNumber: payload.stallNumber,
            ownerName: payload.ownerName,
            mobileNumber: payload.mobileNumber,
            category: fixedCategory,
            stallPrice: financials.stallPrice,
            itemsToBeSold: payload.itemsToBeSold,
            extraTables: financials.extraTables,
            extraElectricPoints: financials.extraElectricPoints,
            extraTableCharges: financials.extraTableCharges,
            extraElectricCharges: financials.extraElectricCharges,
            totalAmount: financials.totalAmount,
            amountReceived: financials.amountReceived,
            balanceAmount: financials.balanceAmount,
            paymentStatus: financials.paymentStatus,
            bookingDate: payload.bookingDate,
            remarks: payload.remarks,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
            createdBy: 'public',
            createdByName: 'Team Member',
            updatedBy: 'public',
            updatedByName: 'Team Member',
          });
          tx.delete(origRef);
        }
      });
      showNotice(
        'success',
        `Updated booking for Stall ${payload.stallNumber} (${payload.ownerName}).`,
      );
    } catch (error) {
      if (
        error instanceof Error &&
        (error.message.includes('just booked') || error.message.includes('no longer exists'))
      ) {
        showNotice('error', error.message);
        throw error;
      }
      try {
        handleFirestoreError(error, OperationType.UPDATE, `bookings/${targetId}`);
      } catch (wrapped) {
        const msg = wrapped instanceof Error ? wrapped.message : 'Unable to update booking.';
        showNotice('error', msg);
        throw new Error(msg);
      }
    }
  };

  const handleCancelBooking = async (booking: BookingRecord) => {
    const stallId = String(booking.stallNumber);
    const bookingRef = doc(db, 'bookings', stallId);

    try {
      await runTransaction(db, async (tx) => {
        const snap = await tx.get(bookingRef);
        if (!snap.exists()) {
          throw new Error(`Booking for Stall ${booking.stallNumber} was already deleted.`);
        }
        tx.delete(bookingRef);
      });
      showNotice(
        'success',
        `Cancelled booking for Stall ${booking.stallNumber} (${booking.ownerName}).`,
      );
    } catch (error) {
      if (error instanceof Error && error.message.includes('already deleted')) {
        showNotice('error', error.message);
        throw error;
      }
      try {
        handleFirestoreError(error, OperationType.DELETE, `bookings/${stallId}`);
      } catch (wrapped) {
        const msg = wrapped instanceof Error ? wrapped.message : 'Unable to cancel booking.';
        showNotice('error', msg);
        throw new Error(msg);
      }
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Clean Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <a
            href="#ground-layout"
            className="text-base sm:text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            PUSHP BAAL MELA 6.0
          </a>

          <nav
            aria-label="Portal sections"
            className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium text-slate-600"
          >
            <a
              href="#ground-layout"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Ground Layout
            </a>
            <a
              href="#stall-pricing"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Stall Pricing
            </a>
            <a
              href="#booking-management"
              className="hover:text-slate-900 transition-colors whitespace-nowrap shrink-0"
            >
              Booking Table
            </a>
          </nav>
        </div>
      </header>

      {/* Main Single-Page Container */}
      <main className="max-w-[1400px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
        {/* Page Heading */}
        <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-2 border-b border-slate-200">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              PUSHP BAAL MELA 6.0
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-1">
              Stall Management Portal · Shri Devendra Dham, Udaipur, Rajasthan
            </p>
          </div>
          <p className="text-xs text-slate-500">Live Collaborative Portal</p>
        </div>

        {/* Success / Error Notification Banner */}
        {notification && (
          <div
            role="status"
            className={`p-3.5 rounded-lg border text-sm flex items-center justify-between gap-3 ${
              notification.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : 'bg-red-50 border-red-200 text-red-900'
            }`}
          >
            <div className="flex items-center gap-2.5">
              {notification.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-red-700 shrink-0" />
              )}
              <span>{notification.message}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotification(null)}
              aria-label="Dismiss notification"
              className="p-1 rounded hover:bg-black/5 transition-colors shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Dashboard Summary Cards */}
        <DashboardSummary bookings={bookings} />

        {/* Section 1: Ground Layout */}
        <GroundLayout
          bookingsByStall={bookingsByStall}
          selectedStallNumber={bookingModalOpen && modalStall ? modalStall.stallNumber : null}
          onSelectStall={handleSelectStallFromMap}
        />

        {/* Section 2: Stall Pricing */}
        <PricingChart />

        {/* Section 3: Stall Booking Management Table */}
        <BookingTable
          bookings={bookings}
          loading={loading}
          onAddBooking={handleOpenAddBooking}
          onEditBooking={handleOpenEditFromTable}
          onDeleteBooking={handleOpenDeleteFromTable}
        />
      </main>

      {/* Focused Booking Modal */}
      <BookingModal
        isOpen={bookingModalOpen}
        initialStall={modalStall}
        initialMode={modalMode}
        bookingsByStall={bookingsByStall}
        onClose={() => setBookingModalOpen(false)}
        onSaveNew={handleSaveNewBooking}
        onUpdateExisting={handleUpdateExistingBooking}
        onCancelBooking={handleCancelBooking}
      />
    </div>
  );
}
