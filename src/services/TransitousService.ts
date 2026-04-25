import AsyncStorage from '@react-native-async-storage/async-storage';
import { Stop } from '../models/Stop';
import { Departure } from '../models/Departure';
import { SegmentStopTime, Trip, TripSegment } from '../models/Trip';
import { FareLegSummary, FareSummary } from '../models/Fare';
import { ConnectionSearchFilters, TransitModeFilter } from '../models/SearchFilters';

const USER_AGENT = 'Vedop/1.0 (mail@lukymas.eu.org)';
const STATION_CACHE_PREFIX = '@vedop_station_cache_';
const CONNECTION_CACHE_PREFIX = '@vedop_connection_cache_';
const DEPARTURE_CACHE_PREFIX = '@vedop_departure_cache_';
const TRIP_STOPS_CACHE_PREFIX = '@vedop_trip_stops_cache_';

const STATION_CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const CONNECTION_CACHE_TTL_MS = 60 * 1000;
const DEPARTURE_CACHE_TTL_MS = 30 * 1000;
const TRIP_STOPS_CACHE_TTL_MS = 10 * 60 * 1000;

type ServiceErrorCode = 'NETWORK' | 'API' | 'INVALID_RESPONSE' | 'INVALID_INPUT';

type JsonObject = Record<string, unknown>;

interface CachedPayload<T> {
  savedAt: number;
  data: T;
}

const DEFAULT_TRANSIT_MODES: TransitModeFilter[] = ['TRANSIT'];

interface SearchConnectionsOptions {
  time: Date;
  filters?: ConnectionSearchFilters;
}

export class TransitousServiceError extends Error {
  code: ServiceErrorCode;
  statusCode?: number;

  constructor(message: string, code: ServiceErrorCode, statusCode?: number) {
    super(message);
    this.name = 'TransitousServiceError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const isObject = (value: unknown): value is JsonObject =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const asString = (value: unknown): string | null => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return null;
};

const asNumber = (value: unknown): number | null => {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value;
  }
  if (typeof value === 'string') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) {
      return parsed;
    }
  }
  return null;
};

const asDate = (value: unknown): Date | null => {
  const asText = asString(value);
  if (!asText) {
    return null;
  }
  const date = new Date(asText);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date;
};

const parseStop = (value: unknown): Stop | null => {
  if (!isObject(value)) {
    return null;
  }

  const name = asString(value.name);
  if (!name) {
    return null;
  }

  const id = asString(value.stopId) ?? asString(value.id) ?? name;
  const lat = asNumber(value.lat) ?? undefined;
  const lon = asNumber(value.lon) ?? asNumber(value.lng) ?? undefined;

  return {
    id,
    name,
    lat,
    lng: lon,
  };
};

const parseVertexTrack = (value: unknown, scheduled = false): string | undefined => {
  if (!isObject(value)) {
    return undefined;
  }
  if (scheduled) {
    return asString(value.scheduledTrack) ?? undefined;
  }
  return asString(value.track) ?? asString(value.scheduledTrack) ?? undefined;
};

const parseIntermediateStopTime = (value: unknown, index: number): SegmentStopTime | null => {
  if (!isObject(value)) {
    return null;
  }

  const name = asString(value.name);
  if (!name) {
    return null;
  }

  const id = asString(value.stopId) ?? `${name}-${index}`;
  return {
    id,
    name,
    arrivalTime: asDate(value.arrival) ?? undefined,
    departureTime: asDate(value.departure) ?? undefined,
    scheduledArrivalTime: asDate(value.scheduledArrival) ?? undefined,
    scheduledDepartureTime: asDate(value.scheduledDeparture) ?? undefined,
    track: asString(value.track) ?? undefined,
    scheduledTrack: asString(value.scheduledTrack) ?? undefined,
  };
};

