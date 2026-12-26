import {useState} from 'react';
import {Copy, Check, MapPin, MapPinPlus, Navigation, Trash2} from 'lucide-react';
import {
  buildGoogleMapsLink,
  type LatLngPoint,
  type PinnedSpeedSign,
  type SavedLocation,
} from '../utils/trafficLogic';
import {RoadSignGraphic} from './RoadSignGraphic';

interface SavedPanelProps {
  savedLocations: SavedLocation[];
  pinnedSigns: PinnedSpeedSign[];
  currentCoords: LatLngPoint;
  currentPlaceName: string;
  onAddSavedLocation: (name: string, category: SavedLocation['category']) => void;
  onDeleteSavedLocation: (id: string) => void;
  onDeletePinnedSign: (id: string) => void;
  onJumpToPoint: (point: LatLngPoint) => void;
  onOpenPinSign: () => void;
}

const CATEGORY_LABELS: Record<SavedLocation['category'], string> = {
  pickup: 'ចំណុចទទួលភ្ញៀវ',
  home: 'ផ្ទះ',
  checkpoint: 'ចំណុចត្រួតពិនិត្យ',
  station: 'ស្ថានីយ / ហាង',
};

export function SavedPanel({
  savedLocations,
  pinnedSigns,
  currentCoords,
  currentPlaceName,
  onAddSavedLocation,
  onDeleteSavedLocation,
  onDeletePinnedSign,
  onJumpToPoint,
  onOpenPinSign,
}: SavedPanelProps) {
  const [nameInput, setNameInput] = useState('');
  const [category, setCategory] = useState<SavedLocation['category']>('pickup');
  const [formError, setFormError] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = nameInput.trim();
    if (!trimmed) {
      setFormError('សូមបញ្ចូលឈ្មោះទីតាំង');
      return;
    }
    setFormError('');
    onAddSavedLocation(trimmed, category);
    setNameInput('');
  };

  const handleCopy = async (id: string, lat: number, lng: number) => {
    const url = buildGoogleMapsLink({lat, lng});
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  return (
    <div className="flex flex-col gap-5 p-4 pb-8">
      {/* Save Current Location Form */}
      <form
        onSubmit={handleSave}
        className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs"
      >
        <h2 className="text-sm font-bold text-slate-900">រក្សាទុកទីតាំងបច្ចុប្បន្ន</h2>
        <p className="mt-1 truncate text-xs text-slate-500">
          {currentPlaceName || `${currentCoords.lat.toFixed(5)}, ${currentCoords.lng.toFixed(5)}`}
        </p>

        <div className="mt-3 space-y-2.5">
          <div>
            <label htmlFor="save-loc-name" className="mb-1 block text-xs font-semibold text-slate-700">
              ឈ្មោះទីតាំង
            </label>
            <input
              id="save-loc-name"
              type="text"
              value={nameInput}
              onChange={e => {
                setNameInput(e.target.value);
                if (formError) setFormError('');
              }}
              placeholder="ឧ. ចំណុចរង់ចាំម៉ូយ, ផ្ទះ..."
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:ring-2 focus:ring-blue-600/15 focus:outline-none"
            />
            {formError && <p className="mt-1 text-xs text-red-600">{formError}</p>}
          </div>

          <div>
            <label htmlFor="save-loc-cat" className="mb-1 block text-xs font-semibold text-slate-700">
              ប្រភេទ
            </label>
            <select
              id="save-loc-cat"
              value={category}
              onChange={e => setCategory(e.target.value as SavedLocation['category'])}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              {(Object.keys(CATEGORY_LABELS) as SavedLocation['category'][]).map(key => (
                <option key={key} value={key}>
                  {CATEGORY_LABELS[key]}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-slate-900 text-xs font-semibold text-white transition-colors hover:bg-slate-800"
          >
            រក្សាទុកទីតាំងនេះ
          </button>
        </div>
      </form>

      {/* Saved Locations List */}
      <section>
        <div className="mb-2 flex items-center justify-between px-0.5">
          <h3 className="text-xs font-bold text-slate-700">ទីតាំងបានរក្សាទុក</h3>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            {savedLocations.length}
          </span>
        </div>

        {savedLocations.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-xs text-slate-500">
            មិនទាន់មានទីតាំងបានរក្សាទុកទេ។ សូមបញ្ចូលឈ្មោះខាងលើដើម្បីរក្សាទុក។
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {savedLocations.map(loc => (
              <li key={loc.id} className="flex items-start justify-between gap-2 p-3">
                <button
                  type="button"
                  onClick={() => onJumpToPoint({lat: loc.lat, lng: loc.lng})}
                  className="flex min-w-0 flex-1 items-start gap-2.5 text-left"
                >
                  <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-blue-600" />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {loc.name}
                    </div>
                    <div className="mt-0.5 text-[11px] text-slate-500">
                      {CATEGORY_LABELS[loc.category]} ·{' '}
                      <span className="font-mono tabular-nums">
                        {loc.lat.toFixed(4)}, {loc.lng.toFixed(4)}
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    aria-label={`ចម្លងតំណ ${loc.name}`}
                    onClick={() => void handleCopy(loc.id, loc.lat, loc.lng)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900"
                  >
                    {copiedId === loc.id ? (
                      <Check className="h-4 w-4 text-emerald-600" />
                    ) : (
                      <Copy className="h-4 w-4" />
                    )}
                  </button>
                  <button
                    type="button"
                    aria-label={`លុបទីតាំង ${loc.name}`}
                    onClick={() => onDeleteSavedLocation(loc.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Pinned Speed Signs */}
      <section>
        <div className="mb-2 flex items-center justify-between px-0.5">
          <h3 className="text-xs font-bold text-slate-700">
            ផ្លាកល្បឿនដែលបានចំណាំ ({pinnedSigns.length})
          </h3>
          <button
            type="button"
            onClick={onOpenPinSign}
            className="inline-flex items-center gap-1 text-xs font-semibold text-red-700 hover:text-red-900"
          >
            <MapPinPlus className="h-3.5 w-3.5" />
            <span>បន្ថែម</span>
          </button>
        </div>

        {pinnedSigns.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-4 py-6 text-center text-xs text-slate-500">
            មិនទាន់មានផ្លាកល្បឿនដែលបានចំណាំទេ។ ចុច «បន្ថែម» ឬចុចលើផែនទីដើម្បីដាក់ផ្លាក។
          </div>
        ) : (
          <ul className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            {pinnedSigns.map(sign => (
              <li key={sign.id} className="flex items-center justify-between gap-2 p-3">
                <button
                  type="button"
                  onClick={() => onJumpToPoint({lat: sign.lat, lng: sign.lng})}
                  className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                >
                  <RoadSignGraphic kind="speed_limit" value={sign.limitKmh} size={36} />
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-slate-900">
                      {sign.label}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {sign.vehicleScope === 'all'
                        ? 'គ្រប់យានយន្ត'
                        : sign.vehicleScope === 'motorbike'
                          ? 'ម៉ូតូ'
                          : 'ឡាន និងតាក់ស៊ី'}
                    </div>
                  </div>
                </button>
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    aria-label={`មើលផ្លាក ${sign.label}`}
                    onClick={() => onJumpToPoint({lat: sign.lat, lng: sign.lng})}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                  >
                    <Navigation className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    aria-label={`លុបផ្លាក ${sign.label}`}
                    onClick={() => onDeletePinnedSign(sign.id)}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
