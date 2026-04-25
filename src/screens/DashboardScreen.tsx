import React, { useEffect, useLayoutEffect, useMemo, useState } from 'react';
import {
  Alert,
  PermissionsAndroid,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as RNText,
  TouchableOpacity,
  View,
} from 'react-native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import { Notification, Tag, Text, TextInput, Tile, Toggle } from '@carbon/react-native';
import Geolocation from '@react-native-community/geolocation';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RootStackParamList } from '../navigation/types';
import { Stop } from '../models/Stop';
import { TransitousService } from '../services/TransitousService';
import { AppColors, useAppTheme } from '../theme/AppTheme';
import { ConnectionSearchFilters, TransitModeFilter } from '../models/SearchFilters';
import {
  getStopIcon,
  getSearchIcon,
  getLocationCurrentIcon,
  getSwapIcon,
  getFavoriteFilledIcon,
  getRecentIcon,
  getCalendarIcon,
  getSettingsIcon,
  getFilterIcon,
  getChevronDownIcon,
  getChevronUpIcon,
  getCloseIcon,
  getDepartureIcon,
  getTrainIcon,
} from '../ui/transportIcons';

type DashboardProps = NativeStackScreenProps<RootStackParamList, 'Dashboard'>;

const RECENT_ROUTES_STORAGE_KEY = '@vedop_recent_routes_v1';
const FAVORITE_ROUTES_STORAGE_KEY = '@vedop_favorite_routes_v1';
const MAX_RECENT_ROUTES = 6;
const MAX_FAVORITE_ROUTES = 8;

import type { TagTypes } from '@carbon/react-native';

const TRANSIT_MODE_ITEMS: { id: TransitModeFilter; label: string; tagType: TagTypes }[] = [
  { id: 'TRANSIT', tagType: 'high-contrast', label: 'Vše' },
  { id: 'RAIL', tagType: 'blue', label: 'Vlaky' },
  { id: 'BUS', tagType: 'green', label: 'Autobusy' },
  { id: 'TRAM', tagType: 'teal', label: 'Tramvaje' },
  { id: 'SUBWAY', tagType: 'purple', label: 'Metro' },
];

interface RoutePreset {
  id: string;
  from: Stop;
  to: Stop;
}

interface StationFieldState {
  text: string;
  selectedStop: Stop | null;
  suggestions: Stop[];
  loading: boolean;
  error: string | null;
  setText: (value: string) => void;
  setSelectedStop: (value: Stop | null) => void;
  selectSuggestion: (stop: Stop) => void;
  clearSuggestions: () => void;
}

const formatDateInput = (date: Date): string => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const formatTimeInput = (date: Date): string => {
  const hour = String(date.getHours()).padStart(2, '0');
  const minute = String(date.getMinutes()).padStart(2, '0');
  return `${hour}:${minute}`;
};

const parseDateTime = (dateText: string, timeText: string): Date | null => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) {
    return null;
  }
  if (!/^([01]\d|2[0-3]):([0-5]\d)$/.test(timeText)) {
    return null;
  }

  const parsed = new Date(`${dateText}T${timeText}:00`);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }
  return parsed;
};

const toErrorMessage = (error: unknown, fallback: string): string =>
  error instanceof Error ? error.message : fallback;

const createRouteId = (from: Stop, to: Stop) => `${from.id}__${to.id}`;

const isValidRoutePreset = (value: unknown): value is RoutePreset => {
  if (typeof value !== 'object' || value === null) return false;
  const route = value as RoutePreset;
  return Boolean(route.id && route.from?.id && route.from?.name && route.to?.id && route.to?.name);
};

const parseStoredRoutePresets = (value: string | null, maxItems: number): RoutePreset[] => {
  if (!value) return [];
  try {
    const parsed = JSON.parse(value) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isValidRoutePreset).slice(0, maxItems);
  } catch (error) {
    console.warn('Invalid stored route presets payload', error);
    return [];
  }
};

const saveRoutePresets = async (storageKey: string, routes: RoutePreset[]) => {
  try {
    await AsyncStorage.setItem(storageKey, JSON.stringify(routes));
  } catch (error) {
    console.warn('Failed to persist route presets', error);
  }
};