const parseStopTimeEntry = (
  value: unknown,
  fallbackId: string,
  fallbackName: string,
): SegmentStopTime | null => {
  if (!isObject(value)) {
    return null;
  }

  const name = asString(value.name) ?? fallbackName;
  if (!name) {
    return null;
  }

  return {
    id: asString(value.stopId) ?? asString(value.id) ?? fallbackId,
    name,
    arrivalTime: asDate(value.arrival) ?? asDate(value.departure) ?? undefined,
    departureTime: asDate(value.departure) ?? asDate(value.arrival) ?? undefined,
    scheduledArrivalTime: asDate(value.scheduledArrival) ?? undefined,
    scheduledDepartureTime: asDate(value.scheduledDeparture) ?? undefined,
    track: asString(value.track) ?? undefined,
    scheduledTrack: asString(value.scheduledTrack) ?? undefined,
  };
};

const parseLegStopTimeline = (leg: unknown): SegmentStopTime[] => {
  if (!isObject(leg)) {
    return [];
  }
  const from = parseStopTimeEntry(leg.from, 'from', asString(leg.tripFrom) ?? 'Start');
  const to = parseStopTimeEntry(leg.to, 'to', asString(leg.tripTo) ?? 'Cíl');
  const intermediate = Array.isArray(leg.intermediateStops)
    ? leg.intermediateStops
        .map((stop, index) => parseIntermediateStopTime(stop, index))
        .filter((stop): stop is SegmentStopTime => stop !== null)
    : [];

  if (!from || !to) {
    return [];
  }

  return [from, ...intermediate, to];
};

const normalizeTripStopsResponse = (value: unknown, requestedTripId?: string): SegmentStopTime[] => {
  if (!isObject(value) || !Array.isArray(value.legs)) {
    throw new TransitousServiceError('Transitous API vrátilo nečekaný formát detailu spoje.', 'INVALID_RESPONSE');
  }

  const legs = value.legs as unknown[];
  const preferredLeg =
    legs.find(
      leg =>
        isObject(leg) &&
        requestedTripId &&
        asString(leg.tripId) === requestedTripId,
    ) ?? legs.find(leg => isObject(leg) && asString((leg as JsonObject).mode) !== 'WALK') ?? legs[0];

  const stops = parseLegStopTimeline(preferredLeg);
  if (stops.length < 2) {
    throw new TransitousServiceError('Detail spoje neobsahuje použitelné zastávky.', 'INVALID_RESPONSE');
  }
  return stops;
};

