import {useEffect, useRef, useState} from 'react';
import {
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  type MapMouseEvent,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {Crosshair, Flag, MapPinPlus, Minus, Navigation, Plus, X} from 'lucide-react';
import {
  formatDistance,
  type LatLngPoint,
  type PinnedSpeedSign,
  type RouteSpeedCheckpoint,
  type SavedLocation,
} from '../utils/trafficLogic';
import {RoadSignGraphic} from './RoadSignGraphic';
import {RouteLayer, type RouteSummary} from './RouteLayer';

interface LiveMapCanvasProps {
  currentCoords: LatLngPoint;
  headingDeg: number | null;
  focusPoint: LatLngPoint | null;
  focusNonce: number;
  gpsActive: boolean;
  followUser: boolean;
  onFollowUserChange: (follow: boolean) => void;
  onCheckAndFollowGps: () => void;
  pinnedSigns: PinnedSpeedSign[];
  savedLocations: SavedLocation[];
  pinModeActive: boolean;
  routeOrigin: LatLngPoint | string | null;
  routeDest: LatLngPoint | string | null;
  routeDestPoint: LatLngPoint | null;
  routeDestLabel: string;
  routeCheckpoints: RouteSpeedCheckpoint[];
  activeCheckpointId: string | null;
  checkpointInfoNonce: number;
  onMapClickForPin: (coords: LatLngPoint) => void;
  onMapClickForRoute: (coords: LatLngPoint) => void;
  onSelectRouteCheckpoint: (checkpoint: RouteSpeedCheckpoint) => void;
  onRouteSummary: (summary: RouteSummary | null) => void;
  onRouteStatus: (state: {loading: boolean; error: string | null}) => void;
  onResolveNearbyPlaceName: (
    point: LatLngPoint,
    name: string,
    address: string
  ) => void;
  resolveRequestNonce: number;
  onDeletePinnedSign: (id: string) => void;
}

/**
 * Helper mounted inside <GoogleMap> to pan/zoom imperatively and resolve
 * the nearest place/street label via Places API (New) Place.searchNearby.
 */
function MapBridge({
  focusPoint,
  focusNonce,
  currentCoords,
  gpsActive,
  followUser,
  onFollowUserChange,
  resolveRequestNonce,
  onResolveNearbyPlaceName,
}: {
  focusPoint: LatLngPoint | null;
  focusNonce: number;
  currentCoords: LatLngPoint;
  gpsActive: boolean;
  followUser: boolean;
  onFollowUserChange: (follow: boolean) => void;
  resolveRequestNonce: number;
  onResolveNearbyPlaceName: (
    point: LatLngPoint,
    name: string,
    address: string
  ) => void;
}) {
  const map = useMap();
  const placesLib = useMapsLibrary('places');
  const lastResolvedKeyRef = useRef<string>('');
  const onResolveRef = useRef(onResolveNearbyPlaceName);
  const onFollowRef = useRef(onFollowUserChange);
  const coordsRef = useRef(currentCoords);

  useEffect(() => {
    onResolveRef.current = onResolveNearbyPlaceName;
    onFollowRef.current = onFollowUserChange;
    coordsRef.current = currentCoords;
  });

  // Pause auto-follow whenever the user manually pans the map
  useEffect(() => {
    if (!map) return;
    const listener = map.addListener('dragstart', () => {
      onFollowRef.current(false);
    });
    return () => {
      listener.remove();
    };
  }, [map]);

  // Smoothly pan to explicit focus targets
  useEffect(() => {
    if (!map || !focusPoint || focusNonce === 0) return;
    map.panTo(focusPoint);
    if ((map.getZoom() ?? 12) < 14) {
      map.setZoom(15);
    }
  }, [map, focusPoint, focusNonce]);

  // Continuously follow real phone GPS when follow mode is active
  useEffect(() => {
    if (!map || !followUser || !gpsActive) return;
    map.panTo(currentCoords);
  }, [map, followUser, gpsActive, currentCoords]);

  useEffect(() => {
    if (!placesLib || resolveRequestNonce === 0) return;
    const pt = coordsRef.current;
    const key = `${pt.lat.toFixed(4)},${pt.lng.toFixed(4)}:${resolveRequestNonce}`;
    if (lastResolvedKeyRef.current === key) return;
    lastResolvedKeyRef.current = key;

    let cancelled = false;
    placesLib.Place.searchNearby({
      locationRestriction: {
        center: {lat: pt.lat, lng: pt.lng},
        radius: 400,
      },
      maxResultCount: 1,
      fields: ['displayName', 'formattedAddress'],
    })
      .then(({places}) => {
        if (cancelled) return;
        const first = places?.[0];
        if (!first) return;
        const name = first.displayName || '';
        const address = first.formattedAddress || '';
        if (name || address) {
          onResolveRef.current(pt, name || address, address);
        }
      })
      .catch(() => {
        // Silently ignore if no nearby place found or quota limited
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, resolveRequestNonce]);

  return null;
}

function CustomZoomControls({
  onRecenter,
  isFollowing,
}: {
  onRecenter: () => void;
  isFollowing: boolean;
}) {
  const map = useMap();
  return (
    <div className="flex flex-col gap-1.5">
      <button
        type="button"
        onClick={() => map?.setZoom(Math.min(20, (map.getZoom() ?? 14) + 1))}
        aria-label="ពង្រីកផែនទី"
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-800 shadow-md backdrop-blur-xs transition-colors hover:bg-slate-50"
      >
        <Plus className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={() => map?.setZoom(Math.max(4, (map.getZoom() ?? 14) - 1))}
        aria-label="បង្រួមផែនទី"
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-200 bg-white/95 text-slate-800 shadow-md backdrop-blur-xs transition-colors hover:bg-slate-50"
      >
        <Minus className="h-5 w-5" />
      </button>
      <button
        type="button"
        onClick={onRecenter}
        aria-label="ឆែក និងត្រឡប់ទៅទីតាំង GPS ខ្ញុំ"
        title="ឆែក និងតាមដានទីតាំង GPS ទូរសព្ទ"
        className={`flex h-11 w-11 items-center justify-center rounded-xl border shadow-md backdrop-blur-xs transition-colors ${
          isFollowing
            ? 'border-blue-600 bg-blue-600 text-white hover:bg-blue-700'
            : 'border-slate-200 bg-white/95 text-blue-700 hover:bg-blue-50'
        }`}
      >
        <Crosshair className="h-5 w-5" />
      </button>
    </div>
  );
}

export function LiveMapCanvas({
  currentCoords,
  headingDeg,
  focusPoint,
  focusNonce,
  gpsActive,
  followUser,
  onFollowUserChange,
  onCheckAndFollowGps,
  pinnedSigns,
  savedLocations,
  pinModeActive,
  routeOrigin,
  routeDest,
  routeDestPoint,
  routeDestLabel,
  routeCheckpoints,
  activeCheckpointId,
  checkpointInfoNonce,
  onMapClickForPin,
  onMapClickForRoute,
  onSelectRouteCheckpoint,
  onRouteSummary,
  onRouteStatus,
  onResolveNearbyPlaceName,
  resolveRequestNonce,
  onDeletePinnedSign,
}: LiveMapCanvasProps) {
  const [selectedSign, setSelectedSign] = useState<PinnedSpeedSign | null>(null);
  const [selectedCheckpoint, setSelectedCheckpoint] =
    useState<RouteSpeedCheckpoint | null>(null);
  const [localRecenterNonce, setLocalRecenterNonce] = useState(0);

  useEffect(() => {
    if (!activeCheckpointId || checkpointInfoNonce === 0) {
      setSelectedCheckpoint(null);
      return;
    }
    const found = routeCheckpoints.find(cp => cp.id === activeCheckpointId);
    if (found) setSelectedCheckpoint(found);
  }, [activeCheckpointId, checkpointInfoNonce, routeCheckpoints]);

  const handleMapClick = (event: MapMouseEvent) => {
    setSelectedSign(null);
    setSelectedCheckpoint(null);
    const latLng = event.detail?.latLng;
    if (!latLng) return;
    if (pinModeActive) {
      onMapClickForPin({lat: latLng.lat, lng: latLng.lng});
      return;
    }
    onMapClickForRoute({lat: latLng.lat, lng: latLng.lng});
  };

  return (
    <div
      className={`relative h-full w-full overflow-hidden bg-slate-200 ${
        pinModeActive ? 'cursor-crosshair' : ''
      }`}
      data-testid="google-map-container"
    >
      <GoogleMap
        mapId="DEMO_MAP_ID"
        internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
        defaultCenter={currentCoords}
        defaultZoom={14}
        gestureHandling="greedy"
        disableDefaultUI
        clickableIcons={false}
        onClick={handleMapClick}
        style={{width: '100%', height: '100%'}}
      >
        <MapBridge
          focusPoint={localRecenterNonce > 0 ? currentCoords : focusPoint}
          focusNonce={focusNonce + localRecenterNonce}
          currentCoords={currentCoords}
          gpsActive={gpsActive}
          followUser={followUser}
          onFollowUserChange={onFollowUserChange}
          resolveRequestNonce={resolveRequestNonce}
          onResolveNearbyPlaceName={onResolveNearbyPlaceName}
        />

        <RouteLayer
          origin={routeOrigin}
          destination={routeDest}
          onSummary={onRouteSummary}
          onStatus={onRouteStatus}
        />

        {/* Current user / vehicle location marker with live heading arrow */}
        <AdvancedMarker position={currentCoords} zIndex={50} title="ទីតាំងខ្ញុំបច្ចុប្បន្ន">
          <div className="relative flex h-12 w-12 items-center justify-center">
            {gpsActive && (
              <span className="gps-pulse-ring absolute inset-1.5 rounded-full bg-blue-500/35" />
            )}
            {gpsActive && headingDeg != null && Number.isFinite(headingDeg) && (
              <div
                className="pointer-events-none absolute inset-0 flex items-start justify-center"
                style={{transform: `rotate(${Math.round(headingDeg)}deg)`}}
              >
                <span className="mt-0.5 h-0 w-0 border-r-[6px] border-b-[9px] border-l-[6px] border-r-transparent border-b-blue-700 border-l-transparent drop-shadow-xs" />
              </div>
            )}
            <span className="relative flex h-5 w-5 items-center justify-center rounded-full border-[3px] border-white bg-blue-600 shadow-lg shadow-blue-900/30" />
          </div>
        </AdvancedMarker>

        {/* Saved locations markers */}
        {savedLocations.map(loc => (
          <AdvancedMarker
            key={loc.id}
            position={{lat: loc.lat, lng: loc.lng}}
            zIndex={20}
            title={loc.name}
          >
            <div className="flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2 py-1 text-[11px] font-semibold text-slate-900 shadow-md">
              <span className="h-2 w-2 rounded-full bg-slate-900" />
              <span className="max-w-[110px] truncate">{loc.name}</span>
            </div>
          </AdvancedMarker>
        ))}

        {/* Route Destination Pin lifted cleanly above final route sign */}
        {routeDestPoint && (
          <AdvancedMarker
            position={routeDestPoint}
            zIndex={52}
            title={routeDestLabel || 'គោលដៅ'}
          >
            <div className="flex flex-col items-center -translate-y-7">
              <div className="flex items-center gap-1 rounded-lg border border-white/80 bg-blue-700 px-2.5 py-1 text-[11px] font-bold text-white shadow-lg">
                <Flag className="h-3 w-3 shrink-0" />
                <span className="max-w-[120px] truncate">
                  {routeDestLabel || 'គោលដៅ'}
                </span>
              </div>
              <span className="h-5 w-0.5 bg-blue-700 shadow-xs" />
              <span className="h-2.5 w-2.5 rounded-full border-2 border-white bg-blue-700 shadow-md" />
            </div>
          </AdvancedMarker>
        )}

        {/* Speed limit sign checkpoints rendered directly ON the blue route line */}
        {routeCheckpoints.map(cp => {
          const isActive = cp.id === activeCheckpointId;
          return (
            <AdvancedMarker
              key={cp.id}
              position={{lat: cp.lat, lng: cp.lng}}
              zIndex={isActive ? 51 : 40}
              title={`${cp.labelKm} (${cp.limitKmh} km/h)`}
              onClick={() => {
                setSelectedSign(null);
                setSelectedCheckpoint(cp);
                onSelectRouteCheckpoint(cp);
              }}
            >
              <button
                type="button"
                aria-label={`ផ្លាកល្បឿន ${cp.limitKmh} គីឡូម៉ែត្រក្នុងមួយម៉ោង ${cp.labelKm}`}
                className={`relative flex items-center justify-center rounded-full bg-white p-0.5 shadow-lg transition-transform ${
                  isActive
                    ? 'scale-125 ring-2 ring-blue-600'
                    : 'hover:scale-110'
                }`}
              >
                {cp.restrictedForMotorbike ? (
                  <RoadSignGraphic kind="no_motorbike" size={34} />
                ) : (
                  <RoadSignGraphic
                    kind="speed_limit"
                    value={cp.limitKmh}
                    size={34}
                  />
                )}
              </button>
            </AdvancedMarker>
          );
        })}

        {selectedCheckpoint && (
          <InfoWindow
            position={{lat: selectedCheckpoint.lat, lng: selectedCheckpoint.lng}}
            onCloseClick={() => setSelectedCheckpoint(null)}
            headerDisabled
            pixelOffset={[0, -28]}
          >
            <div className="min-w-[195px] p-1 font-sans">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {selectedCheckpoint.restrictedForMotorbike ? (
                    <RoadSignGraphic kind="no_motorbike" size={34} />
                  ) : (
                    <RoadSignGraphic
                      kind="speed_limit"
                      value={selectedCheckpoint.limitKmh}
                      size={34}
                    />
                  )}
                  <div>
                    <div className="text-xs font-bold text-slate-900">
                      {selectedCheckpoint.labelKm}
                    </div>
                    <div className="text-[11px] font-medium text-blue-700">
                      {selectedCheckpoint.restrictedForMotorbike
                        ? 'ហាមម៉ូតូចូលបើកបរ'
                        : `កំណត់ល្បឿន ${selectedCheckpoint.limitKmh} km/h`}
                    </div>
                    <div className="text-[10px] text-slate-500">
                      ចម្ងាយពីចំណុចចេញ៖{' '}
                      {formatDistance(selectedCheckpoint.distanceFromStartMeters)}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedCheckpoint(null)}
                  aria-label="បិទ"
                  className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </InfoWindow>
        )}

        {/* User-pinned roadside speed limit signs */}
        {pinnedSigns.map(sign => (
          <AdvancedMarker
            key={sign.id}
            position={{lat: sign.lat, lng: sign.lng}}
            zIndex={35}
            title={sign.label}
            onClick={() => {
              setSelectedCheckpoint(null);
              setSelectedSign(sign);
            }}
          >
            <div className="drop-shadow-md transition-transform hover:scale-110">
              <RoadSignGraphic kind="speed_limit" value={sign.limitKmh} size={38} />
            </div>
          </AdvancedMarker>
        ))}

        {selectedSign && (
          <InfoWindow
            position={{lat: selectedSign.lat, lng: selectedSign.lng}}
            onCloseClick={() => setSelectedSign(null)}
            pixelOffset={[0, -24]}
          >
            <div className="min-w-[170px] p-1 font-sans">
              <div className="flex items-center gap-2">
                <RoadSignGraphic
                  kind="speed_limit"
                  value={selectedSign.limitKmh}
                  size={34}
                />
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    {selectedSign.label}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    កំណត់ {selectedSign.limitKmh} km/h
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onDeletePinnedSign(selectedSign.id);
                  setSelectedSign(null);
                }}
                className="mt-2 w-full rounded-lg bg-red-50 px-2 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-100"
              >
                លុបផ្លាកនេះ
              </button>
            </div>
          </InfoWindow>
        )}

        {/* Map Zoom & Recenter Controls positioned cleanly above mobile sheet */}
        <div className="absolute right-3 bottom-[124px] z-20 lg:bottom-6">
          <CustomZoomControls
            isFollowing={followUser && gpsActive}
            onRecenter={() => {
              onCheckAndFollowGps();
              setLocalRecenterNonce(n => n + 1);
            }}
          />
        </div>
      </GoogleMap>

      {/* Active Pin-Sign Instruction Banner */}
      {pinModeActive ? (
        <div className="pointer-events-none absolute top-3 left-1/2 z-20 -translate-x-1/2">
          <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-600 px-3.5 py-2 text-xs font-semibold text-white shadow-lg">
            <MapPinPlus className="h-4 w-4 shrink-0" />
            <span className="whitespace-nowrap">
              ចុចលើទីតាំងផ្លូវលើផែនទី ដើម្បីដាក់ផ្លាកល្បឿន
            </span>
          </div>
        </div>
      ) : (
        !routeDestPoint && (
          <div className="pointer-events-none absolute top-3 left-3 z-10 hidden sm:block">
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white/95 px-3 py-1.5 text-[11px] font-semibold text-slate-700 shadow-sm backdrop-blur-xs">
              <Navigation className="h-3.5 w-3.5 shrink-0 text-blue-600" />
              <span>ចុចកន្លែងណាក៏បានលើផែនទី ដើម្បីបង្ហាញផ្លូវ និងផ្លាកល្បឿន</span>
            </div>
          </div>
        )
      )}
    </div>
  );
}
