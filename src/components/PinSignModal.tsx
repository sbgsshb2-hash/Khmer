import {useState} from 'react';
import {X} from 'lucide-react';
import {
  SPEED_SIGN_PRESETS,
  type LatLngPoint,
  type PinnedSpeedSign,
} from '../utils/trafficLogic';
import {RoadSignGraphic} from './RoadSignGraphic';

interface PinSignModalProps {
  open: boolean;
  coords: LatLngPoint | null;
  onClose: () => void;
  onConfirm: (sign: Omit<PinnedSpeedSign, 'id' | 'createdAt'>) => void;
}

export function PinSignModal({
  open,
  coords,
  onClose,
  onConfirm,
}: PinSignModalProps) {
  const [limitKmh, setLimitKmh] = useState<number>(60);
  const [label, setLabel] = useState('');
  const [vehicleScope, setVehicleScope] =
    useState<PinnedSpeedSign['vehicleScope']>('all');

  if (!open || !coords) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onConfirm({
      label: label.trim() || `ផ្លាកល្បឿន ${limitKmh} km/h`,
      limitKmh,
      lat: coords.lat,
      lng: coords.lng,
      vehicleScope,
    });
    setLabel('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pin-sign-title"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="pin-sign-title" className="text-base font-bold text-slate-900">
              ដាក់ផ្លាកកំណត់ល្បឿន
            </h2>
            <p className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
              {coords.lat.toFixed(5)}, {coords.lng.toFixed(5)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="បិទផ្ទាំងដាក់ផ្លាកល្បឿន"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-4">
          <div className="mb-2 text-xs font-semibold text-slate-700">
            ជ្រើសរើសល្បឿនអតិបរមា (km/h)
          </div>
          <div className="grid grid-cols-3 gap-2">
            {SPEED_SIGN_PRESETS.map(preset => {
              const active = limitKmh === preset;
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setLimitKmh(preset)}
                  className={`flex flex-col items-center rounded-xl border p-2 transition-colors ${
                    active
                      ? 'border-red-600 bg-red-50'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                >
                  <RoadSignGraphic kind="speed_limit" value={preset} size={42} />
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          <div>
            <label htmlFor="pin-sign-label" className="mb-1 block text-xs font-semibold text-slate-700">
              ឈ្មោះកន្លែង / ចំណាំ (ជាជម្រើស)
            </label>
            <input
              id="pin-sign-label"
              type="text"
              value={label}
              onChange={e => setLabel(e.target.value)}
              placeholder={`ឧ. មុខសាលារៀន ${limitKmh} km/h`}
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="pin-sign-scope" className="mb-1 block text-xs font-semibold text-slate-700">
              អនុវត្តចំពោះ
            </label>
            <select
              id="pin-sign-scope"
              value={vehicleScope}
              onChange={e =>
                setVehicleScope(e.target.value as PinnedSpeedSign['vehicleScope'])
              }
              className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            >
              <option value="all">គ្រប់យានយន្ត (ឡាន តាក់ស៊ី ម៉ូតូ)</option>
              <option value="car_taxi">រថយន្ត និងតាក់ស៊ី</option>
              <option value="motorbike">ម៉ូតូ</option>
            </select>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            បោះបង់
          </button>
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-red-600 text-xs font-semibold text-white hover:bg-red-700"
          >
            រក្សាទុកផ្លាកល្បឿន
          </button>
        </div>
      </form>
    </div>
  );
}
