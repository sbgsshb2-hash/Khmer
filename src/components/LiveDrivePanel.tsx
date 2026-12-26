import {
  Bike,
  Car,
  Compass,
  Crosshair,
  ExternalLink,
  Gauge,
  LocateFixed,
  MapPinPlus,
  Play,
  Share2,
  Square,
  CarTaxiFront,
  Volume2,
} from 'lucide-react';
import {
  ROAD_ZONES,
  VEHICLE_LABELS,
  buildGoogleMapsLink,
  calculateCompassCardinal,
  formatDistance,
  type LatLngPoint,
  type PinnedSpeedSign,
  type RoadZoneId,
  type VehicleType,
} from '../utils/trafficLogic';
import {RoadSignGraphic} from './RoadSignGraphic';

interface LiveDrivePanelProps {
  vehicleType: VehicleType;
  onVehicleChange: (v: VehicleType) => void;
  zoneId: RoadZoneId;
  onZoneChange: (z: RoadZoneId) => void;
  currentCoords: LatLngPoint;
  placeName: string;
  fullAddress: string;
  headingDeg: number | null;
  accuracyMeters: number | null;
  gpsActive: boolean;
  gpsLoading: boolean;
  gpsError: string | null;
  onCheckLocation: () => void;
  onOpenShare: () => void;
  onOpenPinSign: () => void;
  pinModeActive: boolean;
  onTogglePinMode: () => void;
  effectiveLimitKmh: number;
  limitSource: 'zone' | 'sign';
  nearbySigns: Array<{sign: PinnedSpeedSign; distanceMeters: number}>;
  isSimulating: boolean;
  simulatedSpeedKmh: number;
  onToggleSimulation: () => void;
  onSimulatedSpeedChange: (speed: number) => void;
  isSpeaking: boolean;
  voiceError: string | null;
  onTestKhmerVoice: () => void;
}

const VEHICLE_ICONS: Record<VehicleType, typeof Car> = {
  car: Car,
  taxi: CarTaxiFront,
  motorbike: Bike,
};

