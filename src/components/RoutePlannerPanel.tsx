import {
  AlertCircle,
  ExternalLink,
  LocateFixed,
  Navigation,
  Play,
  Square,
  Trash2,
} from 'lucide-react';
import {CAMBODIA_PROVINCES, type ProvincePreset} from '../data/provinces';
import {
  VEHICLE_LABELS,
  buildGoogleMapsDirectionsLink,
  formatDistance,
  formatDuration,
  type LatLngPoint,
  type RouteSpeedCheckpoint,
  type VehicleType,
} from '../utils/trafficLogic';
import {
  PlaceAutocompleteInput,
  type SelectedPlaceValue,
} from './PlaceAutocompleteInput';
import {RoadSignGraphic} from './RoadSignGraphic';
import type {RouteSummary} from './RouteLayer';

interface RoutePlannerPanelProps {
  vehicleType: VehicleType;
  originText: string;
  destText: string;
  destLabel: string;
  onOriginTextChange: (t: string) => void;
  onDestTextChange: (t: string) => void;
  onSelectOrigin: (place: SelectedPlaceValue) => void;
  onSelectDest: (place: SelectedPlaceValue) => void;
  onSelectProvince: (province: ProvincePreset) => void;
  onUseCurrentAsOrigin: () => void;
  onClearRoute: () => void;
  routeSummary: RouteSummary | null;
  routeOriginCoords: LatLngPoint | null;
  routeDestCoords: LatLngPoint | null;
  routeLoading: boolean;
  routeError: string | null;
  routeCheckpoints: RouteSpeedCheckpoint[];
  activeCheckpointId: string | null;
  onSelectCheckpoint: (cp: RouteSpeedCheckpoint) => void;
  isDrivingRoute: boolean;
  onToggleDriveRoute: () => void;
}

