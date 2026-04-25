import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, TouchableOpacity, View } from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Tag, Text, Tile } from '@carbon/react-native';
import { RootStackParamList } from '../navigation/types';
import { AppColors, ThemePreference, useAppTheme } from '../theme/AppTheme';
import {
  getFilterIcon,
  getDepartureIcon,
  getStopIcon,
  getChevronDownIcon,
} from '../ui/transportIcons';

type SettingsProps = NativeStackScreenProps<RootStackParamList, 'Settings'>;

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Systémový' },
  { value: 'light', label: 'Světlý' },
  { value: 'dark', label: 'Tmavý' },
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
    sectionTile: {
      backgroundColor: colors.surface,
      borderRadius: 0,
      shadowOpacity: 0,
      elevation: 0,
      padding: 16,
    },
    sectionHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    sectionHeaderIcon: {
      marginRight: 8,
    },
    sectionTitle: {
      color: colors.textPrimary,
    },
    sectionDescription: {
      color: colors.textSecondary,
      marginBottom: 12,
    },
    tagRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    /* Nav items */
    navItem: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surface,
      borderRadius: 0,
      paddingVertical: 14,
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    navItemLeft: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    navItemIcon: {
      marginRight: 12,
    },
    navItemText: {
      color: colors.textPrimary,
    },
    navItemSubText: {
      color: colors.textSecondary,
      marginTop: 2,
    },
    /* Version */
    versionText: {
      color: colors.textMuted,
      textAlign: 'center',
      marginTop: 8,
    },
  });

export default function SettingsScreen({ navigation }: SettingsProps) {
  const { colors, preference, setPreference } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      {/* Theme selection */}
      <Tile style={styles.sectionTile}>
        <View style={styles.sectionHeader}>
          <View style={styles.sectionHeaderIcon}>{getFilterIcon(colors.primary, 16)}</View>
          <Text text="Vzhled" type="heading-compact-01" style={styles.sectionTitle} />
        </View>
        <Text text="Zvolte barevný motiv aplikace" type="body-01" style={styles.sectionDescription} />
        <View style={styles.tagRow}>
          {THEME_OPTIONS.map(option => (
            <TouchableOpacity key={option.value} onPress={() => setPreference(option.value)} activeOpacity={0.7}>
              <Tag
                title={option.label}
                tagType={preference === option.value ? 'blue' : 'gray'}
              />
            </TouchableOpacity>
          ))}
        </View>
      </Tile>

      {/* Navigation items */}
      <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('About')}>
        <View style={styles.navItemLeft}>
          <View style={styles.navItemIcon}>{getDepartureIcon(colors.primary, 18)}</View>
          <View>
            <Text text="O aplikaci" type="heading-compact-01" style={styles.navItemText} />
            <Text text="Verze, autor a technologie" type="body-01" style={styles.navItemSubText} />
          </View>
        </View>
        <View>{getChevronDownIcon(colors.textSecondary, 16)}</View>
      </TouchableOpacity>

      <TouchableOpacity style={styles.navItem} onPress={() => navigation.navigate('DataSources')}>
        <View style={styles.navItemLeft}>
          <View style={styles.navItemIcon}>{getStopIcon(colors.primary, 18)}</View>
          <View>
            <Text text="Zdroje dat" type="heading-compact-01" style={styles.navItemText} />
            <Text text="API, GTFS a licence" type="body-01" style={styles.navItemSubText} />
          </View>
        </View>
        <View>{getChevronDownIcon(colors.textSecondary, 16)}</View>
      </TouchableOpacity>

      <Text text="Vedop v0.0.1" type="body-01" style={styles.versionText} />
    </ScrollView>
  );
}
