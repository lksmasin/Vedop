import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, Tile } from '@carbon/react-native';
import { RootStackParamList } from '../navigation/types';
import { SegmentStopTime, Trip, TripSegment } from '../models/Trip';
import { AppColors, useAppTheme } from '../theme/AppTheme';
import {
  getModeIcon,
  getCalendarIcon,
  getSwapIcon,
  getDepartureIcon,
} from '../ui/transportIcons';

type TripDetailProps = NativeStackScreenProps<RootStackParamList, 'TripDetail'>;

const formatTime = (date: Date | undefined): string => {
  if (!date || Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatDuration = (seconds: number): string => {
  const minutes = Math.max(0, Math.round(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  return `${hours} h ${minutes % 60} min`;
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

const buildTripEndpoints = (segment: TripSegment): SegmentStopTime[] => {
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
  return [fromStop, toStop];
};

const formatDelay = (seconds: number | undefined): string => {
  if (!seconds || seconds <= 0) return '';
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
    /* Summary */
    summaryTile: {
      borderRadius: 0,
      backgroundColor: colors.surface,
      shadowOpacity: 0,
      elevation: 0,
      padding: 16,
    },
    summaryHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 10,
    },
    summaryHeaderIcon: {
      marginRight: 10,
    },
    summaryTitle: {
      color: colors.textPrimary,
    },
    summaryRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 4,
    },
    summaryRowIcon: {
      marginRight: 8,
    },
    summaryText: {
      color: colors.textSecondary,
    },
    fareRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 4,
      paddingTop: 8,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    farePriceText: {
      color: colors.primary,
      fontWeight: '700',
    },
    fareLabel: {
      color: colors.textSecondary,
      marginRight: 8,
    },
    segmentFare: {
      color: colors.primary,
      marginTop: 4,
    },
    /* Transit segment */
    transitTile: {
      borderRadius: 0,
      backgroundColor: colors.surface,
      shadowOpacity: 0,
      elevation: 0,
      padding: 16,
      borderLeftWidth: 3,
    },
    transitHeaderRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 10,
      alignItems: 'center',
    },
    lineBadgeButton: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 6,
      paddingHorizontal: 10,
    },
    lineBadgeIcon: {
      width: 16,
      height: 16,
      marginRight: 8,
      justifyContent: 'center',
      alignItems: 'center',
    },
    lineBadgeText: {
      fontSize: 20,
      fontWeight: '700',
    },
    transitMeta: {
      color: colors.textSecondary,
    },
    /* RT indicators */
    rtRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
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
    delayInline: {
      color: colors.danger,
      marginLeft: 6,
    },
    /* Timeline */
    timelineWrap: {
      marginTop: 8,
    },
    timelineRow: {
      flexDirection: 'row',
    },
    timelineVisual: {
      width: 24,
      alignItems: 'center',
      marginRight: 12,
    },
    timelineLine: {
      width: 2,
      flex: 1,
    },
    timelineDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      marginTop: 2,
      marginBottom: 2,
    },
    stopContent: {
      flex: 1,
      paddingBottom: 10,
    },
    stopTime: {
      color: colors.textPrimary,
      marginBottom: 2,
    },
    stopName: {
      color: colors.textPrimary,
      marginBottom: 2,
    },
    stopMeta: {
      color: colors.textSecondary,
    },
    /* Walk segment */
    walkRow: {
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: colors.border,
      paddingVertical: 10,
      paddingHorizontal: 12,
    },
    walkIcon: {
      width: 16,
      height: 16,
      marginRight: 10,
      justifyContent: 'center',
      alignItems: 'center',
    },
    walkText: {
      color: colors.textSecondary,
    },
    /* Line detail link */
    lineDetailButton: {
      marginTop: 10,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      paddingVertical: 8,
      paddingHorizontal: 12,
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
    },
    lineDetailIcon: {
      marginRight: 6,
    },
    lineDetailButtonText: {
      color: colors.primary,
    },
  });