export function LiveDrivePanel({
  vehicleType,
  onVehicleChange,
  zoneId,
  onZoneChange,
  currentCoords,
  placeName,
  fullAddress,
  headingDeg,
  accuracyMeters,
  gpsActive,
  gpsLoading,
  gpsError,
  onCheckLocation,
  onOpenShare,
  onOpenPinSign,
  pinModeActive,
  onTogglePinMode,
  effectiveLimitKmh,
  limitSource,
  nearbySigns,
  isSimulating,
  simulatedSpeedKmh,
  onToggleSimulation,
  onSimulatedSpeedChange,
  isSpeaking,
  voiceError,
  onTestKhmerVoice,
}: LiveDrivePanelProps) {
  const cardinal = calculateCompassCardinal(headingDeg);
  const currentZone = ROAD_ZONES.find(z => z.id === zoneId) ?? ROAD_ZONES[1];

  return (
    <div className="flex flex-col gap-5 p-4 pb-8">
      {/* Live Location Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-bold text-slate-900">ទីតាំងខ្ញុំបច្ចុប្បន្ន</h2>
              <span
                className={`text-[11px] font-semibold ${
                  gpsActive ? 'text-emerald-700' : 'text-slate-500'
                }`}
              >
                {gpsActive ? 'GPS ផ្ទាល់' : 'មិនទាន់ភ្ជាប់ GPS'}
              </span>
            </div>
            <p className="mt-1 text-sm font-semibold text-slate-800 break-words" data-testid="current-place-name">
              {placeName || 'កំពុងស្វែងរកឈ្មោះផ្លូវ ឬតំបន់...'}
            </p>
            {fullAddress && fullAddress !== placeName && (
              <p className="mt-0.5 text-xs text-slate-600 break-words">
                {fullAddress}
              </p>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 font-mono text-xs text-slate-500 tabular-nums">
              <span>
                {currentCoords.lat.toFixed(5)}, {currentCoords.lng.toFixed(5)}
              </span>
              {accuracyMeters != null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>±{Math.round(accuracyMeters)} ម.</span>
                </>
              )}
              {headingDeg != null && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-sans">
                    <Compass className="h-3 w-3" />
                    {cardinal.km} ({cardinal.deg}°)
                  </span>
                </>
              )}
            </div>
          </div>
          <span
            className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${
              gpsActive ? 'bg-emerald-500' : 'bg-slate-300'
            }`}
            title={gpsActive ? 'GPS កំពុងដំណើរការ' : 'ទីតាំងគំរូ / មិនទាន់បើក GPS'}
          />
        </div>

        {gpsError && (
          <p className="mt-2.5 rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-900">
            {gpsError}
          </p>
        )}

        <div className="mt-3.5 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onCheckLocation}
            disabled={gpsLoading}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 text-xs font-semibold text-white transition-colors hover:bg-slate-800 disabled:opacity-60 whitespace-nowrap"
          >
            {gpsLoading ? (
              <LocateFixed className="h-4 w-4 animate-spin" />
            ) : (
              <Crosshair className="h-4 w-4" />
            )}
            <span>{gpsLoading ? 'កំពុងឆែក...' : 'ឆែកទីតាំងខ្ញុំ'}</span>
          </button>

          <button
            type="button"
            onClick={onOpenShare}
            className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition-colors hover:bg-slate-50 whitespace-nowrap"
          >
            <Share2 className="h-4 w-4 text-blue-600" />
            <span>ផ្ញើទីតាំង</span>
          </button>
        </div>

        <a
          href={buildGoogleMapsLink(currentCoords)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-blue-50 px-3 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100"
        >
          <ExternalLink className="h-3.5 w-3.5 shrink-0" />
          <span>បើកទីតាំងនេះក្នុង Google Maps ទូរសព្ទ</span>
        </a>
      </section>

      {/* Vehicle Mode Switch */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-700">ប្រភេទយានយន្ត</h2>
          <span className="text-xs text-slate-500">
            កំណត់ល្បឿន៖ <strong className="font-mono text-slate-900 tabular-nums">{effectiveLimitKmh} km/h</strong>
          </span>
        </div>
        <div
          role="radiogroup"
          aria-label="ប្រភេទយានយន្ត"
          className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-100 p-1"
        >
          {(['car', 'taxi', 'motorbike'] as VehicleType[]).map(v => {
            const Icon = VEHICLE_ICONS[v];
            const active = vehicleType === v;
            return (
              <button
                key={v}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => onVehicleChange(v)}
                className={`flex min-h-[44px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-semibold transition-all whitespace-nowrap ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`h-4 w-4 ${active ? 'text-blue-600' : ''}`} />
                <span>{VEHICLE_LABELS[v].shortKm}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Road Zone Speed Limit Selector */}
      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-xs font-bold text-slate-700">ប្រភេទផ្លូវ និងផ្លាកល្បឿន</h2>
          {limitSource === 'sign' && (
            <span className="text-[11px] font-semibold text-red-700">
              កំពុងប្រើផ្លាកដាក់លើផែនទី
            </span>
          )}
        </div>

        <div className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white">
          {ROAD_ZONES.map(zone => {
            const active = zone.id === zoneId;
            const limit = zone.limits[vehicleType];
            const restricted = vehicleType === 'motorbike' && !zone.allowedMotorbike;
            return (
              <button
                key={zone.id}
                type="button"
                onClick={() => onZoneChange(zone.id)}
                className={`flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left transition-colors ${
                  active ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-semibold ${active ? 'text-blue-900' : 'text-slate-900'}`}>
                      {zone.nameKm}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {restricted ? 'ហាមម៉ូតូចូលបើកបរ' : zone.descriptionKm}
                  </p>
                </div>

                <div className="shrink-0">
                  {restricted ? (
                    <RoadSignGraphic kind="no_motorbike" size={38} />
                  ) : (
                    <RoadSignGraphic kind="speed_limit" value={limit} size={38} />
                  )}
                </div>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-[11px] leading-relaxed text-slate-500">
          ចំណាំប្រៀបធៀប៖ {currentZone.vietnamRefNoteKm}
        </p>
      </section>

      {/* Mark Speed Sign on Map */}
      <section className="rounded-2xl border border-slate-200 bg-white p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-bold text-slate-900">ដាក់ផ្លាកល្បឿនលើផែនទី</h3>
            <p className="mt-0.5 text-[11px] text-slate-500">
              ចំណាំផ្លាកដែលអ្នកឃើញតាមផ្លូវ ដើម្បីឱ្យកម្មវិធីរំលឹកពេលជិះកាត់ម្ដងទៀត
            </p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={onOpenPinSign}
            className="flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs font-semibold text-slate-800 hover:bg-slate-100 whitespace-nowrap"
          >
            <MapPinPlus className="h-4 w-4 text-red-600" />
            <span>ដាក់នៅទីនេះ</span>
          </button>
          <button
            type="button"
            onClick={onTogglePinMode}
            className={`flex min-h-[42px] items-center justify-center gap-1.5 rounded-xl border px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              pinModeActive
                ? 'border-red-600 bg-red-600 text-white hover:bg-red-700'
                : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
            }`}
          >
            <Crosshair className="h-4 w-4" />
            <span>{pinModeActive ? 'ចុចលើផែនទី...' : 'រើសលើផែនទី'}</span>
          </button>
        </div>

        {nearbySigns.length > 0 && (
          <div className="mt-3 border-t border-slate-100 pt-3">
            <p className="mb-2 text-[11px] font-semibold text-slate-600">
              ផ្លាកល្បឿននៅជិតអ្នក
            </p>
            <ul className="space-y-1.5">
              {nearbySigns.slice(0, 3).map(({sign, distanceMeters}) => (
                <li
                  key={sign.id}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <RoadSignGraphic kind="speed_limit" value={sign.limitKmh} size={26} />
                    <span className="truncate font-medium text-slate-800">
                      {sign.label}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-slate-500 tabular-nums">
                    {formatDistance(distanceMeters)}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Interactive Speed Test Simulator */}
      <section className="rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Gauge className="h-4 w-4 text-slate-700" />
            <h3 className="text-xs font-bold text-slate-900">សាកល្បងល្បឿន និងសំឡេងរំលឹក</h3>
          </div>
          <button
            type="button"
            onClick={onToggleSimulation}
            className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              isSimulating
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-slate-900 text-white hover:bg-slate-800'
            }`}
          >
            {isSimulating ? <Square className="h-3 w-3" /> : <Play className="h-3 w-3" />}
            <span>{isSimulating ? 'បញ្ឈប់' : 'ចាប់ផ្ដើម'}</span>
          </button>
        </div>

        <div className="mt-3">
          <div className="mb-1 flex items-center justify-between text-[11px] text-slate-600">
            <label htmlFor="speed-sim-slider">ល្បឿនសាកល្បង</label>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {simulatedSpeedKmh} km/h
            </span>
          </div>
          <input
            id="speed-sim-slider"
            type="range"
            min={0}
            max={140}
            step={1}
            value={simulatedSpeedKmh}
            onChange={e => onSimulatedSpeedChange(Number(e.target.value))}
            className="h-2 w-full cursor-pointer appearance-none rounded-lg bg-slate-200 accent-blue-600"
          />
          <div className="mt-1 flex justify-between font-mono text-[10px] text-slate-400 tabular-nums">
            <span>0</span>
            <span>40</span>
            <span>80</span>
            <span>120</span>
            <span>140</span>
          </div>
        </div>

        <button
          type="button"
          onClick={onTestKhmerVoice}
          className="mt-3 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-900 transition-colors hover:bg-slate-100"
        >
          <Volume2 className={`h-4 w-4 ${isSpeaking ? 'text-blue-600' : 'text-slate-700'}`} />
          <span>{isSpeaking ? 'កំពុងនិយាយជាភាសាខ្មែរ...' : 'សាកល្បងសំឡេងខ្មែរ'}</span>
        </button>

        {voiceError && (
          <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-[11px] text-amber-900">
            {voiceError}
          </p>
        )}
      </section>
    </div>
  );
}
