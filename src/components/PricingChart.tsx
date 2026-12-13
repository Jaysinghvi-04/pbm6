import React from 'react';
import { STALLS_CATALOG, formatInr } from '../data/stallsCatalog';
import type { StallCatalogItem } from '../types';

function getRowBgClass(stall: StallCatalogItem): string {
  if (!stall.isBookable) return 'bg-slate-100 text-slate-500';
  if (stall.stallType === 'Corner') return 'bg-yellow-200/80 text-slate-900 font-semibold';
  if (stall.category === 'Opposite Food Zone') return 'bg-rose-50 text-slate-900';
  if (stall.category === 'Food') return 'bg-emerald-50 text-slate-900';
  if (stall.category === 'Games') return 'bg-sky-50 text-slate-900';
  return 'bg-amber-50/50 text-slate-900';
}

const PricingColumnTable: React.FC<{ stalls: StallCatalogItem[] }> = ({ stalls }) => (
  <div className="border border-slate-200 rounded-lg overflow-hidden bg-white">
    <table className="w-full text-left border-collapse text-xs sm:text-sm">
      <thead>
        <tr className="bg-slate-900 text-white">
          <th className="py-2 px-2.5 font-semibold whitespace-nowrap">Stall No.</th>
          <th className="py-2 px-2.5 font-semibold whitespace-nowrap">Category</th>
          <th className="py-2 px-2.5 font-semibold whitespace-nowrap">Stall Type</th>
          <th className="py-2 px-2.5 font-semibold text-right whitespace-nowrap">Price</th>
        </tr>
      </thead>
      <tbody className="divide-y divide-slate-200">
        {stalls.map((stall) => (
          <tr key={stall.stallNumber} className={getRowBgClass(stall)}>
            <td className="py-1.5 px-2.5 font-mono-tabular font-semibold">
              {stall.stallNumber}
            </td>
            <td className="py-1.5 px-2.5 whitespace-nowrap">{stall.category}</td>
            <td className="py-1.5 px-2.5 whitespace-nowrap">{stall.stallType}</td>
            <td className="py-1.5 px-2.5 font-mono-tabular text-right whitespace-nowrap">
              {formatInr(stall.price)}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);

export const PricingChart: React.FC = () => {
  const col1 = STALLS_CATALOG.slice(0, 20);
  const col2 = STALLS_CATALOG.slice(20, 40);
  const col3 = STALLS_CATALOG.slice(40, 58);

  return (
    <section
      id="stall-pricing"
      aria-labelledby="stall-pricing-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h2
            id="stall-pricing-heading"
            className="text-lg sm:text-xl font-bold text-slate-900 tracking-tight"
          >
            2. Stall Pricing
          </h2>
          <p className="text-xs sm:text-sm text-slate-600 mt-0.5">
            Official Pushp Baal Mela 6.0 stall pricing reference chart (read-only).
          </p>
        </div>
      </div>

      <div className="p-4 sm:p-6">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          <PricingColumnTable stalls={col1} />
          <PricingColumnTable stalls={col2} />
          <PricingColumnTable stalls={col3} />
        </div>

        {/* Official Page 2 Pricing Legend */}
        <div className="mt-5 pt-4 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 text-xs text-slate-700">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-5 rounded border border-sky-300 bg-sky-50 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-slate-900">Game Stall</div>
              <div className="text-slate-600 font-mono-tabular">(Regular – ₹1,100)</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="w-7 h-5 rounded border border-emerald-300 bg-emerald-50 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-slate-900">Food Stall</div>
              <div className="text-slate-600 font-mono-tabular">(Regular – ₹2,500)</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="w-7 h-5 rounded border border-amber-300 bg-amber-50 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-slate-900">Shopping Stall</div>
              <div className="text-slate-600 font-mono-tabular">(Regular – ₹3,300)</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="w-7 h-5 rounded border border-rose-300 bg-rose-50 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-slate-900">Opposite Food Zone</div>
              <div className="text-slate-600 font-mono-tabular">(Regular – ₹3,800)</div>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="w-7 h-5 rounded border border-yellow-400 bg-yellow-200/80 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-slate-900">Corner Stall</div>
              <div className="text-slate-600 font-mono-tabular">(₹5,000 / ₹5,500 / ₹6,500)</div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