const parseSegment = (value: unknown, tripIndex: number, segmentIndex: number): TripSegment | null => {
  if (!isObject(value)) {
    return null;
  }

  const from = parseStop(value.from);
  const to = parseStop(value.to);
  const departureTime = asDate(value.startTime);
  const arrivalTime = asDate(value.endTime);

  if (!from || !to || !departureTime || !arrivalTime) {
    return null;
  }

  const mode = asString(value.mode) ?? 'TRANSIT';
  const type: TripSegment['type'] = mode === 'WALK' ? 'WALK' : 'TRANSIT';
  const reportedDuration = asNumber(value.duration);
  const fallbackDuration = Math.max(
    0,
    Math.round((arrivalTime.getTime() - departureTime.getTime()) / 1000),
  );
  const intermediateStopsRaw = Array.isArray(value.intermediateStops) ? value.intermediateStops : [];
  const intermediateStops = intermediateStopsRaw
    .map((stop, index) => parseIntermediateStopTime(stop, index))
    .filter((stop): stop is SegmentStopTime => stop !== null);
  const fromVertex = isObject(value.from) ? value.from : null;
  const toVertex = isObject(value.to) ? value.to : null;
  const scheduledDepartureTime = asDate(value.scheduledStartTime) ?? asDate(fromVertex?.scheduledDeparture) ?? undefined;
  const scheduledArrivalTime = asDate(value.scheduledEndTime) ?? asDate(toVertex?.scheduledArrival) ?? undefined;
  const explicitDepartureDelay = asNumber(value.departureDelay);
  const explicitArrivalDelay = asNumber(value.arrivalDelay);
  const computedDepartureDelay =
    scheduledDepartureTime ? Math.round((departureTime.getTime() - scheduledDepartureTime.getTime()) / 1000) : undefined;
  const computedArrivalDelay =
    scheduledArrivalTime ? Math.round((arrivalTime.getTime() - scheduledArrivalTime.getTime()) / 1000) : undefined;

  return {
    id: `${tripIndex}-${segmentIndex}`,
    type,
    mode,
    lineName: asString(value.routeShortName) ?? asString(value.route) ?? undefined,
    direction: asString(value.headsign) ?? undefined,
    agencyName: asString(value.agencyName) ?? undefined,
    routeType: asNumber(value.routeType) ?? undefined,
    tripId: asString(value.tripId) ?? undefined,
    routeColor: asString(value.routeColor) ?? undefined,
    routeTextColor: asString(value.routeTextColor) ?? undefined,
    realTime: typeof value.realTime === 'boolean' ? value.realTime : undefined,
    scheduled: typeof value.scheduled === 'boolean' ? value.scheduled : undefined,
    from,
    to,
    departureTime,
    arrivalTime,
    scheduledDepartureTime,
    scheduledArrivalTime,
    fromTrack: parseVertexTrack(fromVertex),
    fromScheduledTrack: parseVertexTrack(fromVertex, true),
    toTrack: parseVertexTrack(toVertex),
    toScheduledTrack: parseVertexTrack(toVertex, true),
    distanceMeters: asNumber(value.distance) ?? undefined,
    intermediateStops,
    duration: reportedDuration ?? fallbackDuration,
    delayDeparture: explicitDepartureDelay ?? computedDepartureDelay,
    delayArrival: explicitArrivalDelay ?? computedArrivalDelay,
  };
};

const parseFareSummary = (value: unknown): FareSummary | undefined => {
  if (!isObject(value) || !Array.isArray(value.fareTransfers)) {
    return undefined;
  }

  const fareTransfers = value.fareTransfers as unknown[];
  if (fareTransfers.length === 0) {
    return undefined;
  }

  let totalAmount = 0;
  let currency = 'CZK';
  const legs: FareLegSummary[] = [];

  for (const ft of fareTransfers) {
    if (!isObject(ft)) continue;

    // Transfer products (AB part)
    if (Array.isArray(ft.transferProducts)) {
      for (const tp of ft.transferProducts) {
        if (isObject(tp)) {
          const amount = asNumber(tp.amount);
          const cur = asString(tp.currency);
          const name = asString(tp.name);
          if (amount !== null && amount > 0 && cur && name) {
            totalAmount += amount;
            currency = cur;
            legs.push({ name, amount, currency: cur });
          }
        }
      }
    }

    // Effective fare leg products
    if (Array.isArray(ft.effectiveFareLegProducts)) {
      for (const legProducts of ft.effectiveFareLegProducts) {
        if (!Array.isArray(legProducts)) continue;
        // Find the cheapest default-category product from the first option set
        let cheapest: { name: string; amount: number; currency: string } | null = null;
        for (const optionSet of legProducts) {
          if (!Array.isArray(optionSet)) continue;
          for (const product of optionSet) {
            if (!isObject(product)) continue;
            const amount = asNumber(product.amount);
            const cur = asString(product.currency);
            const name = asString(product.name);
            if (amount === null || !cur || !name) continue;
            // Prefer default fare category
            const riderCat = isObject(product.riderCategory) ? product.riderCategory : null;
            const isDefault = riderCat ? riderCat.isDefaultFareCategory === true : true;
            if (!isDefault) continue;
            if (cheapest === null || amount < cheapest.amount) {
              cheapest = { name, amount, currency: cur };
            }
          }
        }
        if (cheapest && cheapest.amount > 0) {
          totalAmount += cheapest.amount;
          currency = cheapest.currency;
          legs.push(cheapest);
        }
      }
    }
  }

  if (totalAmount <= 0 && legs.length === 0) {
    return undefined;
  }

  return { totalAmount, currency, legs };
};

