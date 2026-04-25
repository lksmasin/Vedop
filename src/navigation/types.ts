import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { Trip, TripSegment } from '../models/Trip';
import { Stop } from '../models/Stop';
import { ConnectionSearchFilters } from '../models/SearchFilters';

export type RootStackParamList = {
  Dashboard: undefined;
  SearchResults: {
    from: Stop;
    to: Stop;
    filters?: ConnectionSearchFilters;
  };
  TripDetail: {
    trip: Trip;
  };
  LineDetail: {
    segment: TripSegment;
  };
  StopBoard: {
    stop: Stop;
  };
  Settings: undefined;
  About: undefined;
  DataSources: undefined;
};

export type RootNavigationProp = NativeStackNavigationProp<RootStackParamList>;
