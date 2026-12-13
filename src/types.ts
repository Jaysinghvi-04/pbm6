export type BookingCategory = 'Shopping' | 'Opposite Food Zone' | 'Food' | 'Games';

export type StallPricingCategory =
  | 'Shopping'
  | 'Food'
  | 'Games'
  | 'Opposite Food Zone'
  | '—';

export type StallType = 'Regular' | 'Corner' | '—';

export type PaymentStatus = 'Paid' | 'Partially Paid' | 'Pending';

export type DeskMirror = 'left' | 'right';
export type DeskEdge = 'bottom' | 'top' | 'right';
export type DeskLayout = 'l-standard' | 'l-tall' | 'double-horizontal' | 'l-with-bottom-bar';

export interface StallCatalogItem {
  stallNumber: number;
  category: StallPricingCategory;
  stallType: StallType;
  price: number | null;
  originalMapColour: string;
  isBookable: boolean;
  restrictionReason?: string;
  // Exact PDF Page 1 SVG layout geometry (in 2048x961 coordinate space)
  cx: number;
  cy: number;
  width: number;
  height: number;
  rotate: number;
  deskEdge: DeskEdge;
  deskMirror: DeskMirror;
  deskLayout: DeskLayout;
}

export interface BookingRecord {
  id: string;
  stallNumber: number;
  ownerName: string;
  mobileNumber: string;
  category: BookingCategory;
  stallPrice: number;
  itemsToBeSold: string;
  extraTables: number;
  extraElectricPoints: number;
  extraTableCharges: number;
  extraElectricCharges: number;
  totalAmount: number;
  amountReceived: number;
  balanceAmount: number;
  paymentStatus: PaymentStatus;
  bookingDate: string;
  remarks: string;
  createdAt: Date | null;
  updatedAt: Date | null;
  createdBy: string;
  createdByName: string;
  updatedBy: string;
  updatedByName: string;
}

export interface BookingFormPayload {
  stallNumber: number;
  ownerName: string;
  mobileNumber: string;
  category: BookingCategory;
  stallPrice: number;
  itemsToBeSold: string;
  extraTables: number;
  extraElectricPoints: number;
  extraTableCharges: number;
  extraElectricCharges: number;
  totalAmount: number;
  amountReceived: number;
  balanceAmount: number;
  paymentStatus: PaymentStatus;
  bookingDate: string;
  remarks: string;
}


