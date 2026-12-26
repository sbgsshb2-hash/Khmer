export type VehicleType = 'car' | 'taxi' | 'motorbike';

export type RoadZoneId =
  | 'school'
  | 'urban'
  | 'suburban'
  | 'national'
  | 'expressway';

export interface LatLngPoint {
  lat: number;
  lng: number;
}

export interface PinnedSpeedSign {
  id: string;
  label: string;
  limitKmh: number;
  lat: number;
  lng: number;
  vehicleScope: 'all' | 'car_taxi' | 'motorbike';
  createdAt: string;
  note?: string;
}

export interface SavedLocation {
  id: string;
  name: string;
  address?: string;
  lat: number;
  lng: number;
  category: 'pickup' | 'home' | 'checkpoint' | 'station';
  createdAt: string;
}

export interface RoadZoneDefinition {
  id: RoadZoneId;
  nameKm: string;
  nameEn: string;
  descriptionKm: string;
  limits: Record<VehicleType, number>;
  allowedMotorbike: boolean;
  vietnamRefNoteKm: string;
}

export type SpeedStatusLevel = 'safe' | 'approaching' | 'over';

export interface SpeedEvaluation {
  status: SpeedStatusLevel;
  currentKmh: number;
  limitKmh: number;
  deltaKmh: number;
  ratio: number;
}

export const ROAD_ZONES: RoadZoneDefinition[] = [
  {
    id: 'school',
    nameKm: 'តំបន់សាលារៀន',
    nameEn: 'School Zone',
    descriptionKm: 'ផ្លូវមុខសាលារៀន មន្ទីរពេទ្យ ឬទីប្រជុំជនតូច',
    limits: {
      car: 30,
      taxi: 30,
      motorbike: 30,
    },
    allowedMotorbike: true,
    vietnamRefNoteKm: 'ប្រហាក់ប្រហែលតំបន់កំណត់ពិសេស 30 km/h',
  },
  {
    id: 'urban',
    nameKm: 'ក្នុងក្រុង / ទីប្រជុំជន',
    nameEn: 'Urban / Built-up Area',
    descriptionKm: 'តំបន់មានផ្ទះសម្បែង និងប្រជាជនរស់នៅកុះករ',
    limits: {
      car: 40,
      taxi: 40,
      motorbike: 40,
    },
    allowedMotorbike: true,
    vietnamRefNoteKm: 'នៅវៀតណាម៖ 50-60 km/h (ឡាន/ម៉ូតូ តាមផ្លូវបំបែកទ្រូង)',
  },
  {
    id: 'suburban',
    nameKm: 'ក្រៅទីប្រជុំជន',
    nameEn: 'Suburban / Provincial',
    descriptionKm: 'ផ្លូវខេត្ត ឬផ្លូវកាត់តំបន់ស្រុកភូមិ',
    limits: {
      car: 60,
      taxi: 60,
      motorbike: 50,
    },
    allowedMotorbike: true,
    vietnamRefNoteKm: 'នៅវៀតណាម៖ ឡាន 80 km/h · ម៉ូតូ 60-70 km/h',
  },
  {
    id: 'national',
    nameKm: 'ផ្លូវជាតិ',
    nameEn: 'National Highway',
    descriptionKm: 'ផ្លូវជាតិធំៗសម្រាប់ដំណើរផ្លូវឆ្ងាយ',
    limits: {
      car: 80,
      taxi: 80,
      motorbike: 60,
    },
    allowedMotorbike: true,
    vietnamRefNoteKm: 'នៅវៀតណាម៖ ឡាន 80-90 km/h · ម៉ូតូ 60-70 km/h',
  },
  {
    id: 'expressway',
    nameKm: 'ផ្លូវល្បឿនលឿន',
    nameEn: 'Expressway',
    descriptionKm: 'ផ្លូវល្បឿនលឿន (ហាមម៉ូតូតូចចូលបើកបរ)',
    limits: {
      car: 120,
      taxi: 120,
      motorbike: 60,
    },
    allowedMotorbike: false,
    vietnamRefNoteKm: 'ផ្លូវល្បឿនលឿន៖ 80–120 km/h (ហាមម៉ូតូ)',
  },
];