export default function TripDetailScreen({ route, navigation }: TripDetailProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { trip } = route.params as { trip: Trip };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Summary */}
      <Tile style={styles.summaryTile}>
        <View style={styles.summaryHeader}>
          <View style={styles.summaryHeaderIcon}>{getCalendarIcon(colors.primary, 18)}</View>
          <Text text="Souhrn cesty" type="heading-04" style={styles.summaryTitle} />
        </View>
        <View style={styles.summaryRow}>
          <View style={styles.summaryRowIcon}>{getDepartureIcon(colors.textSecondary, 16)}</View>
          <Text
            text={`${formatTime(trip.departureTime)} → ${formatTime(trip.arrivalTime)}`}
            type="body-01"
            style={styles.summaryText}
          />
        </View>
        <View style={styles.summaryRow}>
          <View style={styles.summaryRowIcon}>{getCalendarIcon(colors.textSecondary, 16)}</View>
          <Text text={`Celková doba: ${formatDuration(trip.duration)}`} type="body-01" style={styles.summaryText} />
        </View>
        <View style={styles.summaryRow}>
          <View style={styles.summaryRowIcon}>{getSwapIcon(colors.textSecondary, 16)}</View>
          <Text text={`Přestupy: ${trip.transfers}`} type="body-01" style={styles.summaryText} />
        </View>
        {trip.fare ? (
          <View style={styles.fareRow}>
            <Text text="Cena: " type="body-01" style={styles.fareLabel} />
            <Text text={formatPrice(trip.fare.totalAmount, trip.fare.currency)} type="heading-compact-01" style={styles.farePriceText} />
          </View>
        ) : null}
      </Tile>

      {/* Segments */}
      {trip.segments.reduce<{ elements: React.ReactNode[]; transitIndex: number }>(
        (acc, segment) => {
          if (segment.type === 'WALK') {
            acc.elements.push(
              <View key={segment.id} style={styles.walkRow}>
                <View style={styles.walkIcon}>{getModeIcon('WALK', colors.textSecondary)}</View>
                <Text
                  text={`Pěšky (${formatDuration(segment.duration)}, ${Math.round(segment.distanceMeters ?? 0)} m)`}
                  type="body-01"
                  style={styles.walkText}
                />
              </View>,
            );
            return acc;
          }

        const lineBackground = normalizeHexColor(segment.routeColor, colors.primary);
        const lineText = normalizeHexColor(segment.routeTextColor, colors.textInverse);
        const timelineStops = buildTripEndpoints(segment);
        const intermediateCount = segment.intermediateStops?.length ?? 0;
        const legFare = trip.fare?.legs?.[acc.transitIndex];

          acc.elements.push(
            <Tile key={segment.id} style={[styles.transitTile, { borderLeftColor: lineBackground }]}>
              <View style={styles.transitHeaderRow}>
                <TouchableOpacity
                  style={[styles.lineBadgeButton, { backgroundColor: lineBackground }]}
                  onPress={() => navigation.navigate('LineDetail', { segment })}
                >
                  <View style={styles.lineBadgeIcon}>{getModeIcon(segment.mode, lineText)}</View>
                  <Text text={getLineLabel(segment)} type="heading-03" style={[styles.lineBadgeText, { color: lineText }]} />
                </TouchableOpacity>
                <Text text={formatDuration(segment.duration)} type="body-01" style={styles.transitMeta} />
              </View>

              {segment.direction ? (
                <Text text={`Směr: ${segment.direction}`} type="body-01" style={styles.transitMeta} />
              ) : null}

              {legFare ? (
                <Text text={`${legFare.name}: ${formatPrice(legFare.amount, legFare.currency)}`} type="body-01" style={styles.segmentFare} />
              ) : null}

              {/* RT + delay indicators */}
              {(segment.realTime || (segment.delayDeparture && segment.delayDeparture > 60)) ? (
                <View style={styles.rtRow}>
                  {segment.realTime ? (
                    <View style={styles.rtBadge}>
                      <View style={styles.rtBadgeDot} />
                      <Text text="LIVE" style={styles.rtBadgeText} />
                    </View>
                  ) : null}
                  {segment.delayDeparture && segment.delayDeparture > 60 ? (
                    <View style={styles.delayBadge}>
                      <Text text={`Zpoždění ${formatDelay(segment.delayDeparture)}`} style={styles.delayBadgeText} />
                    </View>
                  ) : null}
                </View>
              ) : null}

              <TouchableOpacity
                style={styles.lineDetailButton}
                onPress={() => navigation.navigate('LineDetail', { segment })}
              >
                <View style={styles.lineDetailIcon}>{getDepartureIcon(colors.primary, 14)}</View>
                <Text
                  text={
                    intermediateCount > 0
                      ? `${intermediateCount} mezizastávek • Detail linky`
                      : 'Otevřít detail linky'
                  }
                  type="body-01"
                  style={styles.lineDetailButtonText}
                />
              </TouchableOpacity>

              <View style={styles.timelineWrap}>
                {timelineStops.map((stop, stopIndex) => (
                  <View key={stop.id} style={styles.timelineRow}>
                    <View style={styles.timelineVisual}>
                      <View
                        style={[
                          styles.timelineLine,
                          { backgroundColor: stopIndex > 0 ? lineBackground : 'transparent' },
                        ]}
                      />
                      <View style={[styles.timelineDot, { backgroundColor: lineBackground }]} />
                      <View
                        style={[
                          styles.timelineLine,
                          {
                            backgroundColor:
                              stopIndex < timelineStops.length - 1 ? lineBackground : 'transparent',
                          },
                        ]}
                      />
                    </View>
                    <View style={styles.stopContent}>
                      <Text
                        text={`${formatTime(stop.arrivalTime ?? stop.departureTime)} ${stop.name}`}
                        type={stopIndex === 0 || stopIndex === timelineStops.length - 1 ? 'heading-compact-01' : 'body-01'}
                        style={styles.stopName}
                      />
                      {stop.track ? (
                        <Text text={`Nástupiště/kolej: ${stop.track}`} type="body-01" style={styles.stopMeta} />
                      ) : null}
                    </View>
                  </View>
                ))}
              </View>
            </Tile>,
          );
          acc.transitIndex += 1;
          return acc;
        },
        { elements: [], transitIndex: 0 },
      ).elements}
    </ScrollView>
  );
}
