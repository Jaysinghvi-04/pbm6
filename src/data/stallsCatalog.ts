import type { BookingCategory, StallCatalogItem } from '../types';

const STALL_W = 73;
const STALL_H = 62;
const STEP_X = 79.4;

// Official available stall fill colour from Page 1 of PBM 6.0 Layout & Pricing.pdf
export const ORIGINAL_STALL_FILL = '#D8F9E2';
export const ORIGINAL_STALL_STROKE = '#32945B';
export const ORIGINAL_DESK_FILL = '#F4E5CE';
export const ORIGINAL_DESK_STROKE = '#7F7F67';

// Exact 58-stall catalog from Page 1 (geometry) & Page 2 (pricing/categories) of PBM 6.0 Layout & Pricing.pdf
const RAW_PRICING: Record<
  number,
  {
    category: StallCatalogItem['category'];
    stallType: StallCatalogItem['stallType'];
    price: number | null;
    isBookable: boolean;
    restrictionReason?: string;
  }
> = {
  1: {
    category: '—',
    stallType: '—',
    price: null,
    isBookable: false,
    restrictionReason: 'Stall 1 is on hold and unavailable for booking.',
  },
  2: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  3: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  4: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  5: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  6: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  7: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  8: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  9: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  10: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  11: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  12: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  13: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  14: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  15: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  16: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  17: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  18: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  19: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  20: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  21: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  22: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  23: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  24: { category: 'Shopping', stallType: 'Corner', price: 5500, isBookable: true },
  25: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  26: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  27: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  28: {
    category: '—',
    stallType: '—',
    price: null,
    isBookable: false,
    restrictionReason: 'Stall 28 is designated as non-bookable.',
  },
  29: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  30: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  31: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  32: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  33: { category: 'Shopping', stallType: 'Corner', price: 5000, isBookable: true },
  34: { category: 'Shopping', stallType: 'Corner', price: 5000, isBookable: true },
  35: { category: 'Opposite Food Zone', stallType: 'Regular', price: 3800, isBookable: true },
  36: { category: 'Opposite Food Zone', stallType: 'Regular', price: 3800, isBookable: true },
  37: { category: 'Opposite Food Zone', stallType: 'Regular', price: 3800, isBookable: true },
  38: { category: 'Opposite Food Zone', stallType: 'Regular', price: 3800, isBookable: true },
  39: {
    category: '—',
    stallType: '—',
    price: null,
    isBookable: false,
    restrictionReason: 'Stall 39 has no pricing/category listed in the official PDF and is unavailable for booking.',
  },
  40: { category: 'Opposite Food Zone', stallType: 'Regular', price: 3800, isBookable: true },
  41: { category: 'Opposite Food Zone', stallType: 'Regular', price: 3800, isBookable: true },
  42: { category: 'Opposite Food Zone', stallType: 'Regular', price: 3800, isBookable: true },
  43: { category: 'Shopping', stallType: 'Corner', price: 6500, isBookable: true },
  44: { category: 'Food', stallType: 'Regular', price: 2500, isBookable: true },
  45: { category: 'Food', stallType: 'Regular', price: 2500, isBookable: true },
  46: { category: 'Food', stallType: 'Regular', price: 2500, isBookable: true },
  47: { category: 'Food', stallType: 'Regular', price: 2500, isBookable: true },
  48: { category: 'Food', stallType: 'Regular', price: 2500, isBookable: true },
  49: { category: 'Food', stallType: 'Regular', price: 2500, isBookable: true },
  50: { category: 'Food', stallType: 'Regular', price: 2500, isBookable: true },
  51: { category: 'Food', stallType: 'Regular', price: 2500, isBookable: true },
  52: { category: 'Food', stallType: 'Regular', price: 2500, isBookable: true },
  53: { category: 'Food', stallType: 'Regular', price: 2500, isBookable: true },
  54: { category: 'Shopping', stallType: 'Corner', price: 5000, isBookable: true },
  55: { category: 'Shopping', stallType: 'Regular', price: 3300, isBookable: true },
  56: { category: 'Games', stallType: 'Regular', price: 1100, isBookable: true },
  57: { category: 'Games', stallType: 'Regular', price: 1100, isBookable: true },
  58: {
    category: '—',
    stallType: '—',
    price: null,
    isBookable: false,
    restrictionReason: 'Stall 58 has no pricing/category listed in the official PDF and is unavailable for booking.',
  },
};

function makeStall(
  stallNumber: number,
  cx: number,
  cy: number,
  rotate: number,
  deskEdge: StallCatalogItem['deskEdge'],
  deskMirror: StallCatalogItem['deskMirror'],
  deskLayout: StallCatalogItem['deskLayout'] = 'l-standard',
): StallCatalogItem {
  const info = RAW_PRICING[stallNumber];
  return {
    stallNumber,
    category: info.category,
    stallType: info.stallType,
    price: info.price,
    originalMapColour: ORIGINAL_STALL_FILL,
    isBookable: info.isBookable,
    restrictionReason: info.restrictionReason,
    cx,
    cy,
    width: STALL_W,
    height: STALL_H,
    rotate,
    deskEdge,
    deskMirror,
    deskLayout,
  };
}