function useStationField(initialText = ''): StationFieldState {
  const [text, setText] = useState(initialText);
  const [selectedStop, setSelectedStop] = useState<Stop | null>(null);
  const [suggestions, setSuggestions] = useState<Stop[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const query = text.trim();
    if (query.length < 3 || query === selectedStop?.name) {
      setSuggestions([]);
      setLoading(false);
      setError(null);
      return undefined;
    }

    setLoading(true);
    setError(null);
    const timerId = setTimeout(() => {
      TransitousService.searchStations(query)
        .then(stops => {
          if (!active) return;
          setSuggestions(stops);
        })
        .catch(fetchError => {
          if (!active) return;
          setSuggestions([]);
          setError(toErrorMessage(fetchError, 'Návrhy zastávek se nepodařilo načíst.'));
        })
        .finally(() => {
          if (!active) return;
          setLoading(false);
        });
    }, 300);

    return () => {
      active = false;
      clearTimeout(timerId);
    };
  }, [text, selectedStop?.name]);

  return {
    text,
    selectedStop,
    suggestions,
    loading,
    error,
    setText: value => {
      setText(value);
      if (selectedStop && value !== selectedStop.name) {
        setSelectedStop(null);
      }
    },
    setSelectedStop,
    selectSuggestion: stop => {
      setText(stop.name);
      setSelectedStop(stop);
      setSuggestions([]);
      setError(null);
    },
    clearSuggestions: () => setSuggestions([]),
  };
}

