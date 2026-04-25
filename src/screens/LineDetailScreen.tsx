import React, { useEffect, useMemo, useState } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Notification, Text, Tile } from '@carbon/react-native';
import { RootStackParamList } from '../navigation/types';
import { SegmentStopTime, TripSegment } from '../models/Trip';
import { TransitousService } from '../services/TransitousService';
import { AppColors, useAppTheme } from '../theme/AppTheme';
import {
  getModeIcon,
  getDepartureIcon,
  getStopIcon,
  getRecentIcon,
} from '../ui/transportIcons';

type LineDetailProps = NativeStackScreenProps<RootStackParamList, 'LineDetail'>;

const formatTime = (date: Date | undefined): string => {
  if (!date || Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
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

const buildFallbackStops = (segment: TripSegment): SegmentStopTime[] => {
  const from: SegmentStopTime = {
    id: `${segment.id}-from`,
    name: segment.from.name,
    departureTime: segment.departureTime,
    scheduledDepartureTime: segment.scheduledDepartureTime,
    track: segment.fromTrack,
    scheduledTrack: segment.fromScheduledTrack,
  };
  const to: SegmentStopTime = {
    id: `${segment.id}-to`,
    name: segment.to.name,
    arrivalTime: segment.arrivalTime,
    scheduledArrivalTime: segment.scheduledArrivalTime,
    track: segment.toTrack,
    scheduledTrack: segment.toScheduledTrack,
  };
  return [from, ...(segment.intermediateStops ?? []), to];
};

const normalizeId = (value: string | undefined): string => (value ?? '').trim().toLowerCase();
const normalizeName = (value: string | undefined): string => (value ?? '').trim().toLowerCase();

const findUsedRange = (
  stops: SegmentStopTime[],
  segment: TripSegment,
): { fromIndex: number; toIndex: number } => {
  if (stops.length === 0) {
    return { fromIndex: 0, toIndex: 0 };
  }

  const fromId = normalizeId(segment.from.id);
  const toId = normalizeId(segment.to.id);
  const fromName = normalizeName(segment.from.name);
  const toName = normalizeName(segment.to.name);

  let fromIndex = stops.findIndex(stop => normalizeId(stop.id) === fromId);
  let toIndex = stops.findIndex(stop => normalizeId(stop.id) === toId);

  if (fromIndex < 0) {
    fromIndex = stops.findIndex(stop => normalizeName(stop.name) === fromName);
  }
  if (toIndex < 0) {
    toIndex = stops.findIndex(stop => normalizeName(stop.name) === toName);
  }

  if (fromIndex < 0 && toIndex < 0) {
    return { fromIndex: 0, toIndex: stops.length - 1 };
  }
  if (fromIndex < 0) {
    return { fromIndex: 0, toIndex };
  }
  if (toIndex < 0) {
    return { fromIndex, toIndex: stops.length - 1 };
  }
  if (fromIndex <= toIndex) {
    return { fromIndex, toIndex };
  }
  return { fromIndex: toIndex, toIndex: fromIndex };
};

/** Find the index of the stop where the vehicle currently is (or was last) */
const findCurrentStopIndex = (stops: SegmentStopTime[], now: Date): number => {
  if (stops.length === 0) return -1;
  const nowMs = now.getTime();

  // Find last stop whose departure/arrival is in the past
  let lastPassedIndex = -1;
  for (let i = 0; i < stops.length; i++) {
    const stopTime = stops[i].departureTime ?? stops[i].arrivalTime;
    if (stopTime && stopTime.getTime() <= nowMs) {
      lastPassedIndex = i;
    }
  }

  // If the first stop hasn't departed yet, vehicle is approaching
  if (lastPassedIndex < 0) {
    const firstTime = stops[0].departureTime ?? stops[0].arrivalTime;
    if (firstTime) {
      const diffMs = firstTime.getTime() - nowMs;
      // Within 5 minutes of first stop = approaching
      if (diffMs < 5 * 60 * 1000) return 0;
    }
    return -1;
  }

  // If last stop was reached, trip is complete
  if (lastPassedIndex >= stops.length - 1) return -1;

  return lastPassedIndex;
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
    /* Header */
    headerTile: {
      borderRadius: 0,
      backgroundColor: colors.surface,
      shadowOpacity: 0,
      elevation: 0,
      padding: 16,
    },
    badge: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 8,
      paddingHorizontal: 12,
      alignSelf: 'flex-start',
      marginBottom: 12,
    },
    badgeIconWrap: {
      width: 20,
      height: 20,
      marginRight: 8,
      justifyContent: 'center',
      alignItems: 'center',
    },
    badgeText: {
      fontSize: 24,
      fontWeight: '700',
    },
    metaRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 4,
    },
    metaIcon: {
      marginRight: 8,
    },
    metaText: {
      color: colors.textSecondary,
    },
    /* Timeline */
    timelineTile: {
      borderRadius: 0,
      backgroundColor: colors.surface,
      shadowOpacity: 0,
      elevation: 0,
      padding: 16,
    },
    timelineHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 10,
    },
    timelineHeaderIcon: {
      marginRight: 8,
    },
    timelineTitle: {
      color: colors.textPrimary,
    },
    stateRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 12,
    },
    stateLegend: {
      color: colors.textSecondary,
    },
    reloadButton: {
      marginTop: 10,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      paddingVertical: 8,
      paddingHorizontal: 12,
      alignSelf: 'flex-start',
      flexDirection: 'row',
      alignItems: 'center',
    },
    reloadIcon: {
      marginRight: 6,
    },
    reloadButtonText: {
      color: colors.primary,
    },
    /* Stop rows */
    stopRow: {
      flexDirection: 'row',
      alignItems: 'stretch',
      paddingBottom: 8,
    },
    axisWrap: {
      width: 20,
      alignItems: 'center',
    },
    axisLineTop: {
      flex: 1,
      width: 2,
    },
    axisDot: {
      width: 10,
      height: 10,
      borderRadius: 5,
      borderWidth: 2,
      marginVertical: 2,
      backgroundColor: colors.surface,
    },
    axisLineBottom: {
      flex: 1,
      width: 2,
    },
    stopBody: {
      flex: 1,
      marginLeft: 8,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      paddingBottom: 8,
    },
    stopName: {
      color: colors.textPrimary,
    },
    stopNameUsed: {
      fontWeight: '700',
    },
    stopNameUnused: {
      color: colors.textSecondary,
    },
    stopMeta: {
      color: colors.textSecondary,
      marginTop: 2,
    },
    /* Vehicle position indicator */
    vehicleDot: {
      width: 16,
      height: 16,
      borderRadius: 8,
      borderWidth: 3,
      borderColor: '#24a148',
      backgroundColor: '#defbe6',
    },
    vehicleLabel: {
      color: '#24a148',
      fontWeight: '700',
      fontSize: 11,
      marginTop: 2,
    },
  });