// Slanted West Courtyard wall stalls 1..6 (rotated -64.66 deg parallel to the slanted wall)
const slantedStalls: StallCatalogItem[] = [
  makeStall(1, 141.9, 558.9, -64.66, 'bottom', 'left'),
  makeStall(2, 175.9, 487.1, -64.66, 'bottom', 'right'),
  makeStall(3, 209.9, 415.3, -64.66, 'bottom', 'left'),
  makeStall(4, 243.9, 343.5, -64.66, 'bottom', 'right'),
  makeStall(5, 278.0, 271.7, -64.66, 'bottom', 'left'),
  makeStall(6, 312.0, 199.9, -64.66, 'bottom', 'right'),
  makeStall(7, 374.0, 114.0, -29.0, 'bottom', 'left'),
];

// Top row stalls 8..23 (left to right, x = 462.5 + idx * 79.4, y = 106.5)
const topRowStalls: StallCatalogItem[] = Array.from({ length: 16 }, (_, idx) => {
  const stallNumber = 8 + idx;
  return makeStall(
    stallNumber,
    462.5 + idx * STEP_X,
    106.5,
    0,
    'bottom',
    idx % 2 === 0 ? 'left' : 'right',
  );
});

// Center island top row stalls 33 down to 24 (left to right, aligned with stalls 13..22)
const centerTopStalls: StallCatalogItem[] = Array.from({ length: 10 }, (_, idx) => {
  const stallNumber = 33 - idx;
  return makeStall(
    stallNumber,
    462.5 + (5 + idx) * STEP_X,
    349.0,
    0,
    'top',
    idx % 2 === 0 ? 'left' : 'right',
  );
});

// Center island bottom row stalls 34 to 43 (left to right, aligned with stalls 13..22)
const centerBottomStalls: StallCatalogItem[] = Array.from({ length: 10 }, (_, idx) => {
  const stallNumber = 34 + idx;
  return makeStall(
    stallNumber,
    462.5 + (5 + idx) * STEP_X,
    414.0,
    0,
    'bottom',
    idx % 2 === 0 ? 'left' : 'right',
  );
});

// Lower-right row stalls 53 down to 44 (top L-counter alternating left/right + bottom horizontal table)
const lowerRightStalls: StallCatalogItem[] = Array.from({ length: 10 }, (_, idx) => {
  const stallNumber = 53 - idx;
  return makeStall(
    stallNumber,
    462.5 + (6 + idx) * STEP_X,
    681.0,
    0,
    'top',
    idx % 2 === 0 ? 'left' : 'right',
    'l-with-bottom-bar',
  );
});

// Lower-left row stalls 58 down to 54 (58: top-left L, 57-56: double horizontal bars, 55: top-left L, 54: top-right L)
const lowerLeftStalls: StallCatalogItem[] = Array.from({ length: 5 }, (_, idx) => {
  const stallNumber = 58 - idx;
  const deskLayout: StallCatalogItem['deskLayout'] =
    stallNumber === 58 || stallNumber === 55 || stallNumber === 54
      ? 'l-tall'
      : 'double-horizontal';
  const deskMirror: StallCatalogItem['deskMirror'] = stallNumber === 54 ? 'right' : 'left';
  return makeStall(
    stallNumber,
    391.0 + idx * STEP_X,
    579.0,
    0,
    'top',
    deskMirror,
    deskLayout,
  );
});

export const STALLS_CATALOG: StallCatalogItem[] = [
  ...slantedStalls,
  ...topRowStalls,
  ...centerTopStalls,
  ...centerBottomStalls,
  ...lowerRightStalls,
  ...lowerLeftStalls,
].sort((a, b) => a.stallNumber - b.stallNumber);

export const STALLS_BY_NUMBER: Record<number, StallCatalogItem> = Object.fromEntries(
  STALLS_CATALOG.map((stall) => [stall.stallNumber, stall]),
);

export const BOOKABLE_STALL_NUMBERS: number[] = STALLS_CATALOG.filter((s) => s.isBookable).map(
  (s) => s.stallNumber,
);

export function getFixedCategoryForStall(stallNumber: number): BookingCategory {
  const stall = STALLS_BY_NUMBER[stallNumber];
  if (!stall || stall.category === '—') {
    return 'Shopping';
  }
  return stall.category;
}

export function formatInr(amount: number | null): string {
  if (amount === null) return '—';
  return `₹${amount.toLocaleString('en-IN')}`;
}