export const VEHICLE_LABELS: Record<
  VehicleType,
  {km: string; en: string; shortKm: string}
> = {
  car: {km: 'រថយន្តផ្ទាល់ខ្លួន', en: 'Car', shortKm: 'ឡាន'},
  taxi: {km: 'រថយន្តតាក់ស៊ី', en: 'Taxi', shortKm: 'តាក់ស៊ី'},
  motorbike: {km: 'ម៉ូតូ', en: 'Motorbike', shortKm: 'ម៉ូតូ'},
};

export const DEFAULT_CENTER_PHNOM_PENH: LatLngPoint = {
  lat: 11.5564,
  lng: 104.9282,
};

export const SPEED_SIGN_PRESETS = [30, 40, 50, 60, 70, 80, 90, 100, 120] as const;

export function getZoneDefinition(zoneId: RoadZoneId): RoadZoneDefinition {
  return ROAD_ZONES.find(z => z.id === zoneId) ?? ROAD_ZONES[1];
}

export function doesSignApplyToVehicle(
  sign: PinnedSpeedSign,
  vehicleType: VehicleType
): boolean {
  if (sign.vehicleScope === 'all') return true;
  if (sign.vehicleScope === 'motorbike') return vehicleType === 'motorbike';
  return vehicleType === 'car' || vehicleType === 'taxi';
}

export function calculateEffectiveSpeedLimit(
  zoneId: RoadZoneId,
  vehicleType: VehicleType,
  nearbySign?: PinnedSpeedSign | null
): {limitKmh: number; source: 'zone' | 'sign'; restrictedWarning: boolean} {
  const zone = getZoneDefinition(zoneId);
  const restrictedWarning = vehicleType === 'motorbike' && !zone.allowedMotorbike;

  if (nearbySign && doesSignApplyToVehicle(nearbySign, vehicleType)) {
    return {
      limitKmh: Math.max(10, Math.round(nearbySign.limitKmh)),
      source: 'sign',
      restrictedWarning,
    };
  }

  return {
    limitKmh: zone.limits[vehicleType],
    source: 'zone',
    restrictedWarning,
  };
}

export function evaluateSpeedStatus(
  currentSpeedKmh: number,
  limitKmh: number
): SpeedEvaluation {
  const safeLimit = Math.max(10, Math.round(limitKmh));
  const safeCurrent = Math.max(0, Math.round(currentSpeedKmh));
  const deltaKmh = safeCurrent - safeLimit;
  const ratio = safeCurrent / safeLimit;

  let status: SpeedStatusLevel = 'safe';
  if (safeCurrent > safeLimit) {
    status = 'over';
  } else if (safeCurrent >= safeLimit - 5 && safeCurrent > 0) {
    status = 'approaching';
  }

  return {
    status,
    currentKmh: safeCurrent,
    limitKmh: safeLimit,
    deltaKmh,
    ratio,
  };
}

export function mpsToKmh(speedMps: number | null | undefined): number {
  if (speedMps == null || !Number.isFinite(speedMps) || speedMps <= 0) {
    return 0;
  }
  return Math.round(speedMps * 3.6);
}

const EARTH_RADIUS_M = 6_371_000;

function toRadians(deg: number): number {
  return (deg * Math.PI) / 180;
}

export function calculateDistanceMeters(a: LatLngPoint, b: LatLngPoint): number {
  const dLat = toRadians(b.lat - a.lat);
  const dLng = toRadians(b.lng - a.lng);
  const lat1 = toRadians(a.lat);
  const lat2 = toRadians(b.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(Math.max(0, 1 - h)));
  return EARTH_RADIUS_M * c;
}