export default function DashboardScreen({ navigation }: DashboardProps) {
  const { colors } = useAppTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const fromField = useStationField();
  const toField = useStationField();
  const via1Field = useStationField();
  const via2Field = useStationField();

  const now = useMemo(() => new Date(), []);
  const [departDateText, setDepartDateText] = useState(formatDateInput(now));
  const [departTimeText, setDepartTimeText] = useState(formatTimeInput(now));
  const [arriveBy, setArriveBy] = useState(false);
  const [maxTransfersText, setMaxTransfersText] = useState('');
  const [maxTravelTimeText, setMaxTravelTimeText] = useState('');
  const [transitModes, setTransitModes] = useState<TransitModeFilter[]>(['TRANSIT']);
  const [advancedVisible, setAdvancedVisible] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [recentRoutes, setRecentRoutes] = useState<RoutePreset[]>([]);
  const [favoriteRoutes, setFavoriteRoutes] = useState<RoutePreset[]>([]);

  useLayoutEffect(() => {
    navigation.setOptions({
      title: 'Vedop',
      headerRight: () => (
        <Pressable onPress={() => navigation.navigate('Settings')} style={{ padding: 4 }}>
          {getSettingsIcon(colors.headerTint, 22)}
        </Pressable>
      ),
    });
  }, [navigation, colors]);

  useEffect(() => {
    async function loadStoredPresets() {
      try {
        const [storedRecent, storedFavorites] = await Promise.all([
          AsyncStorage.getItem(RECENT_ROUTES_STORAGE_KEY),
          AsyncStorage.getItem(FAVORITE_ROUTES_STORAGE_KEY),
        ]);
        setRecentRoutes(parseStoredRoutePresets(storedRecent, MAX_RECENT_ROUTES));
        setFavoriteRoutes(parseStoredRoutePresets(storedFavorites, MAX_FAVORITE_ROUTES));
      } catch (error) {
        console.warn('Failed to load route presets', error);
      }
    }

    loadStoredPresets();
  }, []);

  const persistRecentRoute = async (selectedFrom: Stop, selectedTo: Stop) => {
    const routeId = createRouteId(selectedFrom, selectedTo);
    const routePreset: RoutePreset = { id: routeId, from: selectedFrom, to: selectedTo };
    const updated = [routePreset, ...recentRoutes.filter(route => route.id !== routeId)].slice(
      0,
      MAX_RECENT_ROUTES,
    );
    setRecentRoutes(updated);
    await saveRoutePresets(RECENT_ROUTES_STORAGE_KEY, updated);
  };

  const isCurrentSelectionFavorite =
    fromField.selectedStop !== null &&
    toField.selectedStop !== null &&
    favoriteRoutes.some(
      route => route.id === createRouteId(fromField.selectedStop as Stop, toField.selectedStop as Stop),
    );

  const handleSaveFavorite = async () => {
    if (!fromField.selectedStop || !toField.selectedStop) return;

    const routeId = createRouteId(fromField.selectedStop, toField.selectedStop);
    if (favoriteRoutes.some(route => route.id === routeId)) return;

    const updated = [
      { id: routeId, from: fromField.selectedStop, to: toField.selectedStop },
      ...favoriteRoutes,
    ].slice(0, MAX_FAVORITE_ROUTES);
    setFavoriteRoutes(updated);
    await saveRoutePresets(FAVORITE_ROUTES_STORAGE_KEY, updated);
  };

  const removeFavorite = (routeId: string) => {
    const updated = favoriteRoutes.filter(route => route.id !== routeId);
    setFavoriteRoutes(updated);
    saveRoutePresets(FAVORITE_ROUTES_STORAGE_KEY, updated).catch(error => {
      console.warn('Failed to remove favorite route', error);
    });
  };

  const confirmRemoveFavorite = (route: RoutePreset) => {
    Alert.alert('Odebrat oblíbenou trasu?', `${route.from.name} → ${route.to.name}`, [
      { text: 'Zrušit', style: 'cancel' },
      { text: 'Odebrat', style: 'destructive', onPress: () => removeFavorite(route.id) },
    ]);
  };

  const toggleTransitMode = (mode: TransitModeFilter, checked: boolean) => {
    if (mode === 'TRANSIT') {
      setTransitModes(checked ? ['TRANSIT'] : []);
      return;
    }

    if (checked) {
      const withoutAll = transitModes.filter(item => item !== 'TRANSIT');
      setTransitModes(Array.from(new Set([...withoutAll, mode])));
    } else {
      const next = transitModes.filter(item => item !== mode && item !== 'TRANSIT');
      setTransitModes(next.length === 0 ? ['TRANSIT'] : next);
    }
  };

  const buildFilters = (): ConnectionSearchFilters | null => {
    const parsedDateTime = parseDateTime(departDateText.trim(), departTimeText.trim());
    if (!parsedDateTime) {
      setFormError('Zadejte datum jako RRRR-MM-DD a čas jako HH:MM.');
      return null;
    }

    const filters: ConnectionSearchFilters = {
      departAtISO: parsedDateTime.toISOString(),
      arriveBy,
    };

    const viaStops = [via1Field.selectedStop, via2Field.selectedStop].filter(
      (stop): stop is Stop => stop !== null,
    );
    if (viaStops.length > 0) {
      filters.viaStops = viaStops;
    }

    if (maxTransfersText.trim().length > 0) {
      const parsed = Number(maxTransfersText.trim());
      if (!Number.isInteger(parsed) || parsed < 0) {
        setFormError('Maximální počet přestupů musí být celé nezáporné číslo.');
        return null;
      }
      filters.maxTransfers = parsed;
    }

    if (maxTravelTimeText.trim().length > 0) {
      const parsed = Number(maxTravelTimeText.trim());
      if (!Number.isInteger(parsed) || parsed <= 0) {
        setFormError('Maximální doba cesty musí být celé číslo větší než 0.');
        return null;
      }
      filters.maxTravelTimeMinutes = parsed;
    }

    if (transitModes.length > 0) {
      filters.transitModes = transitModes;
    }

    setFormError(null);
    return filters;
  };

  const navigateToResults = async (selectedFrom: Stop, selectedTo: Stop) => {
    const filters = buildFilters();
    if (!filters) {
      return;
    }
    await persistRecentRoute(selectedFrom, selectedTo);
    navigation.navigate('SearchResults', {
      from: selectedFrom,
      to: selectedTo,
      filters,
    });
  };

  const handleSearch = async () => {
    if (!fromField.selectedStop || !toField.selectedStop) {
      return;
    }
    await navigateToResults(fromField.selectedStop, toField.selectedStop);
  };

  const applyRoutePreset = async (route: RoutePreset) => {
    fromField.selectSuggestion(route.from);
    toField.selectSuggestion(route.to);
    await navigateToResults(route.from, route.to);
  };

  const handleUseCurrentLocation = async () => {
    if (Platform.OS === 'android') {
      const granted = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
        {
          title: 'Přístup k poloze',
          message: 'Aplikace Vedop potřebuje přístup k vaší poloze pro vyhledání spojení.',
          buttonNeutral: 'Později',
          buttonNegative: 'Zrušit',
          buttonPositive: 'Povolit',
        },
      );

      if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
        setFormError('Bez povolení polohy nelze použít aktuální lokaci.');
        return;
      }
    }

    Geolocation.getCurrentPosition(
      position => {
        const currentStop: Stop = {
          id: 'CURRENT_LOCATION',
          name: 'Moje poloha',
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        };
        fromField.selectSuggestion(currentStop);
        setFormError(null);
      },
      error => {
        setFormError(error.message || 'Nepodařilo se získat aktuální polohu.');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 10000 },
    );
  };

  const handleSwapStops = () => {
    const fromStop = fromField.selectedStop;
    const toStop = toField.selectedStop;

    fromField.setText(toField.text);
    toField.setText(fromField.text);
    fromField.setSelectedStop(toStop);
    toField.setSelectedStop(fromStop);
    fromField.clearSuggestions();
    toField.clearSuggestions();
  };

  const renderSuggestions = (suggestions: Stop[], onSelect: (stop: Stop) => void) =>
    suggestions.length > 0 ? (
      <View style={styles.suggestionsContainer}>
        {suggestions.map(item => (
          <TouchableOpacity key={item.id} style={styles.suggestionItem} onPress={() => onSelect(item)}>
            <View style={styles.suggestionRow}>
              <View style={styles.suggestionIconWrap}>
                {getStopIcon(colors.primary)}
              </View>
              <Text text={item.name} type="body-01" style={styles.suggestionText} />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    ) : null;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      {/* Hero Header */}
      <View style={styles.heroHeader}>
        <View style={styles.heroIconWrap}>{getTrainIcon(colors.primary, 28)}</View>
        <View>
          <Text text="Vyhledat spojení" type="heading-03" style={styles.heroTitle} />
          <Text text="Veřejná doprava po Česku" type="body-01" style={styles.heroSubtitle} />
        </View>
      </View>

      {/* Search Card */}
      <Tile style={styles.searchCard}>
        <View style={styles.fieldWithIcon}>
          <View style={styles.fieldIconWrap}>{getStopIcon(colors.primary, 18)}</View>
          <View style={styles.fieldInputWrap}>
            <TextInput value={fromField.text} onChangeText={fromField.setText} label="Odkud" placeholder="Např. Praha" />
          </View>
        </View>
        {fromField.loading ? <Text text="Načítám návrhy…" type="body-01" style={styles.infoText} /> : null}
        {fromField.error ? <Notification kind="error" title={fromField.error} lowContrast style={styles.notifMargin} /> : null}
        {renderSuggestions(fromField.suggestions, fromField.selectSuggestion)}

        {/* Action row: location + swap + departures */}
        <View style={styles.actionRow}>
          <TouchableOpacity style={styles.actionChip} onPress={handleUseCurrentLocation}>
            <View style={styles.actionChipIcon}>{getLocationCurrentIcon(colors.primary, 16)}</View>
            <Text text="Moje poloha" type="label-01" style={styles.actionChipText} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.swapButton} onPress={handleSwapStops} activeOpacity={0.7}>
            {getSwapIcon(colors.textInverse, 20)}
          </TouchableOpacity>

          {fromField.selectedStop && fromField.selectedStop.id !== 'CURRENT_LOCATION' ? (
            <TouchableOpacity style={styles.actionChip} onPress={() => navigation.navigate('StopBoard', { stop: fromField.selectedStop as Stop })}>
              <View style={styles.actionChipIcon}>{getDepartureIcon(colors.primary, 16)}</View>
              <Text text="Odjezdy" type="label-01" style={styles.actionChipText} />
            </TouchableOpacity>
          ) : null}
        </View>

        <View style={styles.fieldWithIcon}>
          <View style={styles.fieldIconWrap}>{getStopIcon(colors.danger, 18)}</View>
          <View style={styles.fieldInputWrap}>
            <TextInput value={toField.text} onChangeText={toField.setText} label="Kam" placeholder="Např. Brno" />
          </View>
        </View>
        {toField.loading ? <Text text="Načítám návrhy…" type="body-01" style={styles.infoText} /> : null}
        {toField.error ? <Notification kind="error" title={toField.error} lowContrast style={styles.notifMargin} /> : null}
        {renderSuggestions(toField.suggestions, toField.selectSuggestion)}
      </Tile>

      {/* Advanced toggle */}
      <TouchableOpacity style={styles.advancedToggle} onPress={() => setAdvancedVisible(v => !v)} activeOpacity={0.7}>
        <View style={styles.advancedToggleLeft}>
          <View style={styles.advancedToggleIcon}>{getFilterIcon(colors.primary, 18)}</View>
          <Text text="Pokročilé možnosti" type="body-compact-01" style={styles.advancedToggleText} />
        </View>
        <View>{advancedVisible ? getChevronUpIcon(colors.textSecondary, 18) : getChevronDownIcon(colors.textSecondary, 18)}</View>
      </TouchableOpacity>

      {advancedVisible ? (
        <>
          {/* Date & Time */}
          <Tile style={styles.sectionTile}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderIcon}>{getCalendarIcon(colors.primary, 18)}</View>
              <Text text="Datum a čas" type="heading-compact-01" style={styles.sectionTitle} />
            </View>
            <View style={styles.dateTimeRow}>
              <View style={styles.dateTimeField}>
                <TextInput value={departDateText} onChangeText={setDepartDateText} label="Datum" placeholder="RRRR-MM-DD" />
              </View>
              <View style={styles.dateTimeSpacer} />
              <View style={styles.dateTimeField}>
                <TextInput value={departTimeText} onChangeText={setDepartTimeText} label="Čas" placeholder="HH:MM" />
              </View>
            </View>
            <View style={styles.toggleRow}>
              <Toggle label="Čas příjezdu" toggled={arriveBy} onChange={setArriveBy} />
            </View>
          </Tile>

          {/* Via stops */}
          <Tile style={styles.sectionTile}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderIcon}>{getStopIcon(colors.textSecondary, 16)}</View>
              <Text text="Mezizastávky" type="heading-compact-01" style={styles.sectionTitle} />
            </View>
            <TextInput value={via1Field.text} onChangeText={via1Field.setText} label="Přes 1" placeholder="Zastávka" />
            {via1Field.error ? <Notification kind="warning" title={via1Field.error} lowContrast style={styles.notifMargin} /> : null}
            {renderSuggestions(via1Field.suggestions, via1Field.selectSuggestion)}
            <View style={styles.fieldSpacing} />
            <TextInput value={via2Field.text} onChangeText={via2Field.setText} label="Přes 2" placeholder="Zastávka" />
            {via2Field.error ? <Notification kind="warning" title={via2Field.error} lowContrast style={styles.notifMargin} /> : null}
            {renderSuggestions(via2Field.suggestions, via2Field.selectSuggestion)}
          </Tile>

          {/* Filters */}
          <Tile style={styles.sectionTile}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderIcon}>{getFilterIcon(colors.primary, 18)}</View>
              <Text text="Filtry" type="heading-compact-01" style={styles.sectionTitle} />
            </View>
            <TextInput value={maxTransfersText} onChangeText={setMaxTransfersText} label="Max přestupů" placeholder="např. 2" />
            <View style={styles.fieldSpacing} />
            <TextInput value={maxTravelTimeText} onChangeText={setMaxTravelTimeText} label="Max doba cesty (min)" placeholder="např. 180" />
            <View style={styles.fieldSpacing} />
            <Text text="Dopravní prostředky" type="label-01" style={styles.tagLabel} />
            <View style={styles.tagRow}>
              {TRANSIT_MODE_ITEMS.map(mode => (
                <Pressable key={mode.id} onPress={() => toggleTransitMode(mode.id, !transitModes.includes(mode.id))}>
                  <Tag title={mode.label} tagType={transitModes.includes(mode.id) ? mode.tagType : 'gray'} />
                </Pressable>
              ))}
            </View>
          </Tile>
        </>
      ) : null}

      {/* Favorites */}
      {favoriteRoutes.length > 0 ? (
        <Tile style={styles.sectionTile}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderIcon}>{getFavoriteFilledIcon(colors.warning, 18)}</View>
            <Text text="Oblíbené trasy" type="heading-compact-01" style={styles.sectionTitle} />
          </View>
          {favoriteRoutes.map(route => (
            <View key={route.id} style={styles.favRouteCard}>
              <View style={styles.favRouteAccent} />
              <TouchableOpacity style={styles.favRouteContent} onPress={() => void applyRoutePreset(route)}>
                <Text text={route.from.name} type="body-compact-01" style={styles.routeFromText} />
                <Text text="→" type="body-01" style={styles.routeArrow} />
                <Text text={route.to.name} type="body-compact-01" style={styles.routeToText} />
              </TouchableOpacity>
              <TouchableOpacity style={styles.favDeleteBtn} onPress={() => confirmRemoveFavorite(route)}>
                {getCloseIcon(colors.danger, 16)}
              </TouchableOpacity>
            </View>
          ))}
        </Tile>
      ) : null}

      {/* Recent */}
      {recentRoutes.length > 0 ? (
        <Tile style={styles.sectionTile}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionHeaderIcon}>{getRecentIcon(colors.textSecondary, 18)}</View>
            <Text text="Nedávné trasy" type="heading-compact-01" style={styles.sectionTitle} />
          </View>
          {recentRoutes.map(route => (
            <TouchableOpacity key={route.id} style={styles.recentRouteCard} onPress={() => void applyRoutePreset(route)}>
              <View style={styles.recentRouteIcon}>{getRecentIcon(colors.textMuted, 16)}</View>
              <Text text={`${route.from.name} → ${route.to.name}`} type="body-01" style={styles.routeButtonText} />
            </TouchableOpacity>
          ))}
        </Tile>
      ) : null}

      {/* Save favorite */}
      {!isCurrentSelectionFavorite && fromField.selectedStop && toField.selectedStop ? (
        <TouchableOpacity style={styles.saveFavBtn} onPress={() => void handleSaveFavorite()}>
          <View style={styles.saveFavIcon}>{getFavoriteFilledIcon(colors.warning, 16)}</View>
          <Text text="Uložit mezi oblíbené" type="body-compact-01" style={styles.saveFavText} />
        </TouchableOpacity>
      ) : null}

      {/* Error */}
      {formError ? <Notification kind="error" title={formError} lowContrast onDismiss={() => setFormError(null)} style={styles.notifMargin} /> : null}

      {/* Search button */}
      <View style={styles.searchButtonWrap}>
        <TouchableOpacity
          style={[styles.searchButton, (!fromField.selectedStop || !toField.selectedStop) && styles.searchButtonDisabled]}
          onPress={() => void handleSearch()}
          disabled={!fromField.selectedStop || !toField.selectedStop}
          activeOpacity={0.8}
        >
          <View style={styles.searchButtonIcon}>{getSearchIcon(colors.textInverse, 20)}</View>
          <RNText style={styles.searchButtonText}>Hledat spojení</RNText>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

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
    /* Hero Header */
    heroHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 8,
      marginBottom: 4,
    },
    heroIconWrap: {
      width: 48,
      height: 48,
      borderRadius: 0,
      backgroundColor: colors.primarySoft,
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 14,
    },
    heroTitle: {
      color: colors.textPrimary,
    },
    heroSubtitle: {
      color: colors.textSecondary,
      marginTop: 2,
    },
    /* Search Card */
    searchCard: {
      padding: 16,
      backgroundColor: colors.surface,
      borderRadius: 0,
      borderWidth: 0,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.08,
      shadowRadius: 8,
      elevation: 3,
    },
    fieldWithIcon: {
      flexDirection: 'row',
      alignItems: 'flex-start',
      marginBottom: 4,
    },
    fieldIconWrap: {
      width: 24,
      height: 24,
      justifyContent: 'center',
      alignItems: 'center',
      marginTop: 28,
      marginRight: 8,
    },
    fieldInputWrap: {
      flex: 1,
    },
    /* Action Row */
    actionRow: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 12,
      columnGap: 8,
    },
    actionChip: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.primarySoft,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 0,
    },
    actionChipIcon: {
      marginRight: 6,
    },
    actionChipText: {
      color: colors.primary,
    },
    swapButton: {
      width: 40,
      height: 40,
      borderRadius: 20,
      backgroundColor: colors.primary,
      justifyContent: 'center',
      alignItems: 'center',
    },
    /* Advanced Toggle */
    advancedToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      backgroundColor: colors.surface,
      padding: 14,
      borderRadius: 0,
      borderWidth: 1,
      borderColor: colors.border,
    },
    advancedToggleLeft: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    advancedToggleIcon: {
      marginRight: 10,
    },
    advancedToggleText: {
      color: colors.textPrimary,
    },
    /* Section Tiles */
    sectionTile: {
      padding: 16,
      backgroundColor: colors.surface,
      borderRadius: 0,
      borderWidth: 0,
      shadowColor: colors.shadow,
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.05,
      shadowRadius: 4,
      elevation: 2,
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
    fieldSpacing: {
      height: 10,
    },
    /* Date/Time row */
    dateTimeRow: {
      flexDirection: 'row',
      alignItems: 'flex-start',
    },
    dateTimeField: {
      flex: 1,
    },
    dateTimeSpacer: {
      width: 12,
    },
    toggleRow: {
      marginTop: 12,
    },
    /* Tags */
    tagLabel: {
      color: colors.textSecondary,
      marginBottom: 8,
    },
    tagRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    /* Suggestions */
    suggestionsContainer: {
      marginTop: 4,
      borderWidth: 1,
      borderColor: colors.borderStrong,
      backgroundColor: colors.surfaceElevated,
      borderRadius: 0,
      overflow: 'hidden',
    },
    suggestionItem: {
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    suggestionRow: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    suggestionIconWrap: {
      marginRight: 8,
      width: 16,
      height: 16,
      justifyContent: 'center',
      alignItems: 'center',
    },
    suggestionText: {
      color: colors.textPrimary,
    },
    notifMargin: {
      marginTop: 8,
    },
    infoText: {
      color: colors.textSecondary,
      marginTop: 6,
    },
    /* Favorite route cards */
    favRouteCard: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: colors.surfaceElevated,
      borderRadius: 0,
      marginBottom: 8,
      overflow: 'hidden',
    },
    favRouteAccent: {
      width: 4,
      alignSelf: 'stretch',
      backgroundColor: colors.warning,
      borderTopLeftRadius: 0,
      borderBottomLeftRadius: 0,
    },
    favRouteContent: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 12,
    },
    routeFromText: {
      color: colors.textPrimary,
      fontWeight: '600',
    },
    routeArrow: {
      color: colors.textMuted,
      marginHorizontal: 8,
    },
    routeToText: {
      color: colors.textPrimary,
      fontWeight: '600',
    },
    favDeleteBtn: {
      padding: 12,
    },
    /* Recent route cards */
    recentRouteCard: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    recentRouteIcon: {
      marginRight: 10,
    },
    routeButtonText: {
      color: colors.textPrimary,
    },
    /* Save favorite */
    saveFavBtn: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      backgroundColor: colors.primarySoft,
      borderRadius: 0,
      borderWidth: 1,
      borderColor: colors.primary,
    },
    saveFavIcon: {
      marginRight: 8,
    },
    saveFavText: {
      color: colors.primary,
      fontWeight: '600',
    },
    /* Search button */
    searchButtonWrap: {
      marginTop: 4,
      marginBottom: 12,
    },
    searchButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.primary,
      paddingVertical: 16,
      borderRadius: 0,
    },
    searchButtonDisabled: {
      backgroundColor: colors.borderStrong,
      opacity: 0.6,
    },
    searchButtonIcon: {
      marginRight: 8,
    },
    searchButtonText: {
      color: colors.textInverse,
      fontSize: 16,
      fontWeight: '700',
      fontFamily: 'IBMPlexSans-Bold',
    },
  });