const parseTrip = (value: unknown, tripIndex: number): Trip | null => {
  if (!isObject(value)) {
    return null;
  }

  const rawLegs = Array.isArray(value.legs) ? value.legs : [];
  const segments = rawLegs
    .map((leg, segmentIndex) => parseSegment(leg, tripIndex, segmentIndex))
    .filter((segment): segment is TripSegment => segment !== null);

  if (segments.length === 0) {
    return null;
  }

  const departureTime = asDate(value.startTime) ?? segments[0].departureTime;
  const arrivalTime = asDate(value.endTime) ?? segments[segments.length - 1].arrivalTime;
  const duration =
    asNumber(value.duration) ??
    Math.max(0, Math.round((arrivalTime.getTime() - departureTime.getTime()) / 1000));
  const transfers =
    asNumber(value.transfers) ??
    Math.max(0, segments.filter(segment => segment.type === 'TRANSIT').length - 1);
  const fare = parseFareSummary(value);

  return {
    id: `trip-${tripIndex}-${departureTime.getTime()}`,
    segments,
    departureTime,
    arrivalTime,
    duration,
    transfers,
    fare,
  };
};

const parseDeparture = (value: unknown, index: number): Departure | null => {
  if (!isObject(value)) {
    return null;
  }

  const trip = isObject(value.trip) ? value.trip : null;
  const route = trip && isObject(trip.route) ? trip.route : null;
  const departure = isObject(value.departure) ? value.departure : null;
  const arrival = isObject(value.arrival) ? value.arrival : null;
  const place = isObject(value.place) ? value.place : null;
  const departureTime = asDate(departure?.time) ?? asDate(arrival?.time) ?? asDate(place?.departure);

  if (!departureTime) {
    return null;
  }

  const scheduledDepartureTime = asDate(place?.scheduledDeparture) ?? undefined;
  const realTime = typeof value.realTime === 'boolean' ? value.realTime : undefined;
  const cancelled = typeof place?.cancelled === 'boolean' ? place.cancelled : undefined;

  return {
    id: `dep-${index}-${departureTime.getTime()}`,
    mode: asString(route?.mode) ?? asString(value.mode) ?? 'Spoj',
    lineName: asString(route?.shortName) ?? asString(route?.longName) ?? '',
    direction: asString(trip?.headsign) ?? asString(value.headsign) ?? '',
    departureTime,
    scheduledDepartureTime,
    delay: asNumber(departure?.delay) ?? 0,
    realTime,
    cancelled,
  };
};

const normalizeStationList = (value: unknown): Stop[] => {
  if (!Array.isArray(value)) {
    throw new TransitousServiceError('Transitous API vrátilo nečekaný formát zastávek.', 'INVALID_RESPONSE');
  }

  const normalized = value
    .map(item => {
      if (!isObject(item)) {
        return null;
      }

      const name = asString(item.name);
      if (!name) {
        return null;
      }

      const id = asString(item.id) ?? name;
      const lat = asNumber(item.lat) ?? undefined;
      const lng = asNumber(item.lon) ?? undefined;

      return {
        id,
        name,
        lat,
        lng,
      } as Stop;
    })
    .filter((stop): stop is Stop => stop !== null);

  const uniqueById = new Map<string, Stop>();
  normalized.forEach(stop => {
    if (!uniqueById.has(stop.id)) {
      uniqueById.set(stop.id, stop);
    }
  });

  return Array.from(uniqueById.values());
};

const normalizeTripList = (value: unknown): Trip[] => {
  if (!isObject(value) || !Array.isArray(value.itineraries)) {
    throw new TransitousServiceError('Transitous API vrátilo nečekaný formát spojení.', 'INVALID_RESPONSE');
  }

  return value.itineraries
    .map((itinerary, index) => parseTrip(itinerary, index))
    .filter((trip): trip is Trip => trip !== null);
};

