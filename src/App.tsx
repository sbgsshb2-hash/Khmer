import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {APIProvider} from '@vis.gl/react-google-maps';
import {
  Bookmark,
  ChevronDown,
  ChevronUp,
  MapPin,
  Navigation,
  Route,
  Share2,
  ShieldAlert,
} from 'lucide-react';
import {LiveDrivePanel} from './components/LiveDrivePanel';
import {LiveMapCanvas} from './components/LiveMapCanvas';
import {PinSignModal} from './components/PinSignModal';
import type {SelectedPlaceValue} from './components/PlaceAutocompleteInput';
import {RoadSignsPanel} from './components/RoadSignsPanel';
import {RoutePlannerPanel} from './components/RoutePlannerPanel';
import type {RouteSummary} from './components/RouteLayer';
import {SavedPanel} from './components/SavedPanel';
import {ShareLocationModal} from './components/ShareLocationModal';
import {SpeedCockpitOverlay} from './components/SpeedCockpitOverlay';
import type {ProvincePreset} from './data/provinces';
import {
  speakKhmerRoadAlert,
  stopActiveKhmerVoice,
} from './utils/soundAlert';
import {
  loadPinnedSigns,
  loadSavedLocations,
  loadSoundPref,
  loadVehiclePref,
  loadZonePref,
  savePinnedSigns,
  saveSavedLocations,
  saveSoundPref,
  saveVehiclePref,
  saveZonePref,
} from './utils/storage';
import {
  DEFAULT_CENTER_PHNOM_PENH,
  calculateEffectiveSpeedLimit,
  evaluateSpeedStatus,
  findActiveNearbySpeedSign,
  findUpcomingSpeedSigns,
  generateRouteSpeedCheckpoints,
  getPointAlongPath,
  mpsToKmh,
  resolveActiveRouteCheckpoint,
  shouldRefreshPlaceLookup,
  type KhmerVoiceAlertKind,
  type LatLngPoint,
  type PinnedSpeedSign,
  type RoadZoneId,
  type RouteSpeedCheckpoint,
  type SavedLocation,
  type VehicleType,
} from './utils/trafficLogic';

type ActiveTab = 'drive' | 'route' | 'signs' | 'saved';

const TAB_ITEMS: Array<{id: ActiveTab; label: string; icon: typeof MapPin}> = [
  {id: 'drive', label: 'ផែនទី', icon: Navigation},
  {id: 'route', label: 'ផ្លូវឆ្ងាយ', icon: Route},
  {id: 'signs', label: 'ផ្លាកសញ្ញា', icon: ShieldAlert},
  {id: 'saved', label: 'បានរក្សាទុក', icon: Bookmark},
];

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string) || '';

