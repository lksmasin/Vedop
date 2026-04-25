import React, { useMemo } from 'react';
import { Linking, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, Tile } from '@carbon/react-native';
import { RootStackParamList } from '../navigation/types';
import { AppColors, useAppTheme } from '../theme/AppTheme';
import {
  getDepartureIcon,
  getTrainIcon,
} from '../ui/transportIcons';

type DataSourcesProps = NativeStackScreenProps<RootStackParamList, 'DataSources'>;

interface DataSource {
  name: string;
  description: string;
  url?: string;
}

const SOURCES: DataSource[] = [
  {
    name: 'Transitous API',
    description: 'Hlavní routovací API pro vyhledávání spojení, odjezdů a detailů tras. Provozováno komunitou.',
    url: 'https://transitous.org',
  },
  {
    name: 'MOTIS (Multi Objective Travel Information System)',
    description: 'Open-source routovací engine používaný Transitous API pro výpočet optimálních tras.',
    url: 'https://github.com/motis-project/motis',
  },
  {
    name: 'GTFS / GTFS-RT zdroje',
    description: 'Jízdní řády a realtime data z českých dopravců: PID (Praha), DPMB (Brno), DPO (Ostrava), ČD, RegioJet, FlixBus, ČSAD a další regionální dopravci.',
  },
  {
    name: 'OpenStreetMap',
    description: 'Mapová data pro výpočet pěších tras a vzdáleností mezi zastávkami.',
    url: 'https://www.openstreetmap.org',
  },
  {
    name: 'CIS JŘ',
    description: 'Centrální informační systém jízdních řádů ČR — zdroj jízdních řádů pro veřejnou dopravu.',
    url: 'https://portal.cisjr.cz',
  },
];

const createStyles = (colors: AppColors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
    },
    content: {
      padding: 16,
      paddingBottom: 32,
      rowGap: 12,
    },
    /* Header */
    headerTile: {
      backgroundColor: colors.surface,
      borderRadius: 0,
      shadowOpacity: 0,
      elevation: 0,
      padding: 16,
    },
    headerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    headerIcon: {
      marginRight: 10,
    },
    headerTitle: {
      color: colors.textPrimary,
    },
    headerDescription: {
      color: colors.textSecondary,
    },
    /* Source cards */
    sourceTile: {
      backgroundColor: colors.surface,
      borderRadius: 0,
      shadowOpacity: 0,
      elevation: 0,
      padding: 16,
      borderLeftWidth: 3,
      borderLeftColor: colors.primary,
    },
    sourceHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 6,
    },
    sourceIcon: {
      marginRight: 8,
    },
    sourceName: {
      color: colors.textPrimary,
    },
    sourceDescription: {
      color: colors.textSecondary,
      marginBottom: 8,
    },
    sourceLink: {
      color: colors.primary,
      fontWeight: '600',
    },
    /* Disclaimer */
    disclaimerTile: {
      backgroundColor: colors.surface,
      borderRadius: 0,
      shadowOpacity: 0,
      elevation: 0,
      padding: 16,
    },
    disclaimerText: {
      color: colors.textSecondary,
    },
  });

export default function DataSourcesScreen({ navigation: _navigation }: DataSourcesProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Header */}
      <Tile style={styles.headerTile}>
        <View style={styles.headerRow}>
          <View style={styles.headerIcon}>{getTrainIcon(colors.primary, 18)}</View>
          <Text text="Zdroje dat" type="heading-04" style={styles.headerTitle} />
        </View>
        <Text
          text="Vedop využívá otevřená data z následujících zdrojů pro vyhledávání spojení a zobrazení jízdních řádů."
          type="body-01"
          style={styles.headerDescription}
        />
      </Tile>

      {/* Sources */}
      {SOURCES.map(source => (
        <Tile key={source.name} style={styles.sourceTile}>
          <View style={styles.sourceHeader}>
            <View style={styles.sourceIcon}>{getDepartureIcon(colors.primary, 16)}</View>
            <Text text={source.name} type="heading-compact-01" style={styles.sourceName} />
          </View>
          <Text text={source.description} type="body-01" style={styles.sourceDescription} />
          {source.url ? (
            <TouchableOpacity onPress={() => Linking.openURL(source.url!)}>
              <Text text={`${source.url} →`} type="body-01" style={styles.sourceLink} />
            </TouchableOpacity>
          ) : null}
        </Tile>
      ))}

      {/* Disclaimer */}
      <Tile style={styles.disclaimerTile}>
        <Text
          text={'Disclaimer: Vedop je nezávislá aplikace a není provozována ani podporována žádným dopravcem. Data jsou poskytována \u201etak jak jsou\u201c bez záruky správnosti. Pro oficiální informace o jízdních řádech se obraťte na příslušné dopravce.'}
          type="body-01"
          style={styles.disclaimerText}
        />
      </Tile>
    </ScrollView>
  );
}
