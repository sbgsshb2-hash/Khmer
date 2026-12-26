import type {
  PinnedSpeedSign,
  RoadZoneId,
  SavedLocation,
  VehicleType,
} from './trafficLogic';

const KEYS = {
  signs: 'phlov_khmer_pinned_signs_v1',
  savedLocations: 'phlov_khmer_saved_locations_v1',
  vehicle: 'phlov_khmer_vehicle_v1',
  zone: 'phlov_khmer_zone_v1',
  soundEnabled: 'phlov_khmer_sound_v1',
};

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota or private mode failures
  }
}

export function loadPinnedSigns(): PinnedSpeedSign[] {
  return readJson<PinnedSpeedSign[]>(KEYS.signs, []);
}

export function savePinnedSigns(signs: PinnedSpeedSign[]): void {
  writeJson(KEYS.signs, signs);
}

export function loadSavedLocations(): SavedLocation[] {
  return readJson<SavedLocation[]>(KEYS.savedLocations, []);
}

export function saveSavedLocations(locations: SavedLocation[]): void {
  writeJson(KEYS.savedLocations, locations);
}

export function loadVehiclePref(): VehicleType {
  const value = readJson<string>(KEYS.vehicle, 'car');
  if (value === 'car' || value === 'taxi' || value === 'motorbike') {
    return value;
  }
  return 'car';
}

export function saveVehiclePref(vehicle: VehicleType): void {
  writeJson(KEYS.vehicle, vehicle);
}

export function loadZonePref(): RoadZoneId {
  const value = readJson<string>(KEYS.zone, 'urban');
  if (
    value === 'school' ||
    value === 'urban' ||
    value === 'suburban' ||
    value === 'national' ||
    value === 'expressway'
  ) {
    return value;
  }
  return 'urban';
}

export function saveZonePref(zone: RoadZoneId): void {
  writeJson(KEYS.zone, zone);
}

export function loadSoundPref(): boolean {
  return readJson<boolean>(KEYS.soundEnabled, true);
}

export function saveSoundPref(enabled: boolean): void {
  writeJson(KEYS.soundEnabled, enabled);
}