export default function App() {
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [activeTab, setActiveTab] = useState<ActiveTab>('drive');
  const [mobileSheetExpanded, setMobileSheetExpanded] = useState(false);
  const desktopAsideRef = useRef<HTMLElement | null>(null);
  const mobileSheetScrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (desktopAsideRef.current) desktopAsideRef.current.scrollTop = 0;
    if (mobileSheetScrollRef.current) mobileSheetScrollRef.current.scrollTop = 0;
  }, [activeTab]);

  // Driver preferences (persisted in localStorage)
  const [vehicleType, setVehicleType] = useState<VehicleType>(loadVehiclePref);
  const [zoneId, setZoneId] = useState<RoadZoneId>(loadZonePref);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(loadSoundPref);
  const [pinnedSigns, setPinnedSigns] = useState<PinnedSpeedSign[]>(loadPinnedSigns);
  const [savedLocations, setSavedLocations] =
    useState<SavedLocation[]>(loadSavedLocations);

  // GPS & live speed state
  const [currentCoords, setCurrentCoords] = useState<LatLngPoint>(
    DEFAULT_CENTER_PHNOM_PENH
  );
  const [placeName, setPlaceName] = useState('រាជធានីភ្នំពេញ (ទីតាំងចាប់ផ្ដើម)');
  const [fullAddress, setFullAddress] = useState('');
  const [gpsSpeedKmh, setGpsSpeedKmh] = useState<number>(0);
  const [headingDeg, setHeadingDeg] = useState<number | null>(null);
  const [accuracyMeters, setAccuracyMeters] = useState<number | null>(null);
  const [gpsActive, setGpsActive] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);
  const [gpsError, setGpsError] = useState<string | null>(null);
  const [followUser, setFollowUser] = useState(true);
  const [resolveRequestNonce, setResolveRequestNonce] = useState(0);
  const lastResolvedCoordsRef = useRef<LatLngPoint | null>(null);

  // Map focus state
  const [focusPoint, setFocusPoint] = useState<LatLngPoint | null>(null);
  const [focusNonce, setFocusNonce] = useState(0);

  // Simulation speed state for testing alerts
  const [isSimulating, setIsSimulating] = useState(false);
  const [simulatedSpeedKmh, setSimulatedSpeedKmh] = useState(40);
  const simDirectionRef = useRef<1 | -1>(1);

  // Khmer voice alert UI feedback state
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [lastVoiceText, setLastVoiceText] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const prevStatusRef = useRef<string>('safe');
  const prevRestrictedRef = useRef<boolean>(false);
  const announcedSignIdsRef = useRef<Set<string>>(new Set());

  // Modals & pin mode
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [pinModeActive, setPinModeActive] = useState(false);
  const [pinModalCoords, setPinModalCoords] = useState<LatLngPoint | null>(null);

  // Route planner state
  const [originText, setOriginText] = useState('');
  const [destText, setDestText] = useState('');
  const [routeOrigin, setRouteOrigin] = useState<LatLngPoint | null>(null);
  const [routeDest, setRouteDest] = useState<LatLngPoint | null>(null);
  const [routeDestLabel, setRouteDestLabel] = useState('');
  const [routeIsExpressway, setRouteIsExpressway] = useState(false);
  const [routeSummary, setRouteSummary] = useState<RouteSummary | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [activeCheckpointId, setActiveCheckpointId] = useState<string | null>(null);
  const [checkpointInfoNonce, setCheckpointInfoNonce] = useState(0);
  const [isDrivingRoute, setIsDrivingRoute] = useState(false);
  const announcedRouteKeyRef = useRef<string>('');
  const driveProgressRef = useRef<number>(0);
  const lastLiveCpIdRef = useRef<string | null>(null);
  const lastLiveRouteKeyRef = useRef<string>('');
  const prevEffectiveLimitRef = useRef<number | null>(null);
  const prevActiveSignIdRef = useRef<string | null>(null);
  const manualCheckpointOverrideRef = useRef<boolean>(false);

  // Listen for Google Maps quota/auth events
  useEffect(() => {
    const onQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', onQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', onQuotaExceeded);
    };
  }, []);

  // Persist user data & preferences
  useEffect(() => saveVehiclePref(vehicleType), [vehicleType]);
  useEffect(() => saveZonePref(zoneId), [zoneId]);
  useEffect(() => saveSoundPref(soundEnabled), [soundEnabled]);
  useEffect(() => savePinnedSigns(pinnedSigns), [pinnedSigns]);
  useEffect(() => saveSavedLocations(savedLocations), [savedLocations]);

  // Continuous live phone GPS watchPosition with indoor Wi-Fi/cell fallback
  const watchIdRef = useRef<number | null>(null);
  const startGpsWatch = useCallback(
    (options?: {silentOnError?: boolean; recenter?: boolean}) => {
      const silent = options?.silentOnError ?? false;
      const shouldRecenter = options?.recenter ?? true;

      if (!('geolocation' in navigator)) {
        if (!silent) {
          setGpsError('ឧបករណ៍នេះមិនគាំទ្រ GPS ទេ។');
        }
        return;
      }

      if (!silent) {
        setGpsLoading(true);
      }
      setGpsError(null);
      if (shouldRecenter) {
        setFollowUser(true);
      }

      const handleSuccess = (pos: GeolocationPosition, isInitialFix: boolean) => {
        const nextCoords = {
          lat: pos.coords.latitude,
          lng: pos.coords.longitude,
        };
        setCurrentCoords(nextCoords);
        if (isInitialFix && shouldRecenter) {
          setFocusPoint(nextCoords);
          setFocusNonce(n => n + 1);
        }
        setGpsSpeedKmh(mpsToKmh(pos.coords.speed));
        setHeadingDeg(pos.coords.heading);
        setAccuracyMeters(pos.coords.accuracy);
        setGpsActive(true);
        setGpsLoading(false);
        setGpsError(null);

        if (
          isInitialFix ||
          shouldRefreshPlaceLookup(lastResolvedCoordsRef.current, nextCoords, 60)
        ) {
          lastResolvedCoordsRef.current = nextCoords;
          setResolveRequestNonce(n => n + 1);
        }
      };

      const startWatcher = () => {
        if (watchIdRef.current != null) {
          navigator.geolocation.clearWatch(watchIdRef.current);
          watchIdRef.current = null;
        }
        watchIdRef.current = navigator.geolocation.watchPosition(
          pos => handleSuccess(pos, false),
          () => {
            // Keep current position on transient watch failures
          },
          {enableHighAccuracy: true, maximumAge: 2500, timeout: 15000}
        );
      };

      const handleFailure = (
        err: GeolocationPositionError,
        allowCoarseRetry: boolean
      ) => {
        if (allowCoarseRetry && err.code !== err.PERMISSION_DENIED) {
          navigator.geolocation.getCurrentPosition(
            pos => {
              handleSuccess(pos, true);
              startWatcher();
            },
            fallbackErr => handleFailure(fallbackErr, false),
            {enableHighAccuracy: false, timeout: 12000, maximumAge: 30000}
          );
          return;
        }

        setGpsLoading(false);
        if (silent) return;
        if (err.code === err.PERMISSION_DENIED) {
          setGpsError(
            'សូមអនុញ្ញាតការប្រើទីតាំង (Location) ក្នុងទូរសព្ទ ឬកម្មវិធីរុករក ដើម្បីភ្ជាប់ GPS ផ្ទាល់។'
          );
        } else {
          setGpsError(
            'មិនអាចចាប់សញ្ញា GPS បានទេឥឡូវនេះ។ សូមបើក Location លើទូរសព្ទ ហើយចុចសាកល្បងម្ដងទៀត។'
          );
        }
      };

      navigator.geolocation.getCurrentPosition(
        pos => {
          handleSuccess(pos, true);
          startWatcher();
        },
        err => handleFailure(err, true),
        {enableHighAccuracy: true, timeout: 10000, maximumAge: 5000}
      );
    },
    []
  );

  // Automatically connect to phone GPS on launch (silent if permission blocked)
  useEffect(() => {
    startGpsWatch({silentOnError: true, recenter: true});
    return () => {
      if (watchIdRef.current != null && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [startGpsWatch]);

  // Speed simulator gentle cruise loop
  useEffect(() => {
    if (!isSimulating) return;
    const timer = window.setInterval(() => {
      setSimulatedSpeedKmh(prev => {
        let next = prev + simDirectionRef.current * 4;
        if (next >= 96) {
          next = 96;
          simDirectionRef.current = -1;
        } else if (next <= 28) {
          next = 28;
          simDirectionRef.current = 1;
        }
        return next;
      });
    }, 650);
    return () => window.clearInterval(timer);
  }, [isSimulating]);

  // Route speed checkpoints computed directly along the active blue route
  const routeCheckpoints = useMemo(
    () =>
      routeSummary
        ? generateRouteSpeedCheckpoints({
            path: routeSummary.path,
            totalDistanceMeters: routeSummary.distanceMeters,
            vehicleType,
            isExpressway: routeIsExpressway,
          })
        : [],
    [routeSummary, vehicleType, routeIsExpressway]
  );

  const activeCheckpoint = useMemo(
    () => routeCheckpoints.find(cp => cp.id === activeCheckpointId) ?? null,
    [routeCheckpoints, activeCheckpointId]
  );

  // Live GPS / drive-along matching against speed checkpoints on the blue route
  const liveRouteMatch = useMemo(
    () =>
      routeSummary && routeCheckpoints.length > 0
        ? resolveActiveRouteCheckpoint({
            position: currentCoords,
            path: routeSummary.path,
            totalDistanceMeters: routeSummary.distanceMeters,
            checkpoints: routeCheckpoints,
          })
        : {
            activeCheckpoint: null,
            nextCheckpoint: null,
            distanceToNextMeters: null,
          },
    [currentCoords, routeSummary, routeCheckpoints]
  );

  // Derived active speed sign & status evaluation
  const nearbySigns = useMemo(
    () => findUpcomingSpeedSigns(currentCoords, pinnedSigns, vehicleType, 5000),
    [currentCoords, pinnedSigns, vehicleType]
  );

  const activeSign = useMemo(
    () =>
      findActiveNearbySpeedSign(currentCoords, pinnedSigns, vehicleType, 350),
    [currentCoords, pinnedSigns, vehicleType]
  );

  const baseEffectiveLimit = useMemo(
    () => calculateEffectiveSpeedLimit(zoneId, vehicleType, activeSign),
    [zoneId, vehicleType, activeSign]
  );

  // Priority: nearby real-world pinned sign (350m) > route checkpoint > road zone default
  const effectiveLimit = useMemo(() => {
    if (activeSign) {
      return baseEffectiveLimit;
    }
    if (activeCheckpoint) {
      return {
        limitKmh: activeCheckpoint.limitKmh,
        source: 'sign' as const,
        restrictedWarning:
          activeCheckpoint.restrictedForMotorbike ||
          baseEffectiveLimit.restrictedWarning,
      };
    }
    return baseEffectiveLimit;
  }, [activeSign, activeCheckpoint, baseEffectiveLimit]);

  const activeSpeedKmh =
    isSimulating || (simulatedSpeedKmh !== 40 && !gpsActive)
      ? simulatedSpeedKmh
      : gpsActive
        ? gpsSpeedKmh
        : 0;

  const speedEvaluation = useMemo(
    () => evaluateSpeedStatus(activeSpeedKmh, effectiveLimit.limitKmh),
    [activeSpeedKmh, effectiveLimit.limitKmh]
  );

  const triggerKhmerAlert = useCallback(
    (params: {
      kind: KhmerVoiceAlertKind;
      limitKmh: number;
      currentKmh?: number;
      distanceMeters?: number;
      destinationName?: string;
      force?: boolean;
    }) => {
      setVoiceError(null);
      void speakKhmerRoadAlert({
        ...params,
        callbacks: {
          onStart: text => {
            setLastVoiceText(text);
            setIsSpeaking(true);
          },
          onEnd: () => {
            setIsSpeaking(false);
          },
          onError: msg => {
            setVoiceError(msg);
          },
        },
      });
    },
    []
  );

  // Immediately speak Khmer warning on crossing into overspeed, and repeat while over
  useEffect(() => {
    const prevStatus = prevStatusRef.current;
    prevStatusRef.current = speedEvaluation.status;

    if (!soundEnabled) {
      stopActiveKhmerVoice();
      setIsSpeaking(false);
      return;
    }

    if (speedEvaluation.status === 'over') {
      triggerKhmerAlert({
        kind: 'overspeed',
        limitKmh: speedEvaluation.limitKmh,
        currentKmh: speedEvaluation.currentKmh,
        force: prevStatus !== 'over',
      });
    } else if (
      speedEvaluation.status === 'approaching' &&
      prevStatus === 'safe'
    ) {
      triggerKhmerAlert({
        kind: 'approaching',
        limitKmh: speedEvaluation.limitKmh,
        currentKmh: speedEvaluation.currentKmh,
      });
    }
  }, [
    soundEnabled,
    speedEvaluation.status,
    speedEvaluation.limitKmh,
    speedEvaluation.currentKmh,
    triggerKhmerAlert,
  ]);

  // Immediately speak Khmer warning if motorbike enters expressway zone
  useEffect(() => {
    const wasRestricted = prevRestrictedRef.current;
    prevRestrictedRef.current = effectiveLimit.restrictedWarning;
    if (soundEnabled && effectiveLimit.restrictedWarning && !wasRestricted) {
      triggerKhmerAlert({
        kind: 'restricted',
        limitKmh: effectiveLimit.limitKmh,
        force: true,
      });
    }
  }, [soundEnabled, effectiveLimit.restrictedWarning, effectiveLimit.limitKmh, triggerKhmerAlert]);

  // Warn driver in Khmer when approaching a pinned speed limit sign within 450m
  useEffect(() => {
    if (!soundEnabled || nearbySigns.length === 0) return;
    const closest = nearbySigns[0];
    if (
      closest.distanceMeters <= 450 &&
      !announcedSignIdsRef.current.has(closest.sign.id)
    ) {
      announcedSignIdsRef.current.add(closest.sign.id);
      triggerKhmerAlert({
        kind: 'sign_ahead',
        limitKmh: closest.sign.limitKmh,
        distanceMeters: closest.distanceMeters,
        force: true,
      });
    }
  }, [soundEnabled, nearbySigns, triggerKhmerAlert]);

  // Immediately announce new limit when entering a real-world pinned sign (350m)
  useEffect(() => {
    const prevSignId = prevActiveSignIdRef.current;
    const nextSignId = activeSign?.id ?? null;
    prevActiveSignIdRef.current = nextSignId;

    const prevLimit = prevEffectiveLimitRef.current;
    prevEffectiveLimitRef.current = effectiveLimit.limitKmh;

    if (
      soundEnabled &&
      activeSign &&
      nextSignId !== prevSignId &&
      prevLimit != null &&
      effectiveLimit.limitKmh !== prevLimit
    ) {
      triggerKhmerAlert({
        kind: 'limit_changed',
        limitKmh: effectiveLimit.limitKmh,
        force: true,
      });
    }
  }, [soundEnabled, activeSign, effectiveLimit.limitKmh, triggerKhmerAlert]);

  // Immediately select first speed sign and announce new blue route in Khmer
  useEffect(() => {
    if (!routeSummary || routeCheckpoints.length === 0 || !routeDest) return;
    const routeKey = `${routeDest.lat.toFixed(5)},${routeDest.lng.toFixed(5)}:${routeSummary.distanceMeters}:${routeIsExpressway}`;
    if (announcedRouteKeyRef.current === routeKey) return;
    announcedRouteKeyRef.current = routeKey;

    const first = routeCheckpoints[0];
    lastLiveRouteKeyRef.current = routeKey;
    lastLiveCpIdRef.current = first.id;
    manualCheckpointOverrideRef.current = false;
    setActiveCheckpointId(first.id);
    setCheckpointInfoNonce(0);
    setZoneId(first.zoneId);

    if (soundEnabled) {
      triggerKhmerAlert({
        kind: 'route_ready',
        limitKmh: first.limitKmh,
        distanceMeters: routeSummary.distanceMeters,
        destinationName: routeDestLabel || undefined,
        force: true,
      });
    }
  }, [
    routeSummary,
    routeCheckpoints,
    routeDest,
    routeDestLabel,
    routeIsExpressway,
    soundEnabled,
    triggerKhmerAlert,
  ]);

  // Unified auto-switch: update big speed limit sign & alert immediately whenever
  // real Phone GPS OR drive-along preview reaches a new speed checkpoint on the blue route
  useEffect(() => {
    if (!routeSummary || !routeDest || routeCheckpoints.length === 0) {
      lastLiveCpIdRef.current = null;
      lastLiveRouteKeyRef.current = '';
      return;
    }

    const routeKey = `${routeDest.lat.toFixed(5)},${routeDest.lng.toFixed(5)}:${routeSummary.distanceMeters}:${routeIsExpressway}`;
    if (lastLiveRouteKeyRef.current !== routeKey) return;

    const shouldAutoTrack = gpsActive || isDrivingRoute;
    if (!shouldAutoTrack) return;

    const matchedCp = liveRouteMatch.activeCheckpoint;
    if (!matchedCp) return;

    // Skip if user manually clicked a different checkpoint while phone hasn't reached a new one
    if (matchedCp.id === lastLiveCpIdRef.current) return;
    if (manualCheckpointOverrideRef.current && !isDrivingRoute) {
      // Allow real GPS movement to a NEW checkpoint to take back control
      manualCheckpointOverrideRef.current = false;
    }

    const previousCp = routeCheckpoints.find(cp => cp.id === lastLiveCpIdRef.current) ?? null;
    lastLiveCpIdRef.current = matchedCp.id;

    setActiveCheckpointId(matchedCp.id);
    setZoneId(matchedCp.zoneId);
    if (isDrivingRoute) {
      setCheckpointInfoNonce(n => n + 1);
      setSimulatedSpeedKmh(Math.max(20, matchedCp.limitKmh - 5));
    }

    const limitChanged = !previousCp || previousCp.limitKmh !== matchedCp.limitKmh;
    if (soundEnabled && (limitChanged || matchedCp.restrictedForMotorbike)) {
      triggerKhmerAlert({
        kind: matchedCp.restrictedForMotorbike ? 'restricted' : 'limit_changed',
        limitKmh: matchedCp.limitKmh,
        force: true,
      });
    }
  }, [
    routeSummary,
    routeDest,
    routeIsExpressway,
    routeCheckpoints,
    liveRouteMatch.activeCheckpoint,
    gpsActive,
    isDrivingRoute,
    soundEnabled,
    triggerKhmerAlert,
  ]);

  // Simulate driving smoothly along the active blue route polyline;
  // checkpoint switching and Khmer voice alerts run in the unified effect above.
  useEffect(() => {
    if (!isDrivingRoute || !routeSummary || routeSummary.path.length < 2) {
      return;
    }

    const timer = window.setInterval(() => {
      driveProgressRef.current += 0.025;
      const progress = Math.min(1, driveProgressRef.current);
      const nextPt = getPointAlongPath(routeSummary.path, progress);
      if (nextPt) {
        setCurrentCoords(nextPt);
      }

      if (progress >= 1) {
        setIsDrivingRoute(false);
        driveProgressRef.current = 0;
      }
    }, 500);

    return () => window.clearInterval(timer);
  }, [isDrivingRoute, routeSummary]);

  const handleConfirmPinSign = (
    signData: Omit<PinnedSpeedSign, 'id' | 'createdAt'>
  ) => {
    const newSign: PinnedSpeedSign = {
      ...signData,
      id: `sign-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setPinnedSigns(prev => [newSign, ...prev]);
    setPinModeActive(false);
    setFocusPoint({lat: newSign.lat, lng: newSign.lng});
    setFocusNonce(n => n + 1);
  };

  const handleAddSavedLocation = (
    name: string,
    category: SavedLocation['category']
  ) => {
    const newLoc: SavedLocation = {
      id: `loc-${Date.now()}`,
      name,
      address: placeName,
      lat: currentCoords.lat,
      lng: currentCoords.lng,
      category,
      createdAt: new Date().toISOString(),
    };
    setSavedLocations(prev => [newLoc, ...prev]);
  };

  const handleSelectOrigin = (place: SelectedPlaceValue) => {
    setIsDrivingRoute(false);
    setRouteOrigin(place.location);
  };

  const handleSelectDest = (place: SelectedPlaceValue) => {
    setIsDrivingRoute(false);
    setFollowUser(false);
    announcedRouteKeyRef.current = '';
    setRouteOrigin(prev => prev ?? currentCoords);
    if (!originText) {
      setOriginText(placeName || 'ទីតាំងខ្ញុំបច្ចុប្បន្ន');
    }
    setRouteDest(place.location);
    setRouteDestLabel(place.name);
    setRouteIsExpressway(
      place.name.toLowerCase().includes('expressway') ||
        place.name.includes('ល្បឿនលឿន')
    );
    setMobileSheetExpanded(false);
  };

  const handleSelectProvince = (province: ProvincePreset) => {
    setIsDrivingRoute(false);
    setFollowUser(false);
    announcedRouteKeyRef.current = '';
    setOriginText(placeName || 'ទីតាំងខ្ញុំបច្ចុប្បន្ន');
    setDestText(province.nameKm);
    setRouteOrigin(currentCoords);
    setRouteDest(province.coords);
    setRouteDestLabel(province.nameKm);
    setRouteIsExpressway(Boolean(province.isExpressway));
    setMobileSheetExpanded(false);
  };

  const handleMapClickForRoute = (coords: LatLngPoint) => {
    setIsDrivingRoute(false);
    setFollowUser(false);
    announcedRouteKeyRef.current = '';
    setOriginText(placeName || 'ទីតាំងខ្ញុំបច្ចុប្បន្ន');
    setDestText(`${coords.lat.toFixed(4)}, ${coords.lng.toFixed(4)}`);
    setRouteOrigin(currentCoords);
    setRouteDest(coords);
    setRouteDestLabel('ទីតាំងដែលអ្នកបានចុច');
    setRouteIsExpressway(false);
    setActiveTab('route');
    setMobileSheetExpanded(false);
  };

  const handleSelectRouteCheckpoint = (cp: RouteSpeedCheckpoint) => {
    setFollowUser(false);
    manualCheckpointOverrideRef.current = true;
    setActiveCheckpointId(cp.id);
    setCheckpointInfoNonce(n => n + 1);
    setZoneId(cp.zoneId);
    setFocusPoint({lat: cp.lat, lng: cp.lng});
    setFocusNonce(n => n + 1);
    if (soundEnabled) {
      triggerKhmerAlert({
        kind: cp.restrictedForMotorbike ? 'restricted' : 'sign_ahead',
        limitKmh: cp.limitKmh,
        distanceMeters: cp.distanceFromStartMeters,
        force: true,
      });
    }
  };

  const handleToggleDriveRoute = () => {
    if (isDrivingRoute) {
      setIsDrivingRoute(false);
      return;
    }
    if (!routeSummary || routeSummary.path.length < 2) return;
    driveProgressRef.current = 0;
    lastLiveCpIdRef.current = null;
    manualCheckpointOverrideRef.current = false;
    setFollowUser(true);
    setIsDrivingRoute(true);
    setMobileSheetExpanded(false);
  };

  const handleClearRoute = () => {
    setIsDrivingRoute(false);
    driveProgressRef.current = 0;
    lastLiveCpIdRef.current = null;
    lastLiveRouteKeyRef.current = '';
    manualCheckpointOverrideRef.current = false;
    announcedRouteKeyRef.current = '';
    setOriginText('');
    setDestText('');
    setRouteOrigin(null);
    setRouteDest(null);
    setRouteDestLabel('');
    setRouteIsExpressway(false);
    setRouteSummary(null);
    setRouteError(null);
    setActiveCheckpointId(null);
    setCheckpointInfoNonce(0);
    setFollowUser(true);
  };

  const handleJumpToPoint = (point: LatLngPoint) => {
    setFocusPoint(point);
    setFocusNonce(n => n + 1);
    setActiveTab('drive');
    setMobileSheetExpanded(false);
  };

  const handleTabSelect = (tab: ActiveTab) => {
    setActiveTab(tab);
    setMobileSheetExpanded(true);
  };

  const renderPanelContent = () => {
    switch (activeTab) {
      case 'drive':
        return (
          <LiveDrivePanel
            vehicleType={vehicleType}
            onVehicleChange={setVehicleType}
            zoneId={zoneId}
            onZoneChange={nextZone => {
              setActiveCheckpointId(null);
              setZoneId(nextZone);
            }}
            currentCoords={currentCoords}
            placeName={placeName}
            fullAddress={fullAddress}
            headingDeg={headingDeg}
            accuracyMeters={accuracyMeters}
            gpsActive={gpsActive}
            gpsLoading={gpsLoading}
            gpsError={gpsError}
            onCheckLocation={() => startGpsWatch({silentOnError: false, recenter: true})}
            onOpenShare={() => setShareModalOpen(true)}
            onOpenPinSign={() => setPinModalCoords(currentCoords)}
            pinModeActive={pinModeActive}
            onTogglePinMode={() => {
              setPinModeActive(v => !v);
              setMobileSheetExpanded(false);
            }}
            effectiveLimitKmh={effectiveLimit.limitKmh}
            limitSource={effectiveLimit.source}
            nearbySigns={nearbySigns}
            isSimulating={isSimulating}
            simulatedSpeedKmh={simulatedSpeedKmh}
            onToggleSimulation={() => setIsSimulating(s => !s)}
            onSimulatedSpeedChange={val => {
              setSimulatedSpeedKmh(val);
            }}
            isSpeaking={isSpeaking}
            voiceError={voiceError}
            onTestKhmerVoice={() => {
              if (!soundEnabled) setSoundEnabled(true);
              triggerKhmerAlert({
                kind: 'test',
                limitKmh: effectiveLimit.limitKmh,
                currentKmh: speedEvaluation.currentKmh,
                force: true,
              });
            }}
          />
        );
      case 'route':
        return (
          <RoutePlannerPanel
            vehicleType={vehicleType}
            originText={originText}
            destText={destText}
            destLabel={routeDestLabel}
            onOriginTextChange={setOriginText}
            onDestTextChange={setDestText}
            onSelectOrigin={handleSelectOrigin}
            onSelectDest={handleSelectDest}
            onSelectProvince={handleSelectProvince}
            onUseCurrentAsOrigin={() => {
              setOriginText(placeName || 'ទីតាំងខ្ញុំបច្ចុប្បន្ន');
              setRouteOrigin(currentCoords);
            }}
            onClearRoute={handleClearRoute}
            routeSummary={routeSummary}
            routeOriginCoords={routeOrigin}
            routeDestCoords={routeDest}
            routeLoading={routeLoading}
            routeError={routeError}
            routeCheckpoints={routeCheckpoints}
            activeCheckpointId={activeCheckpointId}
            onSelectCheckpoint={handleSelectRouteCheckpoint}
            isDrivingRoute={isDrivingRoute}
            onToggleDriveRoute={handleToggleDriveRoute}
          />
        );
      case 'signs':
        return <RoadSignsPanel />;
      case 'saved':
        return (
          <SavedPanel
            savedLocations={savedLocations}
            pinnedSigns={pinnedSigns}
            currentCoords={currentCoords}
            currentPlaceName={placeName}
            onAddSavedLocation={handleAddSavedLocation}
            onDeleteSavedLocation={id =>
              setSavedLocations(prev => prev.filter(loc => loc.id !== id))
            }
            onDeletePinnedSign={id =>
              setPinnedSigns(prev => prev.filter(s => s.id !== id))
            }
            onJumpToPoint={handleJumpToPoint}
            onOpenPinSign={() => setPinModalCoords(currentCoords)}
          />
        );
    }
  };

  return (
    <APIProvider apiKey={MAPS_API_KEY} language="km" region="KH">
      <div className="flex h-dvh flex-col overflow-hidden bg-slate-50 text-slate-900">
        {/* Demo Key Quota Banner (only rendered on quota event) */}
        {quotaExceeded && (
          <div className="sticky top-0 z-50 border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-xs text-amber-900 shadow-xs md:text-sm">
            <span>
              Google Maps Platform quota reached. If you are the app owner, visit{' '}
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-amber-950 underline hover:text-amber-800"
              >
                maps developer site
              </a>{' '}
              for instructions to update your account.
            </span>
          </div>
        )}

        {/* Top Bar Contract: Brand — Single-Line Nav Tabs — 1 Primary Action */}
        <header className="z-30 flex h-14 shrink-0 items-center justify-between gap-8 border-b border-slate-200 bg-white px-4 lg:px-6">
          <a
            href="#top"
            onClick={e => {
              e.preventDefault();
              setActiveTab('drive');
            }}
            className="font-display text-lg font-extrabold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            ផ្លូវខ្មែរ
          </a>

          <nav
            aria-label="ម៉ឺនុយមេ"
            className="hidden items-center gap-6 lg:flex"
          >
            {TAB_ITEMS.map(item => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-2 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-blue-700'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                  {active && (
                    <span className="absolute right-0 -bottom-[11px] left-0 h-0.5 rounded-full bg-blue-600" />
                  )}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 whitespace-nowrap shrink-0"
          >
            <Share2 className="h-3.5 w-3.5" />
            <span>ផ្ញើទីតាំង</span>
          </button>
        </header>

        {/* Main Workspace: Desktop Split Rail + Full-Height Live Map */}
        <main className="relative flex min-h-0 flex-1 overflow-hidden">
          {/* Desktop Left Rail */}
          <aside
            ref={desktopAsideRef}
            className="thin-scroll hidden w-[400px] shrink-0 overflow-y-auto border-r border-slate-200 bg-slate-50 lg:block"
          >
            {renderPanelContent()}
          </aside>

          {/* Interactive Google Map Canvas */}
          <section className="relative min-h-0 flex-1">
            {MAPS_API_KEY ? (
              <LiveMapCanvas
                currentCoords={currentCoords}
                headingDeg={headingDeg}
                focusPoint={focusPoint}
                focusNonce={focusNonce}
                gpsActive={gpsActive}
                followUser={followUser}
                onFollowUserChange={setFollowUser}
                onCheckAndFollowGps={() =>
                  startGpsWatch({silentOnError: false, recenter: true})
                }
                pinnedSigns={pinnedSigns}
                savedLocations={savedLocations}
                pinModeActive={pinModeActive}
                routeOrigin={routeOrigin}
                routeDest={routeDest}
                routeDestPoint={routeDest}
                routeDestLabel={routeDestLabel}
                routeCheckpoints={routeCheckpoints}
                activeCheckpointId={activeCheckpointId}
                checkpointInfoNonce={checkpointInfoNonce}
                onMapClickForPin={coords => {
                  setPinModalCoords(coords);
                  setPinModeActive(false);
                }}
                onMapClickForRoute={handleMapClickForRoute}
                onSelectRouteCheckpoint={handleSelectRouteCheckpoint}
                onRouteSummary={setRouteSummary}
                onRouteStatus={state => {
                  setRouteLoading(state.loading);
                  setRouteError(state.error);
                }}
                onResolveNearbyPlaceName={(_pt, name, address) => {
                  setPlaceName(name);
                  setFullAddress(address);
                }}
                resolveRequestNonce={resolveRequestNonce}
                onDeletePinnedSign={id =>
                  setPinnedSigns(prev => prev.filter(s => s.id !== id))
                }
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center bg-slate-100 p-6 text-center text-sm text-slate-600">
                មិនទាន់មាន Google Maps API Key ទេ។ សូមកំណត់{' '}
                <code className="mx-1 font-mono text-xs">VITE_GOOGLE_MAPS_API_KEY</code>
              </div>
            )}

            {/* Floating Speed Sign & Live Speedometer HUD */}
            <div className="pointer-events-none absolute top-3 right-3 z-20 max-w-[calc(100vw-24px)] lg:top-4 lg:right-4">
              <SpeedCockpitOverlay
                evaluation={speedEvaluation}
                vehicleType={vehicleType}
                limitSource={effectiveLimit.source}
                restrictedWarning={effectiveLimit.restrictedWarning}
                soundEnabled={soundEnabled}
                isSpeaking={isSpeaking}
                lastVoiceText={lastVoiceText}
                isSimulating={isSimulating}
                nextCheckpoint={liveRouteMatch.nextCheckpoint}
                nextCheckpointDistanceMeters={liveRouteMatch.distanceToNextMeters}
                onToggleSound={() => setSoundEnabled(s => !s)}
              />
            </div>

            {/* Mobile Collapsible Bottom Drawer */}
            <div
              className={`absolute right-0 bottom-14 left-0 z-20 flex flex-col rounded-t-3xl border-t border-slate-200 bg-slate-50 shadow-2xl transition-transform duration-200 lg:hidden ${
                mobileSheetExpanded ? 'h-[62dvh]' : 'h-[52px]'
              }`}
            >
              <button
                type="button"
                onClick={() => setMobileSheetExpanded(e => !e)}
                aria-expanded={mobileSheetExpanded}
                aria-label={mobileSheetExpanded ? 'បង្រួមផ្ទាំងព័ត៌មាន' : 'ពង្រីកផ្ទាំងព័ត៌មាន'}
                className="flex min-h-[52px] w-full shrink-0 flex-col items-center justify-center gap-1 rounded-t-3xl bg-white px-4 py-2 border-b border-slate-200"
              >
                <span className="h-1 w-10 rounded-full bg-slate-300" />
                <div className="flex w-full items-center justify-between gap-2 text-xs font-bold text-slate-900">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`h-2 w-2 shrink-0 rounded-full ${
                        gpsActive ? 'bg-emerald-500' : 'bg-slate-300'
                      }`}
                    />
                    <span className="truncate">
                      {gpsActive ? 'GPS ផ្ទាល់' : TAB_ITEMS.find(t => t.id === activeTab)?.label}{' '}
                      · {placeName || 'ភ្នំពេញ'}
                    </span>
                  </span>
                  {mobileSheetExpanded ? (
                    <ChevronDown className="h-4 w-4 shrink-0 text-slate-500" />
                  ) : (
                    <ChevronUp className="h-4 w-4 shrink-0 text-slate-500" />
                  )}
                </div>
              </button>

              {mobileSheetExpanded && (
                <div
                  ref={mobileSheetScrollRef}
                  className="thin-scroll min-h-0 flex-1 overflow-y-auto"
                >
                  {renderPanelContent()}
                </div>
              )}
            </div>
          </section>
        </main>

        {/* Mobile Bottom Tab Navigation */}
        <nav
          aria-label="ម៉ឺនុយទូរស័ព្ទ"
          className="fixed right-0 bottom-0 left-0 z-30 grid h-14 grid-cols-4 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden"
        >
          {TAB_ITEMS.map(item => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleTabSelect(item.id)}
                className={`flex min-h-[44px] flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors ${
                  active ? 'text-blue-700' : 'text-slate-500'
                }`}
              >
                <Icon className="h-5 w-5" />
                <span className="whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Modals */}
        <ShareLocationModal
          open={shareModalOpen}
          onClose={() => setShareModalOpen(false)}
          coords={currentCoords}
          placeName={placeName}
          speedKmh={speedEvaluation.currentKmh}
          limitKmh={speedEvaluation.limitKmh}
          vehicleType={vehicleType}
        />

        <PinSignModal
          open={pinModalCoords != null}
          coords={pinModalCoords}
          onClose={() => setPinModalCoords(null)}
          onConfirm={handleConfirmPinSign}
        />
      </div>
    </APIProvider>
  );
}
