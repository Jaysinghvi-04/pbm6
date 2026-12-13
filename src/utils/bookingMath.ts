import { getFixedCategoryForStall, STALLS_BY_NUMBER } from '../data/stallsCatalog';
import type { BookingCategory, PaymentStatus, StallPricingCategory } from '../types';

export const EXTRA_TABLE_CHARGE = 300;
export const EXTRA_ELECTRIC_CHARGE = 200;

export function getOfficialStallPrice(stallNumber: number): number {
  const stall = STALLS_BY_NUMBER[stallNumber];
  return stall && typeof stall.price === 'number' ? stall.price : 0;
}

export function isExtraFacilityAllowedForCategory(
  category: BookingCategory | StallPricingCategory,
): boolean {
  return category !== 'Food' && category !== '—';
}

export function isExtraFacilityAllowedForStall(stallNumber: number): boolean {
  const stall = STALLS_BY_NUMBER[stallNumber];
  if (!stall || !stall.isBookable) return false;
  return isExtraFacilityAllowedForCategory(stall.category);
}

export function sanitizeNonNegativeInt(value: unknown, max = 100000): number {
  const n = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(max, Math.round(n));
}

export function computePaymentStatus(totalAmount: number, amountReceived: number): PaymentStatus {
  if (amountReceived >= totalAmount) {
    return 'Paid';
  }
  if (amountReceived > 0) {
    return 'Partially Paid';
  }
  return 'Pending';
}

export function calculateBookingFinancialsFromSelection(params: {
  stallNumber: number;
  hasExtraTable?: boolean;
  hasExtraElectric?: boolean;
  amountReceived?: number;
}) {
  const stallPrice = getOfficialStallPrice(params.stallNumber);
  const category = getFixedCategoryForStall(params.stallNumber);
  const extrasAllowed = isExtraFacilityAllowedForCategory(category);

  const extraTables = extrasAllowed && params.hasExtraTable ? 1 : 0;
  const extraElectricPoints = extrasAllowed && params.hasExtraElectric ? 1 : 0;
  const extraTableCharges = extraTables * EXTRA_TABLE_CHARGE;
  const extraElectricCharges = extraElectricPoints * EXTRA_ELECTRIC_CHARGE;

  const totalAmount = stallPrice + extraTableCharges + extraElectricCharges;
  const amountReceived = Math.min(
    totalAmount,
    sanitizeNonNegativeInt(params.amountReceived, 300000),
  );
  const balanceAmount = totalAmount - amountReceived;
  const paymentStatus = computePaymentStatus(totalAmount, amountReceived);

  return {
    stallPrice,
    extraTables,
    extraElectricPoints,
    extraTableCharges,
    extraElectricCharges,
    totalAmount,
    amountReceived,
    balanceAmount,
    paymentStatus,
  };
}

export function calculateBookingFinancials(params: {
  stallNumber: number;
  extraTables?: number;
  extraElectricPoints?: number;
  extraTableCharges?: number;
  extraElectricCharges?: number;
  amountReceived?: number;
}) {
  const stallPrice = getOfficialStallPrice(params.stallNumber);
  const category = getFixedCategoryForStall(params.stallNumber);
  const extrasAllowed = isExtraFacilityAllowedForCategory(category);

  // Food stalls never incur extra table or extra electric point charges
  if (!extrasAllowed) {
    const amountReceived = Math.min(
      stallPrice,
      sanitizeNonNegativeInt(params.amountReceived, 300000),
    );
    return {
      stallPrice,
      extraTables: 0,
      extraElectricPoints: 0,
      extraTableCharges: 0,
      extraElectricCharges: 0,
      totalAmount: stallPrice,
      amountReceived,
      balanceAmount: stallPrice - amountReceived,
      paymentStatus: computePaymentStatus(stallPrice, amountReceived),
    };
  }

  // Preserve stored legacy extra fields internally when reading existing Firestore records
  const rawTables = sanitizeNonNegativeInt(params.extraTables, 50);
  const rawElectric = sanitizeNonNegativeInt(params.extraElectricPoints, 50);
  const hasExplicitTableCharge = typeof params.extraTableCharges === 'number';
  const hasExplicitElectricCharge = typeof params.extraElectricCharges === 'number';

  const extraTables = rawTables > 0 ? Math.min(1, rawTables) : 0;
  const extraElectricPoints = rawElectric > 0 ? Math.min(1, rawElectric) : 0;
  const extraTableCharges = hasExplicitTableCharge
    ? sanitizeNonNegativeInt(params.extraTableCharges, 100000)
    : extraTables * EXTRA_TABLE_CHARGE;
  const extraElectricCharges = hasExplicitElectricCharge
    ? sanitizeNonNegativeInt(params.extraElectricCharges, 100000)
    : extraElectricPoints * EXTRA_ELECTRIC_CHARGE;

  const totalAmount = stallPrice + extraTableCharges + extraElectricCharges;
  const amountReceived = Math.min(
    totalAmount,
    sanitizeNonNegativeInt(params.amountReceived, 300000),
  );
  const balanceAmount = totalAmount - amountReceived;
  const paymentStatus = computePaymentStatus(totalAmount, amountReceived);

  return {
    stallPrice,
    extraTables,
    extraElectricPoints,
    extraTableCharges,
    extraElectricCharges,
    totalAmount,
    amountReceived,
    balanceAmount,
    paymentStatus,
  };
}

export function normalizeIndianMobile(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits;
}

export function isValidIndianMobile(raw: string): boolean {
  const cleaned = normalizeIndianMobile(raw);
  return /^[6-9][0-9]{9}$/.test(cleaned);
}

export function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function toIsoDateFromDate(date: Date | null): string {
  if (!date || Number.isNaN(date.getTime())) return '';
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatBookingDateDisplay(isoDate: string): string {
  if (!isoDate) return '—';
  const match = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return isoDate;
  return `${match[3]}/${match[2]}/${match[1]}`;
}