export function findUpcomingSpeedSigns(
  position: LatLngPoint,
  signs: PinnedSpeedSign[],
  vehicleType: VehicleType,
  maxRadiusMeters = 5000
): Array<{sign: PinnedSpeedSign; distanceMeters: number}> {
  return signs
    .filter(sign => doesSignApplyToVehicle(sign, vehicleType))
    .map(sign => ({
      sign,
      distanceMeters: calculateDistanceMeters(position, {
        lat: sign.lat,
        lng: sign.lng,
      }),
    }))
    .filter(item => item.distanceMeters <= maxRadiusMeters)
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

export function findActiveNearbySpeedSign(
  position: LatLngPoint,
  signs: PinnedSpeedSign[],
  vehicleType: VehicleType,
  activationRadiusMeters = 350
): PinnedSpeedSign | null {
  const matches = findUpcomingSpeedSigns(
    position,
    signs,
    vehicleType,
    activationRadiusMeters
  );
  return matches.length > 0 ? matches[0].sign : null;
}

export function calculateCompassCardinal(headingDeg: number | null | undefined): {
  deg: number;
  km: string;
  en: string;
} {
  if (headingDeg == null || !Number.isFinite(headingDeg)) {
    return {deg: 0, km: '—', en: '—'};
  }
  const normalized = ((headingDeg % 360) + 360) % 360;
  const sectors: Array<{km: string; en: string}> = [
    {km: 'ជើង', en: 'N'},
    {km: 'ឦសាន', en: 'NE'},
    {km: 'កើត', en: 'E'},
    {km: 'អាគ្នេយ៍', en: 'SE'},
    {km: 'ត្បូង', en: 'S'},
    {km: 'និរតី', en: 'SW'},
    {km: 'លិច', en: 'W'},
    {km: 'ពាយ័ព្យ', en: 'NW'},
  ];
  const index = Math.round(normalized / 45) % 8;
  return {
    deg: Math.round(normalized),
    km: sectors[index].km,
    en: sectors[index].en,
  };
}

export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) return '0 ម៉ែត្រ';
  if (meters < 1000) {
    return `${Math.round(meters)} ម.`;
  }
  const km = meters / 1000;
  return `${km >= 100 ? km.toFixed(0) : km.toFixed(1)} គ.ម.`;
}

export function formatDuration(millis: number): string {
  if (!Number.isFinite(millis) || millis <= 0) return '0 នាទី';
  const totalMinutes = Math.max(1, Math.round(millis / 60000));
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes} នាទី`;
  if (minutes === 0) return `${hours} ម៉ោង`;
  return `${hours} ម៉ោង ${minutes} នាទី`;
}

export function buildGoogleMapsLink(coords: LatLngPoint): string {
  return `https://www.google.com/maps/search/?api=1&query=${coords.lat.toFixed(6)},${coords.lng.toFixed(6)}`;
}

export function buildGoogleMapsDirectionsLink(
  destination: LatLngPoint,
  origin?: LatLngPoint | null
): string {
  const destStr = `${destination.lat.toFixed(6)},${destination.lng.toFixed(6)}`;
  const originPart = origin
    ? `&origin=${origin.lat.toFixed(6)},${origin.lng.toFixed(6)}`
    : '';
  return `https://www.google.com/maps/dir/?api=1${originPart}&destination=${destStr}&travelmode=driving`;
}

export function shouldRefreshPlaceLookup(
  previous: LatLngPoint | null,
  next: LatLngPoint,
  minDistanceMeters = 60
): boolean {
  if (!previous) return true;
  return calculateDistanceMeters(previous, next) >= minDistanceMeters;
}

export function formatShareLocationText(params: {
  coords: LatLngPoint;
  placeName: string;
  speedKmh: number;
  limitKmh: number;
  vehicleType: VehicleType;
}): string {
  const {coords, placeName, speedKmh, limitKmh, vehicleType} = params;
  const link = buildGoogleMapsLink(coords);
  const coordStr = `${coords.lat.toFixed(6)}, ${coords.lng.toFixed(6)}`;
  const vehicle = VEHICLE_LABELS[vehicleType].shortKm;

  const lines = [
    `ទីតាំងខ្ញុំបច្ចុប្បន្ន (${vehicle})`,
    placeName ? `កន្លែង៖ ${placeName}` : '',
    `កូអរដោនេ៖ ${coordStr}`,
    `ល្បឿន៖ ${Math.round(speedKmh)} / ${Math.round(limitKmh)} km/h`,
    `ផែនទី៖ ${link}`,
  ].filter(Boolean);

  return lines.join('\n');
}

