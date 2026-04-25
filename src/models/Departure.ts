export interface Departure {
  id: string;
  mode: string;
  lineName: string;
  direction: string;
  departureTime: Date;
  scheduledDepartureTime?: Date;
  delay?: number; // in seconds
  realTime?: boolean;
  cancelled?: boolean;
}