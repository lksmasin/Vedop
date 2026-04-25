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
import { Notification, Text, Tile } from '@carbon/react-native';
import { RootStackParamList } from '../navigation/types';
import { Departure } from '../models/Departure';
import { TransitousService } from '../services/TransitousService';
import { AppColors, useAppTheme } from '../theme/AppTheme';
import {
  getModeIcon,
  getDepartureIcon,
  getRecentIcon,
  getStopIcon,
} from '../ui/transportIcons';

type StopBoardProps = NativeStackScreenProps<RootStackParamList, 'StopBoard'>;

const formatTime = (date: Date) => {
  if (Number.isNaN(date.getTime())) return '--:--';
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const toErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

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
    loadingText: {
      marginTop: 16,
      color: colors.textPrimary,
    },
    /* Header */
    headerTile: {
      backgroundColor: colors.surface,
      padding: 16,
      borderRadius: 0,
      shadowOpacity: 0,
      elevation: 0,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 6,
    },
    headerIcon: {
      marginRight: 10,
    },
    headerSubText: {
      color: colors.textSecondary,
    },
    headerText: {
      color: colors.textPrimary,
      marginTop: 2,
    },
    updatedAt: {
      marginTop: 6,
      color: colors.textMuted,
    },
    /* Departure cards */
    departureTile: {
      backgroundColor: colors.surface,
      padding: 16,
      borderRadius: 0,
      shadowOpacity: 0,
      elevation: 0,
      borderLeftWidth: 3,
      borderLeftColor: colors.primary,
    },
    tileHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
    },
    lineInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      flexShrink: 1,
      marginRight: 8,
    },
    modeIconWrap: {
      marginRight: 8,
    },
    lineName: {
      color: colors.primary,
    },
    timeText: {
      color: colors.textPrimary,
    },
    directionRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    directionIcon: {
      marginRight: 6,
    },
    directionText: {
      color: colors.textPrimary,
    },
    delayText: {
      color: colors.danger,
      marginTop: 4,
    },
    rtRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginTop: 6,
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
    cancelledBadge: {
      paddingVertical: 2,
      paddingHorizontal: 8,
      backgroundColor: colors.danger,
    },
    cancelledText: {
      color: '#ffffff',
      fontSize: 11,
      fontWeight: '700',
    },
    errorRetryWrap: {
      marginTop: 12,
    },
    retryText: {
      color: colors.primary,
      fontWeight: '600',
    },
  });

export default function StopBoardScreen({ route }: StopBoardProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { stop } = route.params;

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [departures, setDepartures] = useState<Departure[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [lastUpdatedAt, setLastUpdatedAt] = useState<Date | null>(null);

  const fetchDepartures = useCallback(
    async (isRefresh: boolean) => {
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      try {
        const results = await TransitousService.getDepartures(stop.id, new Date());
        const sorted = [...results].sort(
          (left, right) => left.departureTime.getTime() - right.departureTime.getTime(),
        );
        setDepartures(sorted);
        setError(null);
        setLastUpdatedAt(new Date());
      } catch (fetchError) {
        setDepartures([]);
        setError(toErrorMessage(fetchError, 'Neznámá chyba při načítání odjezdů.'));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [stop.id],
  );

  React.useEffect(() => {
    void fetchDepartures(false);
  }, [fetchDepartures]);

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text text="Načítám odjezdy…" style={styles.loadingText} />
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Notification kind="error" title="Chyba" subTitle={error} lowContrast />
        <View style={styles.errorRetryWrap}>
          <TouchableOpacity onPress={() => void fetchDepartures(false)}>
            <Text text="Zkusit znovu" type="body-compact-01" style={styles.retryText} />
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
        <RefreshControl refreshing={refreshing} onRefresh={() => void fetchDepartures(true)} tintColor={colors.primary} />
      }
    >
      {/* Header */}
      <Tile style={styles.headerTile}>
        <View style={styles.headerRow}>
          <View style={styles.headerIcon}>{getStopIcon(colors.primary, 18)}</View>
          <Text text="Odjezdy ze zastávky" type="body-01" style={styles.headerSubText} />
        </View>
        <Text text={stop.name} type="heading-04" style={styles.headerText} />
        {lastUpdatedAt ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
            <View style={{ marginRight: 6 }}>{getRecentIcon(colors.textMuted, 14)}</View>
            <Text text={`Aktualizováno: ${formatTime(lastUpdatedAt)}`} type="body-01" style={styles.updatedAt} />
          </View>
        ) : null}
      </Tile>

      {/* Departures */}
      {departures.length === 0 ? (
        <Notification kind="info" title="Žádné odjezdy" subTitle="Nejsou k dispozici žádné odjezdy." lowContrast />
      ) : (
        departures.map(dep => (
          <Tile key={dep.id} style={styles.departureTile}>
            <View style={styles.tileHeader}>
              <View style={styles.lineInfo}>
                <View style={styles.modeIconWrap}>{getModeIcon(dep.mode, colors.primary, 18)}</View>
                <Text text={dep.lineName || 'Spoj'} type="heading-03" style={styles.lineName} />
              </View>
              <Text text={formatTime(dep.departureTime)} type="heading-03" style={styles.timeText} />
            </View>
            <View style={styles.directionRow}>
              <View style={styles.directionIcon}>{getDepartureIcon(colors.textSecondary, 14)}</View>
              <Text text={`Směr: ${dep.direction || 'Neznámý'}`} type="body-01" style={styles.directionText} />
            </View>
            {dep.delay && dep.delay > 0 ? (
              <Text text={`Zpoždění: ${Math.round(dep.delay / 60)} min`} type="body-01" style={styles.delayText} />
            ) : null}
            {(dep.realTime || dep.cancelled) ? (
              <View style={styles.rtRow}>
                {dep.realTime ? (
                  <View style={styles.rtBadge}>
                    <View style={styles.rtBadgeDot} />
                    <Text text="LIVE" style={styles.rtBadgeText} />
                  </View>
                ) : null}
                {dep.cancelled ? (
                  <View style={styles.cancelledBadge}>
                    <Text text="ZRUŠENO" style={styles.cancelledText} />
                  </View>
                ) : null}
              </View>
            ) : null}
          </Tile>
        ))
      )}
    </ScrollView>
  );
}