export function interpolateCoordinates(
  from: LatLngPoint,
  to: LatLngPoint,
  t: number
): LatLngPoint {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    lat: from.lat + (to.lat - from.lat) * clamped,
    lng: from.lng + (to.lng - from.lng) * clamped,
  };
}

export type KhmerVoiceAlertKind =
  | 'overspeed'
  | 'approaching'
  | 'sign_ahead'
  | 'limit_changed'
  | 'restricted'
  | 'route_ready'
  | 'test';

export function buildKhmerVoiceMessage(params: {
  kind: KhmerVoiceAlertKind;
  limitKmh: number;
  currentKmh?: number;
  distanceMeters?: number;
  destinationName?: string;
}): string {
  const limit = Math.max(10, Math.round(params.limitKmh));
  const current = Math.max(0, Math.round(params.currentKmh ?? 0));

  switch (params.kind) {
    case 'overspeed':
      return `ប្រយ័ត្ន! អ្នកកំពុងបើកបរ ${current} គីឡូម៉ែត្រក្នុងមួយម៉ោង លើសផ្លាកកំណត់ ${limit}។ សូមបន្ថយល្បឿនភ្លាម!`;
    case 'approaching':
      return `ជិតដល់ល្បឿនកំណត់ ${limit} គីឡូម៉ែត្រក្នុងមួយម៉ោងហើយ សូមប្រុងប្រយ័ត្ន។`;
    case 'sign_ahead': {
      const rawDist = params.distanceMeters ?? 200;
      const distText =
        rawDist >= 1000
          ? `${(rawDist / 1000).toFixed(rawDist >= 10000 ? 0 : 1)} គីឡូម៉ែត្រ`
          : `${Math.max(50, Math.round(rawDist / 50) * 50)} ម៉ែត្រ`;
      return `ខាងមុខប្រហែល ${distText} មានផ្លាកកំណត់ល្បឿន ${limit}។ សូមត្រៀមបន្ថយល្បឿន។`;
    }
    case 'limit_changed':
      return `ប្ដូរផ្លាកល្បឿន! ឥឡូវនេះកំណត់ ${limit} គីឡូម៉ែត្រក្នុងមួយម៉ោង។`;
    case 'restricted':
      return 'ប្រយ័ត្ន! ផ្លូវល្បឿនលឿនហាមម៉ូតូចូលបើកបរ។ សូមប្ដូរផ្លូវជាបន្ទាន់!';
    case 'route_ready': {
      const km = ((params.distanceMeters ?? 0) / 1000).toFixed(
        (params.distanceMeters ?? 0) >= 100000 ? 0 : 1
      );
      const dest = params.destinationName ? `ទៅ ${params.destinationName}` : 'ដែលអ្នកបានជ្រើស';
      return `បានរកឃើញផ្លូវ${dest} ចម្ងាយ ${km} គីឡូម៉ែត្រ។ ផ្លាកល្បឿនចាប់ផ្ដើម ${limit} គីឡូម៉ែត្រក្នុងមួយម៉ោង។`;
    }
    case 'test':
      return `សំឡេងរំលឹកជាភាសាខ្មែររួចរាល់ហើយ។ ផ្លាកកំណត់ល្បឿនបច្ចុប្បន្ន ${limit} គីឡូម៉ែត្រក្នុងមួយម៉ោង។ សូមបើកបរដោយសុវត្ថិភាព!`;
  }
}

/**
 * Returns a concise, reusable Khmer phrase per alert kind so server/client TTS
 * caching achieves near-100% cache hit rates and stays within Free Tier quotas.
 */
