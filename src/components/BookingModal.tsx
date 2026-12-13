import React, { useEffect, useMemo, useState } from 'react';
import { X, AlertTriangle, Pencil, Trash2, Lock } from 'lucide-react';
import {
  BOOKABLE_STALL_NUMBERS,
  STALLS_BY_NUMBER,
  formatInr,
  getFixedCategoryForStall,
} from '../data/stallsCatalog';
import {
  calculateBookingFinancialsFromSelection,
  EXTRA_ELECTRIC_CHARGE,
  EXTRA_TABLE_CHARGE,
  formatBookingDateDisplay,
  getTodayIsoDate,
  isExtraFacilityAllowedForCategory,
  isValidIndianMobile,
  normalizeIndianMobile,
} from '../utils/bookingMath';
import type {
  BookingFormPayload,
  BookingRecord,
  StallCatalogItem,
} from '../types';

export type BookingModalMode = 'view' | 'create' | 'edit' | 'confirm-cancel';

interface BookingModalProps {
  isOpen: boolean;
  initialStall: StallCatalogItem | null;
  initialMode: BookingModalMode;
  bookingsByStall: Record<number, BookingRecord>;
  onClose: () => void;
  onSaveNew: (payload: BookingFormPayload) => Promise<void>;
  onUpdateExisting: (
    originalStallNumber: number,
    payload: BookingFormPayload,
  ) => Promise<void>;
  onCancelBooking: (booking: BookingRecord) => Promise<void>;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  isOpen,
  initialStall,
  initialMode,
  bookingsByStall,
  onClose,
  onSaveNew,
  onUpdateExisting,
  onCancelBooking,
}) => {
  const [mode, setMode] = useState<BookingModalMode>(initialMode);
  const [selectedStallNumber, setSelectedStallNumber] = useState<number>(2);
  const [ownerName, setOwnerName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [itemsToBeSold, setItemsToBeSold] = useState('');
  const [hasExtraTable, setHasExtraTable] = useState<boolean>(false);
  const [hasExtraElectric, setHasExtraElectric] = useState<boolean>(false);
  const [amountReceived, setAmountReceived] = useState<number>(0);
  const [bookingDate, setBookingDate] = useState<string>(getTodayIsoDate());
  const [remarks, setRemarks] = useState<string>('');
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const availableStallNumbers = useMemo(() => {
    return BOOKABLE_STALL_NUMBERS.filter((num) => !bookingsByStall[num]);
  }, [bookingsByStall]);

  const editableStallOptions = useMemo(() => {
    const currentNum = initialStall?.stallNumber;
    return BOOKABLE_STALL_NUMBERS.filter(
      (num) => num === currentNum || !bookingsByStall[num],
    );
  }, [bookingsByStall, initialStall]);

  useEffect(() => {
    if (!isOpen) return;
    setFormError(null);
    setSubmitting(false);
    setMode(initialMode);

    if (initialStall) {
      setSelectedStallNumber(initialStall.stallNumber);
      const existing = bookingsByStall[initialStall.stallNumber];
      const extrasAllowed = isExtraFacilityAllowedForCategory(
        getFixedCategoryForStall(initialStall.stallNumber),
      );
      if (existing) {
        setOwnerName(existing.ownerName);
        setMobileNumber(existing.mobileNumber);
        setItemsToBeSold(existing.itemsToBeSold);
        setHasExtraTable(extrasAllowed && existing.extraTables > 0);
        setHasExtraElectric(extrasAllowed && existing.extraElectricPoints > 0);
        setAmountReceived(existing.amountReceived);
        setBookingDate(existing.bookingDate || getTodayIsoDate());
        setRemarks(existing.remarks || '');
      } else {
        setOwnerName('');
        setMobileNumber('');
        setItemsToBeSold('');
        setHasExtraTable(false);
        setHasExtraElectric(false);
        setAmountReceived(0);
        setBookingDate(getTodayIsoDate());
        setRemarks('');
      }
    } else {
      const firstAvail = availableStallNumbers[0] ?? 2;
      setSelectedStallNumber(firstAvail);
      setOwnerName('');
      setMobileNumber('');
      setItemsToBeSold('');
      setHasExtraTable(false);
      setHasExtraElectric(false);
      setAmountReceived(0);
      setBookingDate(getTodayIsoDate());
      setRemarks('');
    }
  }, [isOpen, initialStall, initialMode, bookingsByStall, availableStallNumbers]);

  const financials = useMemo(
    () =>
      calculateBookingFinancialsFromSelection({
        stallNumber: selectedStallNumber,
        hasExtraTable,
        hasExtraElectric,
        amountReceived,
      }),
    [selectedStallNumber, hasExtraTable, hasExtraElectric, amountReceived],
  );

  if (!isOpen) return null;

  const activeStall = STALLS_BY_NUMBER[selectedStallNumber] ?? initialStall;
  const fixedCategory = getFixedCategoryForStall(selectedStallNumber);
  const extrasAllowed = isExtraFacilityAllowedForCategory(fixedCategory);
  const existingBooking = activeStall ? bookingsByStall[activeStall.stallNumber] : undefined;
  const originalBooking = initialStall ? bookingsByStall[initialStall.stallNumber] : undefined;

  const validateAndSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const trimmedName = ownerName.trim();
    const cleanedMobile = normalizeIndianMobile(mobileNumber);
    const trimmedItems = itemsToBeSold.trim();
    const trimmedRemarks = remarks.trim();

    if (!activeStall || !activeStall.isBookable) {
      setFormError('Selected stall is blocked and cannot be booked.');
      return;
    }
    if (trimmedName.length < 2 || trimmedName.length > 100) {
      setFormError('Please enter a valid stall owner name (2 to 100 characters).');
      return;
    }
    if (!isValidIndianMobile(cleanedMobile)) {
      setFormError('Please enter a valid 10-digit Indian mobile number starting with 6–9.');
      return;
    }
    if (trimmedItems.length < 2 || trimmedItems.length > 300) {
      setFormError('Please enter the items to be sold (2 to 300 characters).');
      return;
    }
    if (amountReceived > financials.totalAmount) {
      setFormError('Amount received cannot exceed the total booking amount.');
      return;
    }

    const payload: BookingFormPayload = {
      stallNumber: selectedStallNumber,
      ownerName: trimmedName,
      mobileNumber: cleanedMobile,
      category: fixedCategory,
      stallPrice: financials.stallPrice,
      itemsToBeSold: trimmedItems,
      extraTables: financials.extraTables,
      extraElectricPoints: financials.extraElectricPoints,
      extraTableCharges: financials.extraTableCharges,
      extraElectricCharges: financials.extraElectricCharges,
      totalAmount: financials.totalAmount,
      amountReceived: financials.amountReceived,
      balanceAmount: financials.balanceAmount,
      paymentStatus: financials.paymentStatus,
      bookingDate: bookingDate || getTodayIsoDate(),
      remarks: trimmedRemarks.slice(0, 300),
    };

    setSubmitting(true);
    try {
      if (mode === 'create') {
        if (bookingsByStall[selectedStallNumber]) {
          setFormError(`Stall ${selectedStallNumber} is already booked.`);
          setSubmitting(false);
          return;
        }
        await onSaveNew(payload);
      } else if (mode === 'edit' && originalBooking) {
        if (
          selectedStallNumber !== originalBooking.stallNumber &&
          bookingsByStall[selectedStallNumber]
        ) {
          setFormError(`Stall ${selectedStallNumber} is already booked by another owner.`);
          setSubmitting(false);
          return;
        }
        await onUpdateExisting(originalBooking.stallNumber, payload);
      }
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to save booking.');
      setSubmitting(false);
    }
  };

  const handleConfirmCancel = async () => {
    const target = originalBooking ?? existingBooking;
    if (!target) return;
    setFormError(null);
    setSubmitting(true);
    try {
      await onCancelBooking(target);
      onClose();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to cancel booking.');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[92vh] bg-white border border-slate-200 rounded-xl shadow-lg flex flex-col overflow-hidden">
        {/* Modal Header */}
        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4 shrink-0">
          <div>
            <h3 id="booking-modal-title" className="text-lg font-bold text-slate-900">
              {activeStall && !activeStall.isBookable
                ? `Stall ${activeStall.stallNumber} — Unavailable`
                : mode === 'create'
                ? activeStall
                  ? `Book Stall ${activeStall.stallNumber}`
                  : 'Add Stall Booking'
                : mode === 'edit'
                ? `Edit Stall ${originalBooking?.stallNumber ?? selectedStallNumber} Booking`
                : mode === 'confirm-cancel'
                ? `Cancel Stall ${originalBooking?.stallNumber ?? selectedStallNumber} Booking`
                : `Stall ${activeStall?.stallNumber} Booking Details`}
            </h3>
            {activeStall && (
              <p className="text-xs text-slate-600 mt-0.5">
                {activeStall.category} · {activeStall.stallType} ·{' '}
                <span className="font-mono-tabular font-semibold">
                  {formatInr(activeStall.price)}
                </span>
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="overflow-y-auto">
          {activeStall && !activeStall.isBookable ? (
            <div className="p-5 space-y-4">
              <div className="p-4 rounded-lg bg-slate-100 border border-slate-300 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-slate-700 shrink-0 mt-0.5" />
                <div className="text-sm text-slate-800 space-y-1">
                  <p className="font-semibold">Blocked / Non-Bookable Stall</p>
                  <p className="text-slate-600">
                    {activeStall.restrictionReason ??
                      'This stall is marked unavailable in the official Pushp Baal Mela 6.0 layout and pricing chart.'}
                  </p>
                </div>
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          ) : mode === 'view' && existingBooking ? (
            <div className="p-5 space-y-5">
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div>
                  <dt className="text-xs font-medium text-slate-500">Stall Number</dt>
                  <dd className="mt-1 font-mono-tabular font-bold text-slate-900">
                    Stall {existingBooking.stallNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Category</dt>
                  <dd className="mt-1 font-semibold text-slate-900">{existingBooking.category}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Booking Date</dt>
                  <dd className="mt-1 font-mono-tabular text-slate-900">
                    {formatBookingDateDisplay(existingBooking.bookingDate)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Stall Owner Name</dt>
                  <dd className="mt-1 font-semibold text-slate-900">{existingBooking.ownerName}</dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Mobile Number</dt>
                  <dd className="mt-1 font-mono-tabular text-slate-900">
                    {existingBooking.mobileNumber}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Payment Status</dt>
                  <dd className="mt-1 font-semibold text-slate-900">
                    {existingBooking.paymentStatus}
                  </dd>
                </div>
                <div className="sm:col-span-3">
                  <dt className="text-xs font-medium text-slate-500">Items / Products to be Sold</dt>
                  <dd className="mt-1 text-slate-800 bg-slate-50 border border-slate-200 rounded-lg p-3">
                    {existingBooking.itemsToBeSold}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Stall Price</dt>
                  <dd className="mt-1 font-mono-tabular font-semibold">
                    {formatInr(existingBooking.stallPrice)}
                  </dd>
                </div>
                {isExtraFacilityAllowedForCategory(existingBooking.category) && (
                  <>
                    <div>
                      <dt className="text-xs font-medium text-slate-500">Extra Table</dt>
                      <dd className="mt-1 font-semibold text-slate-900">
                        {existingBooking.extraTables > 0 ? `Yes (+${formatInr(EXTRA_TABLE_CHARGE)})` : 'No'}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium text-slate-500">Extra Electric Point</dt>
                      <dd className="mt-1 font-semibold text-slate-900">
                        {existingBooking.extraElectricPoints > 0
                          ? `Yes (+${formatInr(EXTRA_ELECTRIC_CHARGE)})`
                          : 'No'}
                      </dd>
                    </div>
                  </>
                )}
                <div>
                  <dt className="text-xs font-medium text-slate-500">Total Amount</dt>
                  <dd className="mt-1 font-mono-tabular font-bold text-slate-900">
                    {formatInr(existingBooking.totalAmount)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Amount Received</dt>
                  <dd className="mt-1 font-mono-tabular font-semibold text-emerald-800">
                    {formatInr(existingBooking.amountReceived)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-slate-500">Balance Amount</dt>
                  <dd className="mt-1 font-mono-tabular font-semibold text-amber-900">
                    {formatInr(existingBooking.balanceAmount)}
                  </dd>
                </div>
                {existingBooking.remarks && (
                  <div className="sm:col-span-3">
                    <dt className="text-xs font-medium text-slate-500">Additional Remarks</dt>
                    <dd className="mt-1 text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-2.5">
                      {existingBooking.remarks}
                    </dd>
                  </div>
                )}
              </dl>

              <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  Close
                </button>
                <button
                  type="button"
                  onClick={() => setMode('confirm-cancel')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-red-700 bg-red-50 border border-red-200 hover:bg-red-100 rounded-lg transition-colors"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Cancel Booking</span>
                </button>
                <button
                  type="button"
                  onClick={() => setMode('edit')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors"
                >
                  <Pencil className="w-4 h-4" />
                  <span>Edit Booking</span>
                </button>
              </div>
            </div>
          ) : mode === 'confirm-cancel' && (originalBooking || existingBooking) ? (
            <div className="p-5 space-y-4">
              <div className="p-4 rounded-lg bg-red-50 border border-red-200 text-sm text-red-900 space-y-1.5">
                <p className="font-semibold">Confirm Booking Cancellation</p>
                <p>
                  Are you sure you want to cancel the booking for{' '}
                  <span className="font-bold">
                    Stall {(originalBooking ?? existingBooking)!.stallNumber}
                  </span>{' '}
                  ({(originalBooking ?? existingBooking)!.ownerName})? This will restore the stall
                  to its original available colour on the ground layout.
                </p>
              </div>

              {formError && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => (initialMode === 'confirm-cancel' ? onClose() : setMode('view'))}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  Keep Booking
                </button>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmCancel}
                  className="px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 disabled:opacity-50 rounded-lg transition-colors"
                >
                  {submitting ? 'Cancelling...' : 'Confirm Cancel Booking'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={validateAndSubmit} className="p-5 space-y-4">
              {mode === 'create' && availableStallNumbers.length === 0 ? (
                <div className="p-4 rounded-lg bg-slate-100 border border-slate-300 text-sm text-slate-700">
                  All bookable stalls are currently booked. Cancel an existing booking before adding a
                  new one.
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="booking-stall-number"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Stall Number
                      </label>
                      <select
                        id="booking-stall-number"
                        value={selectedStallNumber}
                        disabled={mode === 'create' && Boolean(initialStall)}
                        onChange={(e) => {
                          const nextNum = Number(e.target.value);
                          setSelectedStallNumber(nextNum);
                          if (!isExtraFacilityAllowedForCategory(getFixedCategoryForStall(nextNum))) {
                            setHasExtraTable(false);
                            setHasExtraElectric(false);
                          }
                        }}
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg text-slate-900 disabled:bg-slate-100 disabled:text-slate-700 focus:outline-none focus:ring-2 focus:ring-slate-900"
                      >
                        {(mode === 'create' ? availableStallNumbers : editableStallOptions).map(
                          (num) => {
                            const info = STALLS_BY_NUMBER[num];
                            return (
                              <option key={num} value={num}>
                                Stall {num} — {info.category} ({info.stallType} ·{' '}
                                {formatInr(info.price)})
                              </option>
                            );
                          },
                        )}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="booking-category"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Category (Fixed) & Official Price
                      </label>
                      <div className="relative">
                        <input
                          id="booking-category"
                          type="text"
                          readOnly
                          value={`${fixedCategory} · ${formatInr(financials.stallPrice)}`}
                          aria-readonly="true"
                          className="w-full pl-3 pr-9 py-2 text-sm font-semibold bg-slate-100 border border-slate-300 rounded-lg text-slate-700 cursor-not-allowed focus:outline-none"
                        />
                        <Lock
                          className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
                          aria-hidden="true"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="booking-owner-name"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Stall Owner Name
                      </label>
                      <input
                        id="booking-owner-name"
                        type="text"
                        required
                        maxLength={100}
                        value={ownerName}
                        onChange={(e) => setOwnerName(e.target.value)}
                        placeholder="Enter full name of stall owner"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="booking-mobile-number"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Mobile Number
                      </label>
                      <input
                        id="booking-mobile-number"
                        type="tel"
                        required
                        inputMode="numeric"
                        value={mobileNumber}
                        onChange={(e) => setMobileNumber(e.target.value)}
                        placeholder="10-digit mobile number"
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="booking-items"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Items / Products to be Sold
                    </label>
                    <textarea
                      id="booking-items"
                      required
                      rows={2}
                      maxLength={300}
                      value={itemsToBeSold}
                      onChange={(e) => setItemsToBeSold(e.target.value)}
                      placeholder="e.g. Clothes, Toys, Jewellery, Food Items, Snacks, Games"
                      className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
                    />
                  </div>

                  {/* Extra Facilities (Optional Yes/No, max 1 each — hidden for Food stalls) */}
                  {extrasAllowed && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
                      <div>
                        <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Extra Table (Optional · +{formatInr(EXTRA_TABLE_CHARGE)})
                        </span>
                        <div className="grid grid-cols-2 gap-2" role="group" aria-label="Extra Table selection">
                          <button
                            type="button"
                            aria-pressed={!hasExtraTable}
                            onClick={() => setHasExtraTable(false)}
                            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors ${
                              !hasExtraTable
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            No
                          </button>
                          <button
                            type="button"
                            aria-pressed={hasExtraTable}
                            onClick={() => setHasExtraTable(true)}
                            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors ${
                              hasExtraTable
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            Yes (+{formatInr(EXTRA_TABLE_CHARGE)})
                          </button>
                        </div>
                      </div>

                      <div>
                        <span className="block text-xs font-semibold text-slate-700 mb-1.5">
                          Extra Electric Point (Optional · +{formatInr(EXTRA_ELECTRIC_CHARGE)})
                        </span>
                        <div
                          className="grid grid-cols-2 gap-2"
                          role="group"
                          aria-label="Extra Electric Point selection"
                        >
                          <button
                            type="button"
                            aria-pressed={!hasExtraElectric}
                            onClick={() => setHasExtraElectric(false)}
                            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors ${
                              !hasExtraElectric
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            No
                          </button>
                          <button
                            type="button"
                            aria-pressed={hasExtraElectric}
                            onClick={() => setHasExtraElectric(true)}
                            className={`px-3 py-2 text-xs sm:text-sm font-semibold rounded-lg border transition-colors ${
                              hasExtraElectric
                                ? 'bg-slate-900 text-white border-slate-900'
                                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                            }`}
                          >
                            Yes (+{formatInr(EXTRA_ELECTRIC_CHARGE)})
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Financial Summary & Payment Inputs */}
                  <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                    <div>
                      <span className="block text-[11px] font-medium text-slate-500">
                        Total Amount
                      </span>
                      <span className="mt-1 block text-base font-extrabold font-mono-tabular text-slate-900">
                        {formatInr(financials.totalAmount)}
                      </span>
                    </div>

                    <div>
                      <label
                        htmlFor="booking-amount-received"
                        className="block text-xs font-semibold text-slate-700 mb-1"
                      >
                        Amount Received (₹)
                      </label>
                      <input
                        id="booking-amount-received"
                        type="number"
                        min={0}
                        max={financials.totalAmount}
                        value={amountReceived}
                        onChange={(e) =>
                          setAmountReceived(
                            Math.max(0, Math.round(Number(e.target.value) || 0)),
                          )
                        }
                        className="w-full px-3 py-1.5 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div>
                      <span className="block text-[11px] font-medium text-slate-500">
                        Balance Amount
                      </span>
                      <span className="mt-1 block text-base font-bold font-mono-tabular text-amber-900">
                        {formatInr(financials.balanceAmount)}
                      </span>
                    </div>

                    <div>
                      <span className="block text-[11px] font-medium text-slate-500">
                        Payment Status
                      </span>
                      <span
                        className={`mt-1 inline-block px-2.5 py-0.5 text-xs font-bold rounded ${
                          financials.paymentStatus === 'Paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : financials.paymentStatus === 'Partially Paid'
                            ? 'bg-amber-100 text-amber-900'
                            : 'bg-red-100 text-red-800'
                        }`}
                      >
                        {financials.paymentStatus}
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="booking-date"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Booking Date
                      </label>
                      <input
                        id="booking-date"
                        type="date"
                        value={bookingDate}
                        onChange={(e) => setBookingDate(e.target.value)}
                        className="w-full px-3 py-2 text-sm font-mono-tabular bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="booking-remarks"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Additional Remarks
                      </label>
                      <input
                        id="booking-remarks"
                        type="text"
                        maxLength={300}
                        value={remarks}
                        onChange={(e) => setRemarks(e.target.value)}
                        placeholder="Optional payment / setup notes"
                        className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900"
                      />
                    </div>
                  </div>
                </>
              )}

              {formError && (
                <p className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                  {formError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
                >
                  Close
                </button>
                {!(mode === 'create' && availableStallNumbers.length === 0) && (
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 disabled:opacity-50 rounded-lg transition-colors"
                  >
                    {submitting
                      ? 'Saving...'
                      : mode === 'edit'
                      ? 'UPDATE BOOKING'
                      : 'SAVE BOOKING'}
                  </button>
                )}
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