export function RoutePlannerPanel({
  vehicleType,
  originText,
  destText,
  destLabel,
  onOriginTextChange,
  onDestTextChange,
  onSelectOrigin,
  onSelectDest,
  onSelectProvince,
  onUseCurrentAsOrigin,
  onClearRoute,
  routeSummary,
  routeOriginCoords,
  routeDestCoords,
  routeLoading,
  routeError,
  routeCheckpoints,
  activeCheckpointId,
  onSelectCheckpoint,
  isDrivingRoute,
  onToggleDriveRoute,
}: RoutePlannerPanelProps) {
  return (
    <div className="flex flex-col gap-5 p-4 pb-8">
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <h2 className="text-sm font-bold text-slate-900">រៀបចំផ្លូវឆ្ងាយ</h2>
        <p className="mt-1 text-xs text-slate-500">
          ជ្រើសខេត្តខាងក្រោម ឬចុចកន្លែងណាក៏បានលើផែនទី ដើម្បីមើលផ្លូវពណ៌ខៀវ និងផ្លាកល្បឿនទាំងអស់សម្រាប់
          {VEHICLE_LABELS[vehicleType].shortKm}។
        </p>

        <div className="mt-4 space-y-3">
          <div>
            <PlaceAutocompleteInput
              id="route-origin-input"
              label="ចំណុចចេញដំណើរ"
              placeholder="ស្វែងរកទីតាំងចាប់ផ្ដើម..."
              valueText={originText}
              onChangeText={onOriginTextChange}
              onSelectPlace={onSelectOrigin}
            />
            <button
              type="button"
              onClick={onUseCurrentAsOrigin}
              className="mt-1.5 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              <span>ប្រើទីតាំងខ្ញុំបច្ចុប្បន្ន</span>
            </button>
          </div>

          <PlaceAutocompleteInput
            id="route-dest-input"
            label="គោលដៅ"
            placeholder="ស្វែងរកខេត្ត ឬទីតាំងចង់ទៅ..."
            valueText={destText}
            onChangeText={onDestTextChange}
            onSelectPlace={onSelectDest}
          />
        </div>

        {(originText || destText || routeSummary) && (
          <div className="mt-3 flex justify-end">
            <button
              type="button"
              onClick={onClearRoute}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>សម្អាតផ្លូវ</span>
            </button>
          </div>
        )}
      </section>

      {/* Route Status / Summary */}
      {routeLoading && (
        <div className="rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
          កំពុងគណនាផ្លូវធ្វើដំណើរ...
        </div>
      )}

      {routeError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50 p-3.5 text-xs text-red-800"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{routeError}</span>
        </div>
      )}

      {routeSummary && !routeLoading && (
        <section
          className="rounded-2xl border border-blue-200 bg-blue-50/70 p-4"
          data-testid="route-summary-card"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-2 text-xs font-semibold text-blue-900">
              <Navigation className="h-4 w-4 shrink-0" />
              <span className="truncate">
                {destLabel ? `ផ្លូវទៅ ${destLabel}` : 'លទ្ធផលផ្លូវធ្វើដំណើរ'}
              </span>
            </div>
            <span className="shrink-0 text-[11px] font-medium text-blue-800">
              {VEHICLE_LABELS[vehicleType].shortKm}
            </span>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <div className="text-[11px] text-blue-800/80">ចម្ងាយសរុប</div>
              <div className="mt-0.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                {formatDistance(routeSummary.distanceMeters)}
              </div>
            </div>
            <div>
              <div className="text-[11px] text-blue-800/80">រយៈពេលប៉ាន់ស្មាន</div>
              <div className="mt-0.5 font-mono text-xl font-bold text-slate-900 tabular-nums">
                {formatDuration(routeSummary.durationMillis)}
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onToggleDriveRoute}
            data-testid="drive-route-toggle"
            className={`mt-3.5 flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl px-3 text-xs font-bold transition-colors ${
              isDrivingRoute
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-blue-700 text-white hover:bg-blue-800'
            }`}
          >
            {isDrivingRoute ? (
              <>
                <Square className="h-3.5 w-3.5 fill-current" />
                <span>បញ្ឈប់ការសាកល្បងជិះ</span>
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>សាកល្បងជិះតាមផ្លូវ (ឮសំឡេងខ្មែរ)</span>
              </>
            )}
          </button>

          {routeDestCoords && (
            <a
              href={buildGoogleMapsDirectionsLink(
                routeDestCoords,
                routeOriginCoords
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3 text-xs font-semibold text-blue-800 transition-colors hover:bg-blue-50"
            >
              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              <span>បើកនាំផ្លូវក្នុង Google Maps ទូរសព្ទ</span>
            </a>
          )}

          {routeCheckpoints.length > 0 && (
            <div className="mt-4 border-t border-blue-200/80 pt-3">
              <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-blue-900">
                <span>ផ្លាកល្បឿនលើផ្លូវពណ៌ខៀវ ({routeCheckpoints.length})</span>
                <span className="text-[10px] font-normal text-blue-700">
                  ចុចដើម្បីមើល &amp; ប្ដូរលេខភ្លាម
                </span>
              </div>
              <div
                className="space-y-1.5"
                data-testid="route-checkpoints-list"
              >
                {routeCheckpoints.map(cp => {
                  const active = cp.id === activeCheckpointId;
                  return (
                    <button
                      key={cp.id}
                      type="button"
                      onClick={() => onSelectCheckpoint(cp)}
                      className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors ${
                        active
                          ? 'border-blue-600 bg-white ring-1 ring-blue-600'
                          : 'border-blue-100 bg-white/90 hover:border-blue-300 hover:bg-white'
                      }`}
                    >
                      {cp.restrictedForMotorbike ? (
                        <RoadSignGraphic
                          kind="no_motorbike"
                          size={34}
                          className="shrink-0"
                        />
                      ) : (
                        <RoadSignGraphic
                          kind="speed_limit"
                          value={cp.limitKmh}
                          size={34}
                          className="shrink-0"
                        />
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="truncate text-xs font-bold text-slate-900">
                          {cp.labelKm}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {cp.restrictedForMotorbike
                            ? 'ហាមម៉ូតូចូល'
                            : `កំណត់ ${cp.limitKmh} km/h`}{' '}
                          · ចម្ងាយ {formatDistance(cp.distanceFromStartMeters)}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Quick Provincial Destinations */}
      <section>
        <h3 className="mb-2 text-xs font-bold text-slate-700">
          ចុចជ្រើសខេត្តចង់ទៅភ្លាម
        </h3>
        <div
          className="grid grid-cols-2 gap-2"
          data-testid="province-presets-grid"
        >
          {CAMBODIA_PROVINCES.map(province => {
            const selected = destLabel === province.nameKm;
            return (
              <button
                key={province.id}
                type="button"
                onClick={() => onSelectProvince(province)}
                className={`flex min-h-[54px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors ${
                  selected
                    ? 'border-blue-600 bg-blue-50 text-blue-950'
                    : 'border-slate-200 bg-white text-slate-800 hover:border-blue-300 hover:bg-blue-50/40'
                }`}
              >
                <span className="text-xs font-bold">{province.nameKm}</span>
                <span className="mt-0.5 text-[10px] font-medium text-slate-500">
                  {province.highwayKm}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
