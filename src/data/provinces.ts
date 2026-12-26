import type {LatLngPoint} from '../utils/trafficLogic';

export interface ProvincePreset {
  id: string;
  nameKm: string;
  highwayKm: string;
  isExpressway?: boolean;
  coords: LatLngPoint;
}

/** Public geographic centers for Cambodian provinces used as quick route destinations. */
export const CAMBODIA_PROVINCES: ProvincePreset[] = [
  {
    id: 'siem-reap',
    nameKm: 'សៀមរាប',
    highwayKm: 'ផ្លូវជាតិ 6',
    coords: {lat: 13.3633, lng: 103.8564},
  },
  {
    id: 'sihanoukville',
    nameKm: 'ព្រះសីហនុ',
    highwayKm: 'ផ្លូវល្បឿនលឿន',
    isExpressway: true,
    coords: {lat: 10.6275, lng: 103.5221},
  },
  {
    id: 'kampot',
    nameKm: 'កំពត',
    highwayKm: 'ផ្លូវជាតិ 3',
    coords: {lat: 10.6104, lng: 104.1815},
  },
  {
    id: 'battambang',
    nameKm: 'បាត់ដំបង',
    highwayKm: 'ផ្លូវជាតិ 5',
    coords: {lat: 13.0957, lng: 103.2022},
  },
  {
    id: 'kampong-cham',
    nameKm: 'កំពង់ចាម',
    highwayKm: 'ផ្លូវជាតិ 6/7',
    coords: {lat: 11.9934, lng: 105.4635},
  },
  {
    id: 'kep',
    nameKm: 'កែប',
    highwayKm: 'ផ្លូវជាតិ 3/33',
    coords: {lat: 10.4829, lng: 104.3167},
  },
  {
    id: 'takeo',
    nameKm: 'តាកែវ',
    highwayKm: 'ផ្លូវជាតិ 2',
    coords: {lat: 10.9908, lng: 104.785},
  },
  {
    id: 'prey-veng',
    nameKm: 'ព្រៃវែង',
    highwayKm: 'ផ្លូវជាតិ 1/11',
    coords: {lat: 11.4868, lng: 105.3253},
  },
];
