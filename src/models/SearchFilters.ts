import { Stop } from './Stop';

export type TransitModeFilter =
  | 'TRANSIT'
  | 'TRAM'
  | 'SUBWAY'
  | 'BUS'
  | 'COACH'
  | 'RAIL'
  | 'FERRY';

export interface ConnectionSearchFilters {
  departAtISO?: string;
  arriveBy?: boolean;
  viaStops?: Stop[];
  maxTransfers?: number;
  maxTravelTimeMinutes?: number;
  transitModes?: TransitModeFilter[];
}
