import { Stop } from './Stop';
import { FareSummary } from './Fare';

export interface SegmentStopTime {
  id: string;
  name: string;
  arrivalTime?: Date;
  departureTime?: Date;
  scheduledArrivalTime?: Date;
  scheduledDepartureTime?: Date;
  track?: string;
  scheduledTrack?: string;
}

export interface TripSegment {
  id: string;
  type: 'WALK' | 'TRANSIT';
  mode?: string; // e.g., 'BUS', 'TRAM', 'TRAIN', 'SUBWAY'
  lineName?: string;
  direction?: string;
  agencyName?: string;
  routeType?: number;
  tripId?: string;
  routeColor?: string;
  routeTextColor?: string;
  realTime?: boolean;
  scheduled?: boolean;
  from: Stop;
  to: Stop;
  departureTime: Date;
  arrivalTime: Date;
  scheduledDepartureTime?: Date;
  scheduledArrivalTime?: Date;
  fromTrack?: string;
  fromScheduledTrack?: string;
  toTrack?: string;
  toScheduledTrack?: string;
  distanceMeters?: number;
  intermediateStops?: SegmentStopTime[];
  delayDeparture?: number; // in seconds
  delayArrival?: number; // in seconds
  duration: number; // in seconds
}

export interface Trip {
  id: string;
  segments: TripSegment[];
  departureTime: Date;
  arrivalTime: Date;
  duration: number; // in seconds
  transfers: number;
  fare?: FareSummary;
}
