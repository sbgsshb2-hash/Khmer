import {useEffect, useRef} from 'react';
import {useMap, useMapsLibrary} from '@vis.gl/react-google-maps';
import type {LatLngPoint} from '../utils/trafficLogic';

export interface RouteSummary {
  distanceMeters: number;
  durationMillis: number;
  path: LatLngPoint[];
}

interface RouteLayerProps {
  origin: LatLngPoint | string | null;
  destination: LatLngPoint | string | null;
  onSummary: (summary: RouteSummary | null) => void;
  onStatus: (state: {loading: boolean; error: string | null}) => void;
}

type ComputeRoutesPromise = ReturnType<
  typeof google.maps.routes.Route.computeRoutes
>;

function serializeEndpoint(value: LatLngPoint | string | null): string {
  if (!value) return '';
  if (typeof value === 'string') return value.trim();
  return `${value.lat.toFixed(6)},${value.lng.toFixed(6)}`;
}

/**
 * Computes driving route via modern routesLib.Route.computeRoutes,
 * stores polylines in useRef, and fits map bounds cleanly.
 */
export function RouteLayer({
  origin,
  destination,
  onSummary,
  onStatus,
}: RouteLayerProps) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: ComputeRoutesPromise;
  } | null>(null);
  const originRef = useRef(origin);
  const destinationRef = useRef(destination);
  const onSummaryRef = useRef(onSummary);
  const onStatusRef = useRef(onStatus);

  useEffect(() => {
    originRef.current = origin;
    destinationRef.current = destination;
    onSummaryRef.current = onSummary;
    onStatusRef.current = onStatus;
  });

  const originKey = serializeEndpoint(origin);
  const destinationKey = serializeEndpoint(destination);

  useEffect(() => {
    if (!originKey || !destinationKey) {
      polylinesRef.current.forEach(p => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onSummaryRef.current(null);
      onStatusRef.current({loading: false, error: null});
      return;
    }

    if (!routesLib || !map) {
      return;
    }

    const requestKey = `${originKey}->${destinationKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach(p => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach(p => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      const reqOrigin = originRef.current;
      const reqDest = destinationRef.current;
      if (!reqOrigin || !reqDest) return;

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: reqOrigin,
        destination: reqDest,
        travelMode: 'DRIVING',
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = {key: requestKey, promise: activePromise};
    }

    onStatusRef.current({loading: true, error: null});

    activePromise
      .then(({routes}) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onStatusRef.current({loading: false, error: null});

        if (!routes || routes.length === 0) {
          onSummaryRef.current(null);
          onStatusRef.current({
            loading: false,
            error: 'រកមិនឃើញផ្លូវរវាងទីតាំងទាំងពីរនេះទេ។',
          });
          return;
        }

        const primaryRoute = routes[0];
        const newPolylines = primaryRoute.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#1D4ED8',
            strokeOpacity: 0.9,
            strokeWeight: 6,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primaryRoute.viewport) {
          map.fitBounds(primaryRoute.viewport, {
            top: 80,
            right: 48,
            bottom: 80,
            left: 48,
          });
        }

        const rawPath = primaryRoute.path ?? [];
        const normalizedPath: LatLngPoint[] = rawPath.map(pt => {
          const anyPt = pt as {lat: number | (() => number); lng: number | (() => number)};
          return {
            lat: typeof anyPt.lat === 'function' ? anyPt.lat() : anyPt.lat,
            lng: typeof anyPt.lng === 'function' ? anyPt.lng() : anyPt.lng,
          };
        });

        onSummaryRef.current({
          distanceMeters: primaryRoute.distanceMeters ?? 0,
          durationMillis: primaryRoute.durationMillis ?? 0,
          path: normalizedPath,
        });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        onSummaryRef.current(null);
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429') || msg.includes('OVER_QUERY_LIMIT')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
        }
        onStatusRef.current({
          loading: false,
          error: 'មិនអាចគណនាផ្លូវបានទេ សូមពិនិត្យការភ្ជាប់អ៊ីនធឺណិត ឬសាកល្បងម្ដងទៀត។',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destinationKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach(p => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}