const normalizeDepartureList = (value: unknown): Departure[] => {
  if (!Array.isArray(value)) {
    throw new TransitousServiceError('Transitous API vrátilo nečekaný formát odjezdů.', 'INVALID_RESPONSE');
  }

  return value
    .map((event, index) => parseDeparture(event, index))
    .filter((departure): departure is Departure => departure !== null);
};

const normalizeTransitModes = (modes: ConnectionSearchFilters['transitModes']): TransitModeFilter[] => {
  if (!modes || modes.length === 0) {
    return DEFAULT_TRANSIT_MODES;
  }
  const uniqueModes = Array.from(new Set(modes));
  return uniqueModes;
};

const normalizeViaStops = (viaStops: ConnectionSearchFilters['viaStops']): Stop[] => {
  if (!viaStops || viaStops.length === 0) {
    return [];
  }
  const filtered = viaStops.filter(stop => stop.id && stop.id !== 'CURRENT_LOCATION').slice(0, 2);
  return filtered;
};

const createConnectionCacheKey = (
  from: Stop,
  to: Stop,
  options: SearchConnectionsOptions,
): string => {
  const { time, filters } = options;
  const roundedMinutes = Math.floor(time.getTime() / 60000);
  const viaIds = normalizeViaStops(filters?.viaStops)
    .map(stop => stop.id)
    .join(',');
  const modeKey = normalizeTransitModes(filters?.transitModes).join(',');
  const maxTransfers = filters?.maxTransfers ?? '';
  const maxTravelTime = filters?.maxTravelTimeMinutes ?? '';
  const arriveBy = filters?.arriveBy ? '1' : '0';
  return `${CONNECTION_CACHE_PREFIX}${from.id}__${to.id}__${roundedMinutes}__${modeKey}__${viaIds}__${maxTransfers}__${maxTravelTime}__${arriveBy}`;
};

const createDepartureCacheKey = (stopId: string, time: Date): string => {
  const roundedSeconds = Math.floor(time.getTime() / 15000);
  return `${DEPARTURE_CACHE_PREFIX}${stopId}__${roundedSeconds}`;
};

const createTripStopsCacheKey = (tripId: string): string =>
  `${TRIP_STOPS_CACHE_PREFIX}${tripId}`;

const resolvePlaceParam = (stop: Stop): string => {
  // For current location, always use coordinates
  if (stop.id === 'CURRENT_LOCATION') {
    if (stop.lat === undefined || stop.lng === undefined) {
      throw new TransitousServiceError(
        'Poloha nemá souřadnice.',
        'INVALID_INPUT',
      );
    }
    return `${stop.lat},${stop.lng}`;
  }

  // Always prefer stop ID when available — sending coordinates causes
  // MOTIS to add unnecessary walking segments to the nearest stop
  if (stop.id && stop.id.trim()) {
    return stop.id;
  }

  // Fallback to coordinates only when no ID is available
  if (stop.lat !== undefined && stop.lng !== undefined) {
    return `${stop.lat},${stop.lng}`;
  }

  throw new TransitousServiceError(
    'Vybraná zastávka neobsahuje ID ani souřadnice.',
    'INVALID_INPUT',
  );
};

const resolveRoutingTime = (filters: ConnectionSearchFilters | undefined): Date => {
  const parsedFromFilters = filters?.departAtISO ? new Date(filters.departAtISO) : new Date();
  if (Number.isNaN(parsedFromFilters.getTime())) {
    throw new TransitousServiceError('Datum nebo čas odjezdu je neplatný.', 'INVALID_INPUT');
  }
  return parsedFromFilters;
};

export class TransitousService {
  private static async fetchTransitousJson(url: string): Promise<unknown> {
    let response: Response;
    try {
      response = await fetch(url, {
        method: 'GET',
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'application/json',
        },
      });
    } catch (error) {
      throw new TransitousServiceError(
        `Nepodařilo se připojit k Transitous API. ${String(error)}`,
        'NETWORK',
      );
    }

