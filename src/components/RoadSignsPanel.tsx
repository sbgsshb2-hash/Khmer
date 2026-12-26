import {useMemo, useState} from 'react';
import {Search} from 'lucide-react';
import {
  ROAD_SIGNS_CATALOG,
  SIGN_CATEGORY_LABELS,
  SPEED_LIMIT_MATRIX,
  type SignCategory,
} from '../data/roadSigns';
import {RoadSignGraphic} from './RoadSignGraphic';

export function RoadSignsPanel() {
  const [category, setCategory] = useState<'all' | SignCategory>('all');
  const [query, setQuery] = useState('');
  const [showVietnamNote, setShowVietnamNote] = useState(true);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ROAD_SIGNS_CATALOG.filter(sign => {
      if (category !== 'all' && sign.category !== category) return false;
      if (!q) return true;
      return (
        sign.titleKm.toLowerCase().includes(q) ||
        sign.titleEn.toLowerCase().includes(q) ||
        sign.code.toLowerCase().includes(q) ||
        sign.descriptionKm.toLowerCase().includes(q) ||
        String(sign.value ?? '').includes(q)
      );
    });
  }, [category, query]);

  return (
    <div className="flex flex-col gap-5 p-4 pb-8">
      {/* Search & Category Filters */}
      <section className="space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <label htmlFor="sign-search-input" className="sr-only">
            ស្វែងរកផ្លាកសញ្ញា
          </label>
          <input
            id="sign-search-input"
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="ស្វែងរកផ្លាក (ឧ. 60, ហាមជែង, សាលារៀន)..."
            className="h-11 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
          />
        </div>

        <div className="thin-scroll flex items-center gap-1 overflow-x-auto rounded-xl bg-slate-100 p-1">
          {(['all', 'speed', 'zone', 'prohibition', 'warning'] as const).map(
            cat => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`min-h-[36px] shrink-0 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {SIGN_CATEGORY_LABELS[cat].km}
                </button>
              );
            }
          )}
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-2 px-1 text-xs text-slate-600">
          <span>បង្ហាញចំណាំប្រៀបធៀបផ្លាកវៀតណាម (VN)</span>
          <input
            type="checkbox"
            checked={showVietnamNote}
            onChange={e => setShowVietnamNote(e.target.checked)}
            className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
          />
        </label>
      </section>

      {/* Speed Limit Reference Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="border-b border-slate-100 px-3.5 py-2.5">
          <h2 className="text-xs font-bold text-slate-900">
            តារាងល្បឿនកំណត់ (ឡាន/តាក់ស៊ី vs ម៉ូតូ)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-[11px] font-semibold text-slate-600">
              <tr>
                <th className="px-3 py-2">ប្រភេទផ្លូវ</th>
                <th className="px-2 py-2 text-right">ឡាន</th>
                <th className="px-2 py-2 text-right">ម៉ូតូ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {SPEED_LIMIT_MATRIX.map(row => (
                <tr key={row.zoneKm}>
                  <td className="px-3 py-2 text-slate-800">
                    <div>{row.zoneKm}</div>
                    {showVietnamNote && (
                      <div className="mt-0.5 text-[10px] text-slate-400">
                        {row.regionalRef}
                      </div>
                    )}
                  </td>
                  <td className="px-2 py-2 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                    {row.carKm}
                  </td>
                  <td className="px-2 py-2 text-right font-mono font-semibold text-blue-700 tabular-nums whitespace-nowrap">
                    {row.motoKm}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Signs List */}
      <section className="space-y-2.5">
        <div className="flex items-center justify-between px-0.5">
          <h2 className="text-xs font-bold text-slate-700">បញ្ជីផ្លាកសញ្ញា</h2>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            {filtered.length} ផ្លាក
          </span>
        </div>

        {filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white px-4 py-8 text-center text-sm text-slate-500">
            មិនមានផ្លាកសញ្ញាត្រូវនឹងការស្វែងរកទេ
          </div>
        ) : (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {filtered.map(sign => (
              <article key={sign.id} className="flex items-start gap-3 p-3.5">
                <RoadSignGraphic
                  kind={sign.visual}
                  value={sign.value}
                  size={52}
                  className="mt-0.5 shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900">
                      {sign.titleKm}
                    </h3>
                    <span className="shrink-0 font-mono text-[10px] text-slate-400">
                      {sign.code}
                    </span>
                  </div>
                  <p className="text-[11px] font-medium text-slate-500">
                    {sign.titleEn}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-700">
                    {sign.descriptionKm}
                  </p>
                  <div className="mt-1 text-[11px] text-slate-500">
                    <span>ប្រើសម្រាប់៖ {sign.appliesToKm}</span>
                  </div>
                  {showVietnamNote && (
                    <p className="mt-1 text-[11px] text-blue-700">
                      {sign.vietnamNoteKm}
                    </p>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
