import React, { useMemo, useRef, useState } from 'react';
import { ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import {
  ORIGINAL_DESK_FILL,
  ORIGINAL_DESK_STROKE,
  ORIGINAL_STALL_FILL,
  ORIGINAL_STALL_STROKE,
  STALLS_CATALOG,
} from '../data/stallsCatalog';
import type { BookingRecord, StallCatalogItem } from '../types';

interface GroundLayoutProps {
  bookingsByStall: Record<number, BookingRecord>;
  selectedStallNumber: number | null;
  onSelectStall: (stall: StallCatalogItem) => void;
}

function getDeskPaths(
  width: number,
  height: number,
  edge: 'bottom' | 'top' | 'right',
  mirror: 'left' | 'right',
  layout: StallCatalogItem['deskLayout'],
): string[] {
  const pad = 4;
  const hw = width / 2;
  const hh = height / 2;

  if (layout === 'double-horizontal') {
    const barH = 9;
    const halfBarW = 22;
    const yTop = -hh + pad;
    const yBottomBar = hh - pad - barH;
    return [
      `M ${-halfBarW} ${yTop} H ${halfBarW} V ${yTop + barH} H ${-halfBarW} Z`,
      `M ${-halfBarW} ${yBottomBar} H ${halfBarW} V ${yBottomBar + barH} H ${-halfBarW} Z`,
    ];
  }

  if (layout === 'l-tall') {
    const armThick = 10;
    const yTop = -hh + pad;
    const yInner = yTop + armThick;
    const yBottom = hh - pad;
    if (mirror === 'left') {
      const xLeft = -hw + pad;
      const xInner = xLeft + armThick;
      const xRight = hw - pad - 18;
      return [
        `M ${xLeft} ${yBottom} L ${xInner} ${yBottom} L ${xInner} ${yInner} L ${xRight} ${yInner} L ${xRight} ${yTop} L ${xLeft} ${yTop} Z`,
      ];
    }
    const xRight = hw - pad;
    const xInner = xRight - armThick;
    const xLeft = -hw + pad + 18;
    return [
      `M ${xRight} ${yBottom} L ${xInner} ${yBottom} L ${xInner} ${yInner} L ${xLeft} ${yInner} L ${xLeft} ${yTop} L ${xRight} ${yTop} Z`,
    ];
  }

  if (layout === 'l-with-bottom-bar') {
    const armThick = 9.5;
    const barH = 9;
    const yTop = -hh + pad;
    const yInner = yTop + armThick;
    const yBarBottom = hh - pad;
    const yBarTop = yBarBottom - barH;
    const yArmBottom = yBarTop - 5.5;
    if (mirror === 'left') {
      const xLeft = -hw + pad;
      const xInner = xLeft + armThick;
      const xTopRight = hw - pad - 20;
      const xBarRight = xLeft + 54;
      return [
        `M ${xLeft} ${yArmBottom} L ${xInner} ${yArmBottom} L ${xInner} ${yInner} L ${xTopRight} ${yInner} L ${xTopRight} ${yTop} L ${xLeft} ${yTop} Z`,
        `M ${xLeft} ${yBarTop} H ${xBarRight} V ${yBarBottom} H ${xLeft} Z`,
      ];
    }
    const xRight = hw - pad;
    const xInner = xRight - armThick;
    const xTopLeft = -hw + pad + 20;
    const xBarLeft = xRight - 54;
    return [
      `M ${xRight} ${yArmBottom} L ${xInner} ${yArmBottom} L ${xInner} ${yInner} L ${xTopLeft} ${yInner} L ${xTopLeft} ${yTop} L ${xRight} ${yTop} Z`,
      `M ${xBarLeft} ${yBarTop} H ${xRight} V ${yBarBottom} H ${xBarLeft} Z`,
    ];
  }

  // Standard L-shaped counter (Stalls 1..43)
  const armThick = 11;
  const shortLen = 28;

  if (edge === 'bottom') {
    const yBottom = hh - pad;
    const yInner = yBottom - armThick;
    if (mirror === 'left') {
      const xLeft = -hw + pad;
      const xInner = xLeft + armThick;
      const xRight = hw - pad - 12;
      const yTop = yBottom - shortLen;
      return [
        `M ${xLeft} ${yTop} L ${xInner} ${yTop} L ${xInner} ${yInner} L ${xRight} ${yInner} L ${xRight} ${yBottom} L ${xLeft} ${yBottom} Z`,
      ];
    } else {
      const xRight = hw - pad;
      const xInner = xRight - armThick;
      const xLeft = -hw + pad + 12;
      const yTop = yBottom - shortLen;
      return [
        `M ${xRight} ${yTop} L ${xInner} ${yTop} L ${xInner} ${yInner} L ${xLeft} ${yInner} L ${xLeft} ${yBottom} L ${xRight} ${yBottom} Z`,
      ];
    }
  }

  // edge === 'top'
  const yTop = -hh + pad;
  const yInner = yTop + armThick;
  if (mirror === 'left') {
    const xLeft = -hw + pad;
    const xInner = xLeft + armThick;
    const xRight = hw - pad - 12;
    const yBottom = yTop + shortLen;
    return [
      `M ${xLeft} ${yBottom} L ${xInner} ${yBottom} L ${xInner} ${yInner} L ${xRight} ${yInner} L ${xRight} ${yTop} L ${xLeft} ${yTop} Z`,
    ];
  } else {
    const xRight = hw - pad;
    const xInner = xRight - armThick;
    const xLeft = -hw + pad + 12;
    const yBottom = yTop + shortLen;
    return [
      `M ${xRight} ${yBottom} L ${xInner} ${yBottom} L ${xInner} ${yInner} L ${xLeft} ${yInner} L ${xLeft} ${yTop} L ${xRight} ${yTop} Z`,
    ];
  }
}

export const GroundLayout: React.FC<GroundLayoutProps> = ({
  bookingsByStall,
  selectedStallNumber,
  onSelectStall,
}) => {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const audienceSeats = useMemo(() => {
    const seats: { x: number; y: number }[] = [];
    const cols = [1718, 1732, 1746, 1760, 1774];
    const rowsTop = [322, 336, 350, 364, 378, 392];
    const rowsBottom = [418, 432, 446, 460, 474, 488];
    for (const y of [...rowsTop, ...rowsBottom]) {
      for (const x of cols) {
        seats.push({ x, y });
      }
    }
    return seats;
  }, []);

  const handleZoomIn = () => setZoom((z) => Math.min(2.6, Number((z + 0.3).toFixed(2))));
  const handleZoomOut = () => {
    setZoom((z) => {
      const next = Math.max(1, Number((z - 0.3).toFixed(2)));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };
  const handleReset = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    if ((e.target as HTMLElement).closest('[data-stall-button="true"]')) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
      moved: false,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || !dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragStartRef.current.moved = true;
    }
    setPan({
      x: Math.max(-650, Math.min(650, dragStartRef.current.panX + dx)),
      y: Math.max(-350, Math.min(350, dragStartRef.current.panY + dy)),
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  return (
    <section
      id="ground-layout"
      aria-labelledby="ground-layout-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2
            id="ground-layout-heading"
            className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight"
          >
            1. Ground Layout
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Click any stall to view details, add a booking, edit details, or cancel a booking.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto">
          <div className="inline-flex items-center border border-slate-200 rounded-lg bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 1}
              aria-label="Zoom out ground layout"
              className="p-2 text-slate-700 hover:text-slate-900 hover:bg-white rounded-md disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="px-2 text-xs font-mono-tabular font-medium text-slate-700 min-w-[46px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 2.6}
              aria-label="Zoom in ground layout"
              className="p-2 text-slate-700 hover:text-slate-900 hover:bg-white rounded-md disabled:opacity-40 disabled:pointer-events-none transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset ground layout zoom"
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Interactive SVG Viewport — horizontally scrollable on small mobile at 100%, zoom/pan supported */}
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={`relative w-full overflow-x-auto overflow-y-hidden bg-white select-none ${
          zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : ''
        }`}
      >
        <div
          className="min-w-[820px] w-full transition-transform duration-150 ease-out origin-center"
          style={{
            transform: `translate3d(${pan.x}px, ${pan.y}px, 0) scale(${zoom})`,
          }}
        >
          <svg
            viewBox="0 0 2048 961"
            className="w-full h-auto block"
            role="img"
            aria-label="Pushp Baal Mela 6.0 Interactive Ground Layout"
          >
            <defs>
              <pattern
                id="children-zone-hatch"
                width="14"
                height="14"
                patternTransform="rotate(45 0 0)"
                patternUnits="userSpaceOnUse"
              >
                <line x1="0" y1="0" x2="0" y2="14" stroke="#32945B" strokeWidth="2.5" />
              </pattern>
              <marker
                id="entry-arrowhead"
                markerWidth="10"
                markerHeight="10"
                refX="7"
                refY="5"
                orient="auto"
              >
                <path d="M 0 1 L 8 5 L 0 9 z" fill="#0F172A" />
              </marker>
            </defs>

            {/* Clean White Paper Background */}
            <rect x="0" y="0" width="2048" height="961" fill="#FFFFFF" />

            {/* Outer Venue Boundary Walls (exact geometry from PDF Page 1) */}
            {/* Top wall + Right wall + Bottom-right up to Entry 2 */}
            <polyline
              points="78,615 336,70 1964,70 1964,756 1740,756"
              fill="none"
              stroke="#1E293B"
              strokeWidth="4.5"
              strokeLinejoin="miter"
            />
            {/* Bottom-left wall from West corner across Stalls 58..54 */}
            <line x1="78" y1="615" x2="750" y2="615" stroke="#1E293B" strokeWidth="4.5" />
            {/* Framing border around Stalls 58..54 */}
            <rect
              x="350"
              y="543"
              width="399"
              height="70"
              rx="2"
              fill="none"
              stroke="#475569"
              strokeWidth="1.6"
            />
            {/* Step down around Hand Wash and across bottom-right stalls 53..44 to Entry 2 */}
            <polyline
              points="750,615 750,728 1705,728"
              fill="none"
              stroke="#1E293B"
              strokeWidth="4.5"
              strokeLinejoin="miter"
            />

            {/* Stage & Right Wing Vertical Divider */}
            <line x1="1797" y1="70" x2="1797" y2="295" stroke="#475569" strokeWidth="2" />
            <line
              x1="1797"
              y1="295"
              x2="1797"
              y2="506"
              stroke="#475569"
              strokeWidth="2"
              strokeDasharray="8 6"
            />
            <line x1="1797" y1="506" x2="1797" y2="607" stroke="#475569" strokeWidth="2" />

            {/* Stage Dashed Enclosure */}
            <rect
              x="1797"
              y="295"
              width="167"
              height="211"
              fill="none"
              stroke="#475569"
              strokeWidth="2"
              strokeDasharray="8 6"
            />

            {/* Stage Platform & Steps */}
            <rect
              x="1858"
              y="316"
              width="93"
              height="171"
              fill="#C7D2FE"
              stroke="#3730A3"
              strokeWidth="3.5"
            />
            {/* Stage side steps (top, bottom, left) */}
            <rect x="1882" y="299" width="22" height="17" fill="#C7D2FE" stroke="#3730A3" strokeWidth="1.5" />
            <rect x="1882" y="487" width="22" height="17" fill="#C7D2FE" stroke="#3730A3" strokeWidth="1.5" />
            <line x1="1882" y1="305" x2="1904" y2="305" stroke="#3730A3" strokeWidth="1.2" />
            <line x1="1882" y1="311" x2="1904" y2="311" stroke="#3730A3" strokeWidth="1.2" />
            <line x1="1882" y1="493" x2="1904" y2="493" stroke="#3730A3" strokeWidth="1.2" />
            <line x1="1882" y1="499" x2="1904" y2="499" stroke="#3730A3" strokeWidth="1.2" />
            <text
              x="1904.5"
              y="406"
              textAnchor="middle"
              fill="#1E1B4B"
              fontSize="16"
              fontWeight="700"
              letterSpacing="1.5"
            >
              STAGE
            </text>

            {/* Audience Zone */}
            <rect
              x="1707"
              y="307"
              width="121"
              height="194"
              fill="none"
              stroke="#475569"
              strokeWidth="2"
              strokeDasharray="8 6"
            />
            {audienceSeats.map((s, idx) => (
              <rect
                key={idx}
                x={s.x}
                y={s.y}
                width="10"
                height="9"
                rx="1.5"
                fill="#CBD5E1"
                stroke="#64748B"
                strokeWidth="1"
              />
            ))}
            {[336, 372, 412, 448].map((yPos, idx) => (
              <rect
                key={idx}
                x="1807"
                y={yPos}
                width="14"
                height="24"
                rx="2"
                fill="#E2E8F0"
                stroke="#64748B"
                strokeWidth="1.5"
              />
            ))}
            <text
              x="1747"
              y="409"
              textAnchor="middle"
              fill="#334155"
              fontSize="10"
              fontWeight="700"
              letterSpacing="1"
            >
              AUDIENCE
            </text>

            {/* Staircase above Children Game Zone */}
            <g stroke="#475569" strokeWidth="1.5" fill="#F8FAFC">
              <rect x="1907" y="553" width="57" height="54" />
              <line x1="1907" y1="564" x2="1964" y2="564" />
              <line x1="1907" y1="575" x2="1964" y2="575" />
              <line x1="1907" y1="586" x2="1964" y2="586" />
              <line x1="1907" y1="597" x2="1964" y2="597" />
            </g>

            {/* Children Game Zone */}
            <rect
              x="1797"
              y="607"
              width="167"
              height="149"
              fill="#D8F9E2"
              stroke="#32945B"
              strokeWidth="3"
            />
            <rect
              x="1964"
              y="607"
              width="51"
              height="149"
              fill="url(#children-zone-hatch)"
              stroke="#32945B"
              strokeWidth="2"
            />
            {/* 3 Small Game Booths at bottom of Children Game Zone */}
            {[1816, 1854, 1892].map((bx, idx) => (
              <rect
                key={idx}
                x={bx}
                y="717"
                width="30"
                height="29"
                rx="3"
                fill="#86EFAC"
                stroke="#166534"
                strokeWidth="1.8"
              />
            ))}
            <text
              x="1926"
              y="666"
              textAnchor="middle"
              fill="#14532D"
              fontSize="11"
              fontWeight="700"
              letterSpacing="0.5"
            >
              CHILDREN
            </text>
            <text
              x="1926"
              y="681"
              textAnchor="middle"
              fill="#14532D"
              fontSize="11"
              fontWeight="700"
              letterSpacing="0.5"
            >
              GAME
            </text>
            <text
              x="1926"
              y="696"
              textAnchor="middle"
              fill="#14532D"
              fontSize="11"
              fontWeight="700"
              letterSpacing="0.5"
            >
              ZONE
            </text>

            {/* Washroom (bottom-right outside Entry 2) */}
            <rect
              x="1740"
              y="810"
              width="216"
              height="122"
              fill="#FFFFFF"
              stroke="#334155"
              strokeWidth="2.8"
            />
            <text
              x="1848"
              y="876"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="17"
              fontWeight="700"
              letterSpacing="1.2"
            >
              WASHROOM
            </text>

            {/* Lucky Draw Box */}
            <rect
              x="1699"
              y="76"
              width="90"
              height="64"
              rx="3"
              fill="#FEF3C7"
              stroke="#B45309"
              strokeWidth="2.2"
              strokeDasharray="6 4"
            />
            <text
              x="1744"
              y="104"
              textAnchor="middle"
              fill="#78350F"
              fontSize="12"
              fontWeight="700"
            >
              LUCKY DRAW
            </text>
            <text
              x="1744"
              y="120"
              textAnchor="middle"
              fill="#78350F"
              fontSize="12"
              fontWeight="700"
            >
              BOX
            </text>

            {/* Hand Wash Area */}
            <rect
              x="755"
              y="646"
              width="120"
              height="77"
              rx="2"
              fill="#E0F2FE"
              stroke="#0369A1"
              strokeWidth="2.2"
            />
            <text
              x="815"
              y="683"
              textAnchor="middle"
              fill="#0C4A6E"
              fontSize="13"
              fontWeight="700"
              letterSpacing="0.6"
            >
              HAND WASH
            </text>
            {[763, 790, 817, 844].map((sx, idx) => (
              <g key={idx}>
                <rect
                  x={sx}
                  y="697"
                  width="22"
                  height="20"
                  fill="#F0F9FF"
                  stroke="#0284C7"
                  strokeWidth="1.2"
                />
                <circle cx={sx + 11} cy="707" r="2.2" fill="#0284C7" />
              </g>
            ))}

            {/* Kids Rides Circular Zone */}
            <circle
              cx="565.5"
              cy="381.5"
              r="69"
              fill="#FFEDD5"
              stroke="#EA580C"
              strokeWidth="2.8"
            />
            <circle
              cx="565.5"
              cy="381.5"
              r="62"
              fill="none"
              stroke="#F97316"
              strokeWidth="1.2"
              strokeDasharray="4 4"
            />
            <text
              x="565.5"
              y="375"
              textAnchor="middle"
              fill="#9A3412"
              fontSize="16"
              fontWeight="700"
              letterSpacing="1"
            >
              KIDS
            </text>
            <text
              x="565.5"
              y="397"
              textAnchor="middle"
              fill="#9A3412"
              fontSize="16"
              fontWeight="700"
              letterSpacing="1"
            >
              RIDES
            </text>

            {/* Center Island Framing Border around Stalls 33..24 / 34..43 */}
            <rect
              x="810"
              y="306"
              width="815"
              height="152"
              rx="6"
              fill="none"
              stroke="#475569"
              strokeWidth="2"
            />

            {/* Walkway & Corridor Labels */}
            <text
              x="980"
              y="240"
              textAnchor="middle"
              fill="#64748B"
              fontSize="15"
              fontWeight="600"
              letterSpacing="3"
            >
              UPPER WALKWAY &amp; VISITOR CORRIDOR
            </text>
            <text
              x="1220"
              y="558"
              textAnchor="middle"
              fill="#64748B"
              fontSize="15"
              fontWeight="600"
              letterSpacing="3"
            >
              LOWER WALKWAY &amp; EXHIBITION CORRIDOR
            </text>
            <text
              x="315"
              y="458"
              textAnchor="middle"
              fill="#64748B"
              fontSize="14"
              fontWeight="600"
              letterSpacing="2.5"
            >
              WEST COURTYARD
            </text>

            {/* Entry 1 (West Gate) */}
            <line
              x1="246"
              y1="684"
              x2="246"
              y2="606"
              stroke="#0F172A"
              strokeWidth="3.5"
              markerEnd="url(#entry-arrowhead)"
            />
            <text
              x="246"
              y="712"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="16"
              fontWeight="700"
            >
              ENTRY 1 (West Gate)
            </text>

            {/* Entry 2 (South-East Gate) */}
            <line
              x1="1736"
              y1="822"
              x2="1712"
              y2="740"
              stroke="#0F172A"
              strokeWidth="3.5"
              markerEnd="url(#entry-arrowhead)"
            />
            <text
              x="1700"
              y="848"
              textAnchor="middle"
              fill="#0F172A"
              fontSize="15"
              fontWeight="700"
            >
              ENTRY 2 (South-East Gate)
            </text>

            {/* Scale Bar & North Compass (Bottom-Left) */}
            <g transform="translate(176, 845)">
              <rect x="0" y="0" width="32" height="10" fill="#0F172A" stroke="#0F172A" strokeWidth="1" />
              <rect x="32" y="0" width="32" height="10" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1" />
              <rect x="64" y="0" width="124" height="10" fill="#0F172A" stroke="#0F172A" strokeWidth="1" />
              <rect x="188" y="0" width="124" height="10" fill="#FFFFFF" stroke="#0F172A" strokeWidth="1" />
              <text x="0" y="28" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="700">0</text>
              <text x="32" y="28" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="700">5</text>
              <text x="64" y="28" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="700">10</text>
              <text x="188" y="28" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="700">25</text>
              <text x="312" y="28" textAnchor="middle" fill="#0F172A" fontSize="14" fontWeight="700">50 ft</text>

              {/* North Compass */}
              <g transform="translate(388, 5)">
                <circle cx="0" cy="0" r="22" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2.5" />
                <line x1="-12" y1="0" x2="10" y2="0" stroke="#0F172A" strokeWidth="2.5" />
                <polygon points="14,0 5,-5 5,5" fill="#0F172A" />
                <text x="34" y="6" fill="#0F172A" fontSize="18" fontWeight="700">N</text>
              </g>
            </g>

            {/* All 58 Individual Clickable Stalls */}
            {STALLS_CATALOG.map((stall) => {
              const booking = bookingsByStall[stall.stallNumber];
              const isBooked = Boolean(booking);
              const isBlocked = !stall.isBookable;
              const isSelected = selectedStallNumber === stall.stallNumber;

              // Colour Rules:
              // - Available: original PDF mint green (#D8F9E2)
              // - Booked: solid LIGHT PINK (#FBCFE8)
              // - Blocked / Non-bookable: GREY (#CBD5E1)
              const fillColour = isBlocked
                ? '#CBD5E1'
                : isBooked
                ? '#FBCFE8'
                : ORIGINAL_STALL_FILL;

              const strokeColour = isBlocked
                ? '#64748B'
                : isBooked
                ? '#DB2777'
                : ORIGINAL_STALL_STROKE;

              const deskFill = isBlocked
                ? '#94A3B8'
                : isBooked
                ? '#F9A8D4'
                : ORIGINAL_DESK_FILL;

              const deskStroke = isBlocked
                ? '#475569'
                : isBooked
                ? '#BE185D'
                : ORIGINAL_DESK_STROKE;

              const circleFill = isBlocked
                ? '#E2E8F0'
                : isBooked
                ? '#FCE7F3'
                : ORIGINAL_STALL_FILL;

              const circleStroke = isBlocked
                ? '#475569'
                : isBooked
                ? '#BE185D'
                : '#15803D';

              const numberColor = isBlocked
                ? '#334155'
                : isBooked
                ? '#831843'
                : '#0F172A';

              const deskPaths = getDeskPaths(
                stall.width,
                stall.height,
                stall.deskEdge,
                stall.deskMirror,
                stall.deskLayout,
              );

              // Position the stall number and optional 'B' badge cleanly away from tables
              let circleCx = isBooked ? -5 : 0;
              let circleCy = stall.deskEdge === 'bottom' ? -6 : 6;
              let bIndicatorX = stall.width / 2 - 11;
              let bIndicatorY =
                stall.deskEdge === 'bottom' ? -stall.height / 2 + 12 : stall.height / 2 - 12;

              if (stall.deskLayout === 'double-horizontal') {
                circleCx = isBooked ? -5 : 0;
                circleCy = 0;
                bIndicatorX = stall.width / 2 - 12;
                bIndicatorY = 0;
              } else if (stall.deskLayout === 'l-tall') {
                circleCx = stall.deskMirror === 'left' ? 3 : -3;
                circleCy = 4;
                bIndicatorX =
                  stall.deskMirror === 'left' ? stall.width / 2 - 12 : -stall.width / 2 + 12;
                bIndicatorY = stall.height / 2 - 12;
              } else if (stall.deskLayout === 'l-with-bottom-bar') {
                circleCx = stall.deskMirror === 'left' ? 3 : -3;
                circleCy = 0;
                bIndicatorX =
                  stall.deskMirror === 'left' ? stall.width / 2 - 12 : -stall.width / 2 + 12;
                bIndicatorY = -stall.height / 2 + 12;
              }

              const ariaStatus = isBlocked
                ? 'Blocked / Unavailable'
                : booking
                ? `Booked by ${booking.ownerName}`
                : 'Available';

              return (
                <g
                  key={stall.stallNumber}
                  data-stall-button="true"
                  transform={`translate(${stall.cx}, ${stall.cy}) rotate(${stall.rotate})`}
                  onClick={() => onSelectStall(stall)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      onSelectStall(stall);
                    }
                  }}
                  tabIndex={0}
                  role="button"
                  aria-label={`Stall ${stall.stallNumber}: ${ariaStatus}`}
                  className="cursor-pointer focus:outline-none group"
                >
                  {/* Selection Highlight Ring */}
                  {isSelected && (
                    <rect
                      x={-stall.width / 2 - 4}
                      y={-stall.height / 2 - 4}
                      width={stall.width + 8}
                      height={stall.height + 8}
                      rx="9"
                      fill="none"
                      stroke="#0F172A"
                      strokeWidth="3"
                    />
                  )}

                  {/* Stall Base Rectangle */}
                  <rect
                    x={-stall.width / 2}
                    y={-stall.height / 2}
                    width={stall.width}
                    height={stall.height}
                    rx="6"
                    fill={fillColour}
                    stroke={strokeColour}
                    strokeWidth="2.5"
                    className="transition-opacity duration-150 group-hover:opacity-85"
                  />

                  {/* Stall Counter / Table(s) */}
                  {deskPaths.map((dPath, dIdx) => (
                    <path
                      key={dIdx}
                      d={dPath}
                      fill={deskFill}
                      stroke={deskStroke}
                      strokeWidth="1.2"
                      strokeLinejoin="round"
                    />
                  ))}

                  {/* Stall Number Circle */}
                  <circle
                    cx={circleCx}
                    cy={circleCy}
                    r="13.5"
                    fill={circleFill}
                    stroke={circleStroke}
                    strokeWidth="1.5"
                  />

                  {/* Stall Number Label */}
                  <text
                    x={circleCx}
                    y={circleCy + 4.5}
                    textAnchor="middle"
                    fill={numberColor}
                    fontSize="12.5"
                    fontWeight="700"
                    style={{ fontFamily: 'JetBrains Mono, monospace' }}
                  >
                    {stall.stallNumber}
                  </text>

                  {/* Small White 'B' Indicator for Booked Stalls (never overlaps stall number) */}
                  {isBooked && (
                    <g pointerEvents="none">
                      <circle
                        cx={bIndicatorX}
                        cy={bIndicatorY}
                        r="8"
                        fill="#BE185D"
                        stroke="#FFFFFF"
                        strokeWidth="1.3"
                      />
                      <text
                        x={bIndicatorX}
                        y={bIndicatorY + 3.8}
                        textAnchor="middle"
                        fill="#FFFFFF"
                        fontSize="10.5"
                        fontWeight="800"
                        style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                      >
                        B
                      </text>
                    </g>
                  )}

                  <title>
                    {isBlocked
                      ? `Stall ${stall.stallNumber} — Blocked / Unavailable`
                      : booking
                      ? `Stall ${stall.stallNumber} — Booked (${booking.ownerName} · ${booking.category})`
                      : `Stall ${stall.stallNumber} — Available (${stall.category} · ${stall.stallType})`}
                  </title>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Mandatory Ground Layout Legend */}
      <div className="px-4 sm:px-6 py-3.5 border-t border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-5 text-xs sm:text-sm font-medium text-slate-700">
          <div className="flex items-center gap-2">
            <span
              className="inline-block w-5 h-5 rounded border-2"
              style={{
                backgroundColor: ORIGINAL_STALL_FILL,
                borderColor: ORIGINAL_STALL_STROKE,
              }}
              aria-hidden="true"
            />
            <span>Original colour – Available</span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="inline-flex items-center justify-center w-5 h-5 rounded border-2 text-[10px] font-extrabold text-[#831843]"
              style={{
                backgroundColor: '#FBCFE8',
                borderColor: '#DB2777',
              }}
              aria-hidden="true"
            >
              B
            </span>
            <span>Light pink with B – Booked</span>
          </div>

          <div className="flex items-center gap-2">
            <span
              className="inline-block w-5 h-5 rounded border-2 bg-slate-300 border-slate-500"
              aria-hidden="true"
            />
            <span>Grey – Blocked / Unavailable</span>
          </div>
        </div>

        <p className="text-xs text-slate-500">
          Scroll horizontally or zoom to inspect individual stalls on mobile devices.
        </p>
      </div>
    </section>
  );
};