    if (!response.ok) {
      throw new TransitousServiceError(
        `Transitous API vrátilo chybu ${response.status}.`,
        'API',
        response.status,
      );
    }

    try {
      return await response.json();
    } catch {
      throw new TransitousServiceError('Transitous API vrátilo neplatná JSON data.', 'INVALID_RESPONSE');
    }
  }

  private static async readCache<T>(cacheKey: string, ttlMs: number): Promise<T | null> {
    try {
      const rawValue = await AsyncStorage.getItem(cacheKey);
      if (!rawValue) {
        return null;
      }

      const parsed = JSON.parse(rawValue) as CachedPayload<T>;
      if (
        typeof parsed !== 'object' ||
        parsed === null ||
        typeof parsed.savedAt !== 'number' ||
        !('data' in parsed)
      ) {
        await AsyncStorage.removeItem(cacheKey);
        return null;
      }

      if (Date.now() - parsed.savedAt > ttlMs) {
        await AsyncStorage.removeItem(cacheKey);
        return null;
      }

      return parsed.data;
    } catch (error) {
      console.warn('Cache read failed', error);
      return null;
    }
  }

  private static async writeCache<T>(cacheKey: string, data: T): Promise<void> {
    const payload: CachedPayload<T> = {
      savedAt: Date.now(),
      data,
    };

    try {
      await AsyncStorage.setItem(cacheKey, JSON.stringify(payload));
    } catch (error) {
      console.warn('Cache write failed', error);
    }
  }

  static async searchStations(query: string): Promise<Stop[]> {
    const normalizedQuery = query.trim();
    if (normalizedQuery.length < 3) {
      return [];
    }

    const cacheKey = `${STATION_CACHE_PREFIX}${normalizedQuery.toLowerCase()}`;
    const cached = await this.readCache<Stop[]>(cacheKey, STATION_CACHE_TTL_MS);
    if (cached) {
      return cached;
    }

    const url = `https://api.transitous.org/api/v1/geocode?text=${encodeURIComponent(normalizedQuery)}`;
    const data = await this.fetchTransitousJson(url);
    const results = normalizeStationList(data);
    await this.writeCache(cacheKey, results);
    return results;
  }

  static async searchConnections(
    from: Stop,
    to: Stop,
    filters?: ConnectionSearchFilters,
  ): Promise<Trip[]> {
    const time = resolveRoutingTime(filters);
    if (Number.isNaN(time.getTime())) {
      throw new TransitousServiceError('Čas odjezdu je neplatný.', 'INVALID_INPUT');
    }

    const options: SearchConnectionsOptions = {
      time,
      filters,
    };

    const cacheKey = createConnectionCacheKey(from, to, options);
    const cachedRaw = await this.readCache<unknown>(cacheKey, CONNECTION_CACHE_TTL_MS);
    if (cachedRaw) {
      return normalizeTripList(cachedRaw);
    }

    const fromParam = resolvePlaceParam(from);
    const toParam = resolvePlaceParam(to);
    const viaStops = normalizeViaStops(filters?.viaStops);
    const transitModes = normalizeTransitModes(filters?.transitModes);

    const params = new URLSearchParams();
    params.set('fromPlace', fromParam);
    params.set('toPlace', toParam);
    params.set('time', time.toISOString());
    params.set('transitModes', transitModes.join(','));
    params.set('directModes', 'WALK');
    params.set('withScheduledSkippedStops', 'true');
    params.set('withFares', 'true');

    if (viaStops.length > 0) {
      const invalidVia = viaStops.find(stop => !stop.id || stop.id === 'CURRENT_LOCATION');
      if (invalidVia) {
        throw new TransitousServiceError(
          'Mezizastávka musí být skutečná zastávka z našeptávače.',
          'INVALID_INPUT',
        );
      }

      params.set(
        'via',
        viaStops
          .map(stop => stop.id)
          .join(','),
      );
      params.set('viaMinimumStay', viaStops.map(() => '0').join(','));
    }

    if (typeof filters?.maxTransfers === 'number') {
      if (filters.maxTransfers < 0) {
        throw new TransitousServiceError('Maximální počet přestupů nemůže být záporný.', 'INVALID_INPUT');
      }
      params.set('maxTransfers', String(Math.floor(filters.maxTransfers)));
    }

    if (typeof filters?.maxTravelTimeMinutes === 'number') {
      if (filters.maxTravelTimeMinutes <= 0) {
        throw new TransitousServiceError('Maximální doba cesty musí být větší než 0.', 'INVALID_INPUT');
      }
      params.set('maxTravelTime', String(Math.floor(filters.maxTravelTimeMinutes)));
    }

    if (filters?.arriveBy) {
      params.set('arriveBy', 'true');
    }

    const url = `https://api.transitous.org/api/v5/plan?${params.toString()}`;

    const data = await this.fetchTransitousJson(url);
    const trips = normalizeTripList(data);
    await this.writeCache(cacheKey, data);
    return trips;
  }

  static async getTripStops(segment: TripSegment): Promise<SegmentStopTime[]> {
    if (!segment.tripId) {
      const fromStop: SegmentStopTime = {
        id: `${segment.id}-from`,
        name: segment.from.name,
        departureTime: segment.departureTime,
        scheduledDepartureTime: segment.scheduledDepartureTime,
        track: segment.fromTrack,
        scheduledTrack: segment.fromScheduledTrack,
      };
      const toStop: SegmentStopTime = {
        id: `${segment.id}-to`,
        name: segment.to.name,
        arrivalTime: segment.arrivalTime,
        scheduledArrivalTime: segment.scheduledArrivalTime,
        track: segment.toTrack,
        scheduledTrack: segment.toScheduledTrack,
      };
      return [fromStop, ...(segment.intermediateStops ?? []), toStop];
    }

    const cacheKey = createTripStopsCacheKey(segment.tripId);
    const cachedRaw = await this.readCache<unknown>(cacheKey, TRIP_STOPS_CACHE_TTL_MS);
    if (cachedRaw) {
      return normalizeTripStopsResponse(cachedRaw, segment.tripId);
    }

    const params = new URLSearchParams();
    params.set('tripId', segment.tripId);
    params.set('withScheduledSkippedStops', 'true');
    params.set('joinInterlinedLegs', 'false');
    const url = `https://api.transitous.org/api/v5/trip?${params.toString()}`;

    const data = await this.fetchTransitousJson(url);
    const stops = normalizeTripStopsResponse(data, segment.tripId);
    await this.writeCache(cacheKey, data);
    return stops;
  }

  static async getDepartures(stopId: string, time: Date): Promise<Departure[]> {
    const normalizedStopId = stopId.trim();
    if (!normalizedStopId) {
      throw new TransitousServiceError('ID zastávky je prázdné.', 'INVALID_INPUT');
    }
    if (Number.isNaN(time.getTime())) {
      throw new TransitousServiceError('Čas dotazu je neplatný.', 'INVALID_INPUT');
    }

    const cacheKey = createDepartureCacheKey(normalizedStopId, time);
    const cachedRaw = await this.readCache<unknown>(cacheKey, DEPARTURE_CACHE_TTL_MS);
    if (cachedRaw) {
      return normalizeDepartureList(cachedRaw);
    }

    const timeStr = encodeURIComponent(time.toISOString());
    const url = `https://api.transitous.org/api/v5/stoptimes?stopId=${encodeURIComponent(normalizedStopId)}&time=${timeStr}&arriveBy=false`;
    const data = await this.fetchTransitousJson(url);
    const departures = normalizeDepartureList(data);
    await this.writeCache(cacheKey, data);
    return departures;
  }
}