export function buildKhmerVoiceSpeechText(kind: KhmerVoiceAlertKind): string {
  switch (kind) {
    case 'overspeed':
      return 'ប្រយ័ត្ន! អ្នកកំពុងបើកបរលើសល្បឿនកំណត់ហើយ។ សូមបន្ថយល្បឿនភ្លាម!';
    case 'approaching':
      return 'ជិតដល់ល្បឿនកំណត់ហើយ សូមប្រុងប្រយ័ត្ន។';
    case 'sign_ahead':
    case 'limit_changed':
      return 'ខាងមុខមានផ្លាកកំណត់ល្បឿន។ សូមត្រៀមបន្ថយល្បឿន។';
    case 'restricted':
      return 'ប្រយ័ត្ន! ផ្លូវល្បឿនលឿនហាមម៉ូតូចូលបើកបរ។ សូមប្ដូរផ្លូវជាបន្ទាន់!';
    case 'route_ready':
      return 'បានរកឃើញផ្លូវហើយ។ សូមគោរពផ្លាកល្បឿន និងបើកបរដោយសុវត្ថិភាព!';
    case 'test':
      return 'សំឡេងរំលឹកជាភាសាខ្មែររួចរាល់ហើយ។ សូមបើកបរដោយសុវត្ថិភាព!';
  }
}

export interface RouteSpeedCheckpoint {
  id: string;
  index: number;
  labelKm: string;
  zoneId: RoadZoneId;
  limitKmh: number;
  distanceFromStartMeters: number;
  lat: number;
  lng: number;
  restrictedForMotorbike: boolean;
}

/**
 * Returns a point at fraction [0..1] along a polyline path based on real cumulative distance.
 */
export function getPointAlongPath(
  path: LatLngPoint[],
  fraction: number
): LatLngPoint | null {
  if (path.length === 0) return null;
  if (path.length === 1) return path[0];

  const clamped = Math.max(0, Math.min(1, fraction));
  if (clamped === 0) return path[0];
  if (clamped === 1) return path[path.length - 1];

  const cumDistances: number[] = [0];
  let total = 0;
  for (let i = 1; i < path.length; i += 1) {
    total += calculateDistanceMeters(path[i - 1], path[i]);
    cumDistances.push(total);
  }
  if (total <= 0) return path[0];

  const target = total * clamped;
  for (let i = 1; i < cumDistances.length; i += 1) {
    if (cumDistances[i] >= target) {
      const segStart = cumDistances[i - 1];
      const segLen = cumDistances[i] - segStart;
      const t = segLen > 0 ? (target - segStart) / segLen : 0;
      return interpolateCoordinates(path[i - 1], path[i], t);
    }
  }
  return path[path.length - 1];
}

/**
 * Generates ordered speed limit sign checkpoints directly ON a real route polyline
 * so drivers can see every expected speed zone across city or provincial trips.
 */
