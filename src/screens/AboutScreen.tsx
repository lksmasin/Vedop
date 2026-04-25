import React, { useMemo } from 'react';
import { Linking, ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Text, Tile } from '@carbon/react-native';
import { RootStackParamList } from '../navigation/types';
import { AppColors, useAppTheme } from '../theme/AppTheme';
import {
  getTrainIcon,
  getDepartureIcon,
  getStopIcon,
  getRecentIcon,
} from '../ui/transportIcons';

type AboutProps = NativeStackScreenProps<RootStackParamList, 'About'>;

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
    /* Hero */
    heroTile: {
      backgroundColor: colors.surface,
      borderRadius: 0,
      shadowOpacity: 0,
      elevation: 0,
      padding: 24,
      alignItems: 'center',
    },
    heroIconWrap: {
      width: 64,
      height: 64,
      backgroundColor: colors.primarySoft,
      justifyContent: 'center',
      alignItems: 'center',
      marginBottom: 12,
    },
    heroTitle: {
      color: colors.textPrimary,
      marginBottom: 4,
    },
    heroVersion: {
      color: colors.textSecondary,
      marginBottom: 12,
    },
    heroDescription: {
      color: colors.textSecondary,
      textAlign: 'center',
    },
    /* Info rows */
    infoTile: {
      backgroundColor: colors.surface,
      borderRadius: 0,
      shadowOpacity: 0,
      elevation: 0,
      padding: 16,
    },
    infoRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    infoRowLast: {
      borderBottomWidth: 0,
    },
    infoIcon: {
      marginRight: 12,
    },
    infoLabel: {
      color: colors.textSecondary,
    },
    infoValue: {
      color: colors.textPrimary,
      fontWeight: '600',
    },
    /* Link */
    linkText: {
      color: colors.primary,
      fontWeight: '600',
    },
    /* Tech stack */
    techTile: {
      backgroundColor: colors.surface,
      borderRadius: 0,
      shadowOpacity: 0,
      elevation: 0,
      padding: 16,
    },
    techHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    techHeaderIcon: {
      marginRight: 8,
    },
    techTitle: {
      color: colors.textPrimary,
    },
    techItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 6,
    },
    techBullet: {
      width: 6,
      height: 6,
      backgroundColor: colors.primary,
      marginRight: 10,
    },
    techText: {
      color: colors.textPrimary,
    },
    disclaimer: {
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: 4,
    },
  });

const TECH_STACK = [
  'React Native 0.85',
  'TypeScript',
  'Carbon Design System',
  'Transitous API (MOTIS)',
  'React Navigation',
  'AsyncStorage',
];

export default function AboutScreen({ navigation: _navigation }: AboutProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Hero */}
      <Tile style={styles.heroTile}>
        <View style={styles.heroIconWrap}>{getTrainIcon(colors.primary, 32)}</View>
        <Text text="Vedop" type="heading-04" style={styles.heroTitle} />
        <Text text="Verze 0.0.1" type="body-01" style={styles.heroVersion} />
        <Text
          text="Mobilní aplikace pro vyhledávání spojení ve veřejné dopravě v České republice."
          type="body-01"
          style={styles.heroDescription}
        />
      </Tile>

      {/* Info */}
      <Tile style={styles.infoTile}>
        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>{getDepartureIcon(colors.textSecondary, 16)}</View>
          <View>
            <Text text="Autor" type="body-01" style={styles.infoLabel} />
            <Text text="mail@lukymas.eu.org" type="body-01" style={styles.infoValue} />
          </View>
        </View>
        <View style={styles.infoRow}>
          <View style={styles.infoIcon}>{getStopIcon(colors.textSecondary, 16)}</View>
          <View>
            <Text text="Licence" type="body-01" style={styles.infoLabel} />
            <Text text="Open Source" type="body-01" style={styles.infoValue} />
          </View>
        </View>
        <TouchableOpacity
          style={[styles.infoRow, styles.infoRowLast]}
          onPress={() => Linking.openURL('https://github.com')}
        >
          <View style={styles.infoIcon}>{getRecentIcon(colors.primary, 16)}</View>
          <Text text="Zobrazit na GitHubu →" type="body-01" style={styles.linkText} />
        </TouchableOpacity>
      </Tile>

      {/* Tech stack */}
      <Tile style={styles.techTile}>
        <View style={styles.techHeader}>
          <View style={styles.techHeaderIcon}>{getStopIcon(colors.primary, 16)}</View>
          <Text text="Technologie" type="heading-compact-01" style={styles.techTitle} />
        </View>
        {TECH_STACK.map(item => (
          <View key={item} style={styles.techItem}>
            <View style={styles.techBullet} />
            <Text text={item} type="body-01" style={styles.techText} />
          </View>
        ))}
      </Tile>

      <Text
        text="Tato aplikace není oficiální produkt žádného dopravce."
        type="body-01"
        style={styles.disclaimer}
      />
    </ScrollView>
  );
}