export default function LineDetailScreen({ route }: LineDetailProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { segment } = route.params;
  const [stops, setStops] = useState<SegmentStopTime[]>(() => buildFallbackStops(segment));
  const [loading, setLoading] = useState<boolean>(Boolean(segment.tripId));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const loadStops = async () => {
      if (!segment.tripId) {
        setLoading(false);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        const data = await TransitousService.getTripStops(segment);
        if (!cancelled) {
          setStops(data);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : 'Nepodařilo se načíst zastávky linky.');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    loadStops();
    return () => {
      cancelled = true;
    };
  }, [segment]);

  const badgeBackground = normalizeHexColor(segment.routeColor, colors.primary);
  const badgeTextColor = normalizeHexColor(segment.routeTextColor, colors.textInverse);
  const timelineAxisColor = normalizeHexColor(segment.routeColor, colors.primary);
  const { fromIndex, toIndex } = useMemo(() => findUsedRange(stops, segment), [stops, segment]);
  const currentStopIndex = useMemo(() =>
    segment.realTime ? findCurrentStopIndex(stops, new Date()) : -1,
  [stops, segment.realTime]);

  const retry = async () => {
    if (!segment.tripId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await TransitousService.getTripStops(segment);
      setStops(data);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : 'Nepodařilo se načíst zastávky linky.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <Tile style={styles.headerTile}>
        <View style={[styles.badge, { backgroundColor: badgeBackground }]}>
          <View style={styles.badgeIconWrap}>{getModeIcon(segment.mode, badgeTextColor, 18)}</View>
          <Text text={getLineLabel(segment)} type="heading-03" style={[styles.badgeText, { color: badgeTextColor }]} />
        </View>
        {segment.direction ? (
          <View style={styles.metaRow}>
            <View style={styles.metaIcon}>{getDepartureIcon(colors.textSecondary, 14)}</View>
            <Text text={`Směr: ${segment.direction}`} type="body-01" style={styles.metaText} />
          </View>
        ) : null}
        {segment.agencyName ? (
          <View style={styles.metaRow}>
            <View style={styles.metaIcon}>{getStopIcon(colors.textSecondary, 14)}</View>
            <Text text={`Provozce: ${segment.agencyName}`} type="body-01" style={styles.metaText} />
          </View>
        ) : null}
        <View style={styles.metaRow}>
          <View style={styles.metaIcon}>{getRecentIcon(colors.textSecondary, 14)}</View>
          <Text text={`Doba úseku: ${Math.round(segment.duration / 60)} min`} type="body-01" style={styles.metaText} />
        </View>
      </Tile>

      {/* Timeline */}
      <Tile style={styles.timelineTile}>
        <View style={styles.timelineHeader}>
          <View style={styles.timelineHeaderIcon}>{getStopIcon(colors.primary, 16)}</View>
          <Text text="Celá trasa linky" type="heading-compact-01" style={styles.timelineTitle} />
        </View>
        <View style={styles.stateRow}>
          <Text text="● Použité v cestě" type="body-01" style={styles.stateLegend} />
          <Text text="○ Nepoužité" type="body-01" style={styles.stateLegend} />
        </View>

        {loading ? <Text text="Načítám zastávky…" type="body-01" style={styles.metaText} /> : null}
        {error ? <Notification kind="warning" title={error} lowContrast /> : null}
        {error && segment.tripId ? (
          <TouchableOpacity style={styles.reloadButton} onPress={retry}>
            <View style={styles.reloadIcon}>{getRecentIcon(colors.primary, 14)}</View>
            <Text text="Zkusit znovu" type="body-01" style={styles.reloadButtonText} />
          </TouchableOpacity>
        ) : null}

        {stops.map((stop, index) => {
          const isUsed = index >= fromIndex && index <= toIndex;
          const isFirst = index === 0;
          const isLast = index === stops.length - 1;
          const axisColor = isUsed ? timelineAxisColor : colors.borderStrong;
          const time = formatTime(stop.arrivalTime ?? stop.departureTime);

          return (
            <View key={stop.id} style={styles.stopRow}>
              <View style={styles.axisWrap}>
                <View style={[styles.axisLineTop, { backgroundColor: isFirst ? 'transparent' : axisColor }]} />
                {index === currentStopIndex ? (
                  <View style={styles.vehicleDot} />
                ) : (
                  <View style={[styles.axisDot, { borderColor: axisColor }]} />
                )}
                <View style={[styles.axisLineBottom, { backgroundColor: isLast ? 'transparent' : axisColor }]} />
              </View>
              <View style={styles.stopBody}>
                <Text
                  text={`${time} ${stop.name}`}
                  type="body-01"
                  style={[
                    styles.stopName,
                    isUsed ? styles.stopNameUsed : styles.stopNameUnused,
                    !isUsed ? { color: colors.textSecondary } : null,
                  ]}
                />
                {stop.track ? <Text text={`Nástupiště/kolej: ${stop.track}`} type="body-01" style={styles.stopMeta} /> : null}
                {index === currentStopIndex ? (
                  <Text text="▸ Aktuální poloha" type="body-01" style={styles.vehicleLabel} />
                ) : null}
              </View>
            </View>
          );
        })}
      </Tile>
    </ScrollView>
  );
}