export function generateRouteSpeedCheckpoints(params: {
  path: LatLngPoint[];
  totalDistanceMeters: number;
  vehicleType: VehicleType;
  isExpressway?: boolean;
}): RouteSpeedCheckpoint[] {
  const {path, totalDistanceMeters, vehicleType, isExpressway = false} = params;
  if (path.length < 2 || totalDistanceMeters <= 0) return [];

  const isMoto = vehicleType === 'motorbike';

  type SegmentSpec = {
    fraction: number;
    labelKm: string;
    zoneId: RoadZoneId;
    limitKmh: number;
    restrictedForMotorbike?: boolean;
  };

  let specs: SegmentSpec[];
  if (totalDistanceMeters < 10_000) {
    // Short city trip: departure, midpoint, destination slowdown
    specs = [
      {fraction: 0.08, labelKm: 'ចាប់ផ្ដើមក្នុងក្រុង', zoneId: 'urban', limitKmh: 40},
      {fraction: 0.5, labelKm: 'កណ្ដាលផ្លូវទីប្រជុំជន', zoneId: 'urban', limitKmh: 40},
      {fraction: 0.9, labelKm: 'ជិតដល់គោលដៅ', zoneId: 'school', limitKmh: 30},
    ];
  } else if (totalDistanceMeters < 45_000) {
    // Medium suburban / nearby province trip
    specs = [
      {fraction: 0.05, labelKm: 'ចេញពីទីក្រុង', zoneId: 'urban', limitKmh: 40},
      {
        fraction: 0.3,
        labelKm: 'ក្រៅទីប្រជុំជន',
        zoneId: 'suburban',
        limitKmh: isMoto ? 50 : 60,
      },
      {
        fraction: 0.65,
        labelKm: 'ផ្លូវជាតិធំ',
        zoneId: 'national',
        limitKmh: isMoto ? 60 : 80,
      },
      {fraction: 0.92, labelKm: 'ចូលតំបន់គោលដៅ', zoneId: 'urban', limitKmh: 40},
    ];
  } else if (isExpressway) {
    // Long expressway corridor (e.g., Phnom Penh - Sihanoukville Expressway)
    specs = [
      {fraction: 0.04, labelKm: 'ចេញពីក្រុងភ្នំពេញ', zoneId: 'urban', limitKmh: 40},
      {
        fraction: 0.14,
        labelKm: 'ច្រកចូលផ្លូវល្បឿនលឿន',
        zoneId: 'expressway',
        limitKmh: isMoto ? 60 : 100,
        restrictedForMotorbike: isMoto,
      },
      {
        fraction: 0.38,
        labelKm: 'ផ្លូវល្បឿនលឿន (គន្លងមេ)',
        zoneId: 'expressway',
        limitKmh: isMoto ? 60 : 120,
        restrictedForMotorbike: isMoto,
      },
      {
        fraction: 0.64,
        labelKm: 'ផ្លូវល្បឿនលឿន (គន្លងមេ)',
        zoneId: 'expressway',
        limitKmh: isMoto ? 60 : 120,
        restrictedForMotorbike: isMoto,
      },
      {
        fraction: 0.85,
        labelKm: 'ច្រកចេញបន្ថយល្បឿន',
        zoneId: 'suburban',
        limitKmh: isMoto ? 50 : 60,
      },
      {fraction: 0.95, labelKm: 'ចូលទីរួមខេត្តគោលដៅ', zoneId: 'urban', limitKmh: 40},
    ];
  } else {
    // Long provincial national highway
    specs = [
      {fraction: 0.04, labelKm: 'ចេញពីទីប្រជុំជន', zoneId: 'urban', limitKmh: 40},
      {
        fraction: 0.16,
        labelKm: 'ផ្លូវក្រៅក្រុង',
        zoneId: 'suburban',
        limitKmh: isMoto ? 50 : 60,
      },
      {
        fraction: 0.34,
        labelKm: 'ផ្លូវជាតិ',
        zoneId: 'national',
        limitKmh: isMoto ? 60 : 80,
      },
      {
        fraction: 0.52,
        labelKm: 'កាត់ទីប្រជុំជនស្រុក',
        zoneId: 'urban',
        limitKmh: isMoto ? 40 : 50,
      },
      {
        fraction: 0.72,
        labelKm: 'ផ្លូវជាតិធំ',
        zoneId: 'national',
        limitKmh: isMoto ? 60 : 90,
      },
      {
        fraction: 0.86,
        labelKm: 'បន្ថយល្បឿនមុនចូលខេត្ត',
        zoneId: 'suburban',
        limitKmh: isMoto ? 50 : 60,
      },
      {fraction: 0.96, labelKm: 'ចូលទីរួមខេត្តគោលដៅ', zoneId: 'urban', limitKmh: 40},
    ];
  }

  return specs
    .map((spec, idx) => {
      const point = getPointAlongPath(path, spec.fraction);
      if (!point) return null;
      return {
        id: `route-cp-${idx}-${spec.zoneId}`,
        index: idx,
        labelKm: spec.labelKm,
        zoneId: spec.zoneId,
        limitKmh: spec.limitKmh,
        distanceFromStartMeters: Math.round(totalDistanceMeters * spec.fraction),
        lat: point.lat,
        lng: point.lng,
        restrictedForMotorbike: Boolean(spec.restrictedForMotorbike),
      } satisfies RouteSpeedCheckpoint;
    })
    .filter((item): item is RouteSpeedCheckpoint => item !== null);
}

