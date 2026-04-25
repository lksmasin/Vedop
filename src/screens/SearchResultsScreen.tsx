import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  RefreshControl,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Notification, Tag, Text, TextInput, Tile } from '@carbon/react-native';
import { RootStackParamList } from '../navigation/types';
import { Trip, TripSegment } from '../models/Trip';
import { TransitousService } from '../services/TransitousService';
import { AppColors, useAppTheme } from '../theme/AppTheme';
import { ConnectionSearchFilters } from '../models/SearchFilters';
import {
  getModeIcon,
  getStopIcon,
  getSearchIcon,
} from '../ui/transportIcons';

type SearchResultsProps = NativeStackScreenProps<RootStackParamList, 'SearchResults'>;

const toErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

const formatTime = (date: Date): string => {
  if (Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatDateTime = (date: Date): string => {
  if (Number.isNaN(date.getTime())) return '--';
  return date.toLocaleString([], {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDuration = (totalSeconds: number): string => {
  const minutes = Math.max(0, Math.round(totalSeconds / 60));
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (hours === 0) return `${mins} min`;
  return `${hours} h ${mins} min`;
};

const normalizeText = (value: string): string =>
  value
    .toLocaleLowerCase('cs-CZ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const includesFilterText = (trip: Trip, searchText: string): boolean => {
  if (!searchText.trim()) return true;
  const needle = normalizeText(searchText);
  const haystackParts = [
    ...trip.segments.map(segment => segment.lineName || ''),
    ...trip.segments.map(segment => segment.direction || ''),
    ...trip.segments.map(segment => segment.from.name),
    ...trip.segments.map(segment => segment.to.name),
  ];
  return haystackParts.some(part => normalizeText(part).includes(needle));
};

const renderFiltersSummary = (filters: ConnectionSearchFilters | undefined): string[] => {
  if (!filters) return [];
  const labels: string[] = [];
  if (filters.arriveBy) labels.push('Čas příjezdu');
  if (typeof filters.maxTransfers === 'number') labels.push(`Max přestupy: ${filters.maxTransfers}`);
  if (typeof filters.maxTravelTimeMinutes === 'number')
    labels.push(`Max doba: ${filters.maxTravelTimeMinutes} min`);
  if (filters.viaStops && filters.viaStops.length > 0) {
    labels.push(`Přes: ${filters.viaStops.map(stop => stop.name).join(', ')}`);
  }
  return labels;
};

const normalizeHexColor = (value: string | undefined, fallback: string): string => {
  if (!value) return fallback;
  const normalized = value.startsWith('#') ? value : `#${value}`;
  if (/^#[0-9a-fA-F]{6}$/.test(normalized)) {
    return normalized;
  }
  return fallback;
};

const getLineLabel = (segment: TripSegment): string => {
  if (segment.lineName && segment.lineName.trim()) return segment.lineName.trim();
  if (segment.mode) return segment.mode;
  return 'SPOJ';
};

const getTransitSegments = (trip: Trip): TripSegment[] =>
  trip.segments.filter(segment => segment.type === 'TRANSIT');

const hasRealtimeData = (trip: Trip): boolean =>
  trip.segments.some(segment => segment.realTime === true);

const getMaxDelay = (trip: Trip): number => {
  let maxDelay = 0;
  for (const segment of trip.segments) {
    if (segment.delayDeparture && segment.delayDeparture > maxDelay) {
      maxDelay = segment.delayDeparture;
    }
    if (segment.delayArrival && segment.delayArrival > maxDelay) {
      maxDelay = segment.delayArrival;
    }
  }
  return maxDelay;
};

const formatDelay = (seconds: number): string => {
  const mins = Math.round(seconds / 60);
  if (mins <= 0) return '';
  return `+${mins} min`;
};

const formatPrice = (amount: number, currency: string): string => {
  if (currency === 'CZK') return `${Math.round(amount)} Kč`;
  if (currency === 'EUR') return `${amount.toFixed(2)} €`;
  return `${amount.toFixed(2)} ${currency}`;
};

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 16,
      paddingBottom: 24,
      rowGap: 12,
    },
    centerContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.background,
      paddingHorizontal: 20,
    },
    /* Route header */
    routeTile: {
      backgroundColor: colors.surface,
      borderRadius: 0,
      shadowOpacity: 0,
      elevation: 0,
      padding: 16,
    },
    routeHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 6,
    },
    routeHeaderIcon: {
      marginRight: 10,
    },
    routeText: {
      color: colors.textPrimary,
      flex: 1,
    },
    routeMetaText: {
      color: colors.textSecondary,
    },
    /* Filter bar */
    filterRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    filterIconWrap: {
      width: 32,
      height: 32,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 8,
    },
    filterInputWrap: {
      flex: 1,
    },
    /* Filter tags */
    filterTagRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 6,
    },
    /* Trip cards */
    tripTile: {
      backgroundColor: colors.surface,
      borderRadius: 0,
      shadowOpacity: 0,
      elevation: 0,
      padding: 16,
      borderLeftWidth: 3,
      borderLeftColor: colors.primary,
    },
    topRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 10,
      alignItems: 'center',
    },
    timeText: {
      color: colors.textPrimary,
    },
    timeBlock: {
      alignItems: 'flex-end',
      flexShrink: 1,
    },
    durationText: {
      color: colors.textSecondary,
    },
    fareText: {
      color: colors.primary,
      fontWeight: '700',
      marginTop: 2,
    },
    transfersText: {
      color: colors.textSecondary,
      marginTop: 2,
    },
    chainRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      marginBottom: 8,
    },
    legBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 6,
      paddingHorizontal: 10,
      marginRight: 6,
      marginBottom: 6,
    },
    legBadgeText: {
      fontSize: 18,
      fontWeight: '700',
    },
    legIconWrap: {
      width: 16,
      height: 16,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 6,
    },
    chainArrow: {
      color: colors.textSecondary,
      marginRight: 6,
      marginBottom: 6,
    },
    routeSecondaryText: {
      color: colors.textSecondary,
      marginBottom: 2,
    },
    /* RT indicators */
    rtRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 6,
    },
    rtBadge: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: '#24a148',
      paddingVertical: 2,
      paddingHorizontal: 8,
      marginRight: 8,
    },
    rtBadgeDot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: '#ffffff',
      marginRight: 4,
    },
    rtBadgeText: {
      color: '#ffffff',
      fontSize: 11,
      fontWeight: '700',
    },
    delayBadge: {
      paddingVertical: 2,
      paddingHorizontal: 8,
      backgroundColor: colors.danger,
    },
    delayBadgeText: {
      color: '#ffffff',
      fontSize: 11,
      fontWeight: '700',
    },
    noResults: {
      color: colors.textPrimary,
      marginTop: 12,
    },
    loadingText: {
      marginTop: 16,
      color: colors.textPrimary,
    },
    errorRetryWrap: {
      marginTop: 12,
    },
  });

