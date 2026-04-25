import React from 'react';
import { DarkTheme, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import DashboardScreen from '../screens/DashboardScreen';
import SearchResultsScreen from '../screens/SearchResultsScreen';
import TripDetailScreen from '../screens/TripDetailScreen';
import LineDetailScreen from '../screens/LineDetailScreen';
import StopBoardScreen from '../screens/StopBoardScreen';
import SettingsScreen from '../screens/SettingsScreen';
import AboutScreen from '../screens/AboutScreen';
import DataSourcesScreen from '../screens/DataSourcesScreen';
import { RootStackParamList } from './types';
import { useAppTheme } from '../theme/AppTheme';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function AppNavigator() {
  const { resolvedTheme, colors } = useAppTheme();

  const navigationTheme =
    resolvedTheme === 'dark'
      ? {
          ...DarkTheme,
          colors: {
            ...DarkTheme.colors,
            background: colors.background,
            card: colors.headerBackground,
            text: colors.textPrimary,
            border: colors.border,
            primary: colors.primary,
          },
        }
      : {
          ...DefaultTheme,
          colors: {
            ...DefaultTheme.colors,
            background: colors.background,
            card: colors.headerBackground,
            text: colors.textPrimary,
            border: colors.border,
            primary: colors.primary,
          },
        };

  return (
    <NavigationContainer theme={navigationTheme}>
      <Stack.Navigator
        screenOptions={{
          headerStyle: { backgroundColor: colors.headerBackground },
          headerTintColor: colors.headerTint,
          headerTitleStyle: { fontFamily: 'IBMPlexSans-Medium' },
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        <Stack.Screen 
          name="Dashboard" 
          component={DashboardScreen} 
          options={{ title: 'Vedop' }} 
        />
        <Stack.Screen 
          name="SearchResults" 
          component={SearchResultsScreen} 
          options={{ title: 'Výsledky' }} 
        />
        <Stack.Screen 
          name="TripDetail" 
          component={TripDetailScreen} 
          options={{ title: 'Detail cesty' }} 
        />
        <Stack.Screen
          name="LineDetail"
          component={LineDetailScreen}
          options={{ title: 'Detail linky' }}
        />
        <Stack.Screen 
          name="StopBoard" 
          component={StopBoardScreen} 
          options={{ title: 'Odjezdy' }} 
        />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Nastavení' }}
        />
        <Stack.Screen
          name="About"
          component={AboutScreen}
          options={{ title: 'O aplikaci' }}
        />
        <Stack.Screen
          name="DataSources"
          component={DataSourcesScreen}
          options={{ title: 'Zdroje dat' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