/**
 * Computes approximate progress distance along a route polyline from a live GPS point,
 * plus distance off the route so off-route positions do not trigger false sign switches.
 */
export function getRouteProgressFromPosition(
  position: LatLngPoint,
  path: LatLngPoint[],
  totalDistanceMeters: number
): {distanceAlongMeters: number; offRouteMeters: number} | null {
  if (path.length === 0 || totalDistanceMeters <= 0) return null;
  if (path.length === 1) {
    return {
      distanceAlongMeters: 0,
      offRouteMeters: Math.round(calculateDistanceMeters(position, path[0])),
    };
  }

  let bestAlong = 0;
  let bestOffRoute = Infinity;
  let cumDist = 0;
  const metersPerDegLat = 111_320;

  for (let i = 1; i < path.length; i += 1) {
    const a = path[i - 1];
    const b = path[i];
    const segLen = calculateDistanceMeters(a, b);
    const midLatRad = (((a.lat + b.lat) / 2) * Math.PI) / 180;
    const metersPerDegLng = metersPerDegLat * Math.cos(midLatRad);

    const dx = (b.lng - a.lng) * metersPerDegLng;
    const dy = (b.lat - a.lat) * metersPerDegLat;
    const px = (position.lng - a.lng) * metersPerDegLng;
    const py = (position.lat - a.lat) * metersPerDegLat;
    const lenSq = dx * dx + dy * dy;
    const t = lenSq > 0 ? Math.max(0, Math.min(1, (px * dx + py * dy) / lenSq)) : 0;

    const proj = interpolateCoordinates(a, b, t);
    const offDist = calculateDistanceMeters(position, proj);
    if (offDist < bestOffRoute) {
      bestOffRoute = offDist;
      bestAlong = cumDist + segLen * t;
    }

    cumDist += segLen;
  }

  const ratio = cumDist > 0 ? bestAlong / cumDist : 0;
  return {
    distanceAlongMeters: Math.round(ratio * totalDistanceMeters),
    offRouteMeters: Math.round(bestOffRoute),
  };
}

/**
 * Resolves the active passed speed limit checkpoint and the next upcoming checkpoint
 * along an active route from a live GPS coordinate.
 */
export function resolveActiveRouteCheckpoint(params: {
  position: LatLngPoint;
  path: LatLngPoint[];
  totalDistanceMeters: number;
  checkpoints: RouteSpeedCheckpoint[];
  maxOffRouteMeters?: number;
  aheadTriggerMeters?: number;
}): {
  activeCheckpoint: RouteSpeedCheckpoint | null;
  nextCheckpoint: RouteSpeedCheckpoint | null;
  distanceToNextMeters: number | null;
} {
  const {
    position,
    path,
    totalDistanceMeters,
    checkpoints,
    maxOffRouteMeters = 3000,
    aheadTriggerMeters = 200,
  } = params;

  if (checkpoints.length === 0) {
    return {activeCheckpoint: null, nextCheckpoint: null, distanceToNextMeters: null};
  }

  const progress = getRouteProgressFromPosition(
    position,
    path,
    totalDistanceMeters
  );
  if (!progress || progress.offRouteMeters > maxOffRouteMeters) {
    return {activeCheckpoint: null, nextCheckpoint: null, distanceToNextMeters: null};
  }

  let activeCheckpoint = checkpoints[0];
  let nextCheckpoint: RouteSpeedCheckpoint | null = null;

  for (let i = 1; i < checkpoints.length; i += 1) {
    const cp = checkpoints[i];
    if (cp.distanceFromStartMeters <= progress.distanceAlongMeters + aheadTriggerMeters) {
      activeCheckpoint = cp;
    } else {
      nextCheckpoint = cp;
      break;
    }
  }

  return {
    activeCheckpoint,
    nextCheckpoint,
    distanceToNextMeters: nextCheckpoint
      ? Math.max(0, nextCheckpoint.distanceFromStartMeters - progress.distanceAlongMeters)
      : null,
  };
}