export default function SearchResultsScreen({ route, navigation }: SearchResultsProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { from, to, filters } = route.params;
  const requestedTime = useMemo(() => {
    if (!filters?.departAtISO) return new Date();
    const parsed = new Date(filters.departAtISO);
    return Number.isNaN(parsed.getTime()) ? new Date() : parsed;
  }, [filters?.departAtISO]);
  const filterSummary = useMemo(() => renderFiltersSummary(filters), [filters]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [trips, setTrips] = useState<Trip[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lineFilterText, setLineFilterText] = useState('');

  const fetchConnections = useCallback(
    async (isRefresh: boolean) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const results = await TransitousService.searchConnections(from, to, filters);
        const sorted = [...results].sort(
          (left, right) => left.departureTime.getTime() - right.departureTime.getTime(),
        );
        setTrips(sorted);
        setError(null);
      } catch (fetchError) {
        setTrips([]);
        setError(toErrorMessage(fetchError, 'Neznámá chyba při vyhledávání spojení.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [from, to, filters],
  );

  React.useEffect(() => {
    void fetchConnections(false);
  }, [fetchConnections]);

  const filteredTrips = useMemo(
    () => trips.filter(trip => includesFilterText(trip, lineFilterText)),
    [trips, lineFilterText],
  );

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text text="Vyhledávám spojení…" style={styles.loadingText} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Notification kind="error" title="Chyba při vyhledávání" subTitle={error} lowContrast />
        <View style={styles.errorRetryWrap}>
          <TouchableOpacity onPress={() => void fetchConnections(false)}>
            <Text text="Zkusit znovu" type="body-compact-01" style={{ color: colors.primary, fontWeight: '600' }} />
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => void fetchConnections(true)}
          tintColor={colors.primary}
        />
      }
    >
      {/* Route header */}
      <Tile style={styles.routeTile}>
        <View style={styles.routeHeader}>
          <View style={styles.routeHeaderIcon}>{getStopIcon(colors.primary)}</View>
          <Text text={`${from.name} → ${to.name}`} type="heading-04" style={styles.routeText} />
        </View>
        <Text
          text={`${filters?.arriveBy ? 'Příjezd' : 'Odjezd'}: ${formatDateTime(requestedTime)}`}
          type="body-01"
          style={styles.routeMetaText}
        />
      </Tile>

      {/* Filter input */}
      <View style={styles.filterRow}>
        <View style={styles.filterIconWrap}>{getSearchIcon(colors.textSecondary, 18)}</View>
        <View style={styles.filterInputWrap}>
          <TextInput
            value={lineFilterText}
            onChangeText={setLineFilterText}
            label="Filtrovat výsledky"
            placeholder="Linka, směr nebo zastávka"
          />
        </View>
      </View>

      {/* Filter tags */}
      {filterSummary.length > 0 ? (
        <View style={styles.filterTagRow}>
          {filterSummary.map(item => (
            <Tag key={item} title={item} tagType="blue" />
          ))}
        </View>
      ) : null}

      {/* Results */}
      {filteredTrips.length === 0 ? (
        <Notification kind="info" title="Žádné výsledky" subTitle="Nenalezena žádná spojení pro zadané podmínky." lowContrast />
      ) : (
        filteredTrips.map(trip => {
          const transitSegments = getTransitSegments(trip);
          const direction = transitSegments[transitSegments.length - 1]?.direction || trip.segments[trip.segments.length - 1]?.to.name;

          return (
            <TouchableOpacity
              key={trip.id}
              activeOpacity={0.75}
              onPress={() => navigation.navigate('TripDetail', { trip })}
            >
              <Tile style={styles.tripTile}>
                {/* RT + delay indicators */}
                {(hasRealtimeData(trip) || getMaxDelay(trip) > 0) ? (
                  <View style={styles.rtRow}>
                    {hasRealtimeData(trip) ? (
                      <View style={styles.rtBadge}>
                        <View style={styles.rtBadgeDot} />
                        <Text text="LIVE" style={styles.rtBadgeText} />
                      </View>
                    ) : null}
                    {getMaxDelay(trip) > 60 ? (
                      <View style={styles.delayBadge}>
                        <Text text={formatDelay(getMaxDelay(trip))} style={styles.delayBadgeText} />
                      </View>
                    ) : null}
                  </View>
                ) : null}

                <View style={styles.topRow}>
                  <View>
                    <Text text={`${formatTime(trip.departureTime)} – ${formatTime(trip.arrivalTime)}`} type="heading-03" style={styles.timeText} />
                    <Text text={`${trip.transfers} přestupů`} type="body-01" style={styles.transfersText} />
                  </View>
                  <View style={styles.timeBlock}>
                    <Text text={formatDuration(trip.duration)} type="heading-compact-01" style={styles.durationText} />
                    {trip.fare ? (
                      <Text text={formatPrice(trip.fare.totalAmount, trip.fare.currency)} type="heading-compact-01" style={styles.fareText} />
                    ) : null}
                  </View>
                </View>

                <View style={styles.chainRow}>
                  {transitSegments.length === 0 ? (
                    <View style={[styles.legBadge, { backgroundColor: colors.primarySoft }]}>
                      <View style={styles.legIconWrap}>{getModeIcon('WALK', colors.primary)}</View>
                      <Text text="PĚŠKY" type="heading-compact-01" style={[styles.legBadgeText, { color: colors.primary }]} />
                    </View>
                  ) : (
                    transitSegments.map((segment, index) => {
                      const badgeBackground = normalizeHexColor(segment.routeColor, colors.primary);
                      const badgeTextColor = normalizeHexColor(segment.routeTextColor, colors.textInverse);

                      return (
                        <React.Fragment key={segment.id}>
                          <View style={[styles.legBadge, { backgroundColor: badgeBackground }]}>
                            <View style={styles.legIconWrap}>{getModeIcon(segment.mode, badgeTextColor)}</View>
                            <Text text={getLineLabel(segment)} type="heading-compact-01" style={[styles.legBadgeText, { color: badgeTextColor }]} />
                          </View>
                          {index < transitSegments.length - 1 ? (
                            <Text text="→" type="body-01" style={styles.chainArrow} />
                          ) : null}
                        </React.Fragment>
                      );
                    })
                  )}
                </View>

                {direction ? (
                  <Text text={`Směr: ${direction}`} type="body-01" style={styles.routeSecondaryText} />
                ) : null}
              </Tile>
            </TouchableOpacity>
          );
        })
      )}
    </ScrollView>
  );
}
