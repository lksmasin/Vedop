import React from 'react';
import { createIcon } from '@carbon/react-native';
import BusIcon from '@carbon/icons/es/bus/20';
import TrainIcon from '@carbon/icons/es/train/20';
import TramIcon from '@carbon/icons/es/tram/20';
import PedestrianIcon from '@carbon/icons/es/pedestrian/20';
import LocationFilledIcon from '@carbon/icons/es/location--filled/20';
import SearchIcon from '@carbon/icons/es/search/20';
import LocationCurrentIcon from '@carbon/icons/es/location--current/20';
import ArrowsVerticalIcon from '@carbon/icons/es/arrows--vertical/20';
import FavoriteIcon from '@carbon/icons/es/favorite/20';
import FavoriteFilledIcon from '@carbon/icons/es/favorite--filled/20';
import RecentlyViewedIcon from '@carbon/icons/es/recently-viewed/20';
import CalendarIcon from '@carbon/icons/es/calendar/20';
import TimeIcon from '@carbon/icons/es/time/20';
import FilterIcon from '@carbon/icons/es/filter/20';
import ChevronDownIcon from '@carbon/icons/es/chevron--down/20';
import ChevronUpIcon from '@carbon/icons/es/chevron--up/20';
import CloseIcon from '@carbon/icons/es/close/20';
import DepartureIcon from '@carbon/icons/es/departure/20';
import StarFilledIcon from '@carbon/icons/es/star--filled/20';
import SettingsIcon from '@carbon/icons/es/settings/20';

export const getModeIcon = (
  mode: string | undefined,
  color: string,
  size = 18,
): React.ReactNode => {
  if (mode === 'WALK') return createIcon(PedestrianIcon, size, size, color);
  if (mode === 'TRAM') return createIcon(TramIcon, size, size, color);
  if (mode === 'BUS' || mode === 'COACH') return createIcon(BusIcon, size, size, color);
  if (
    mode === 'RAIL' ||
    mode === 'SUBURBAN' ||
    mode === 'SUBWAY' ||
    mode === 'LONG_DISTANCE' ||
    mode === 'REGIONAL_RAIL' ||
    mode === 'HIGHSPEED_RAIL'
  ) {
    return createIcon(TrainIcon, size, size, color);
  }
  return createIcon(TrainIcon, size, size, color);
};

export const getStopIcon = (color: string, size = 16): React.ReactNode =>
  createIcon(LocationFilledIcon, size, size, color);

export const getSearchIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(SearchIcon, size, size, color);

export const getLocationCurrentIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(LocationCurrentIcon, size, size, color);

export const getSwapIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(ArrowsVerticalIcon, size, size, color);

export const getFavoriteIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(FavoriteIcon, size, size, color);

export const getFavoriteFilledIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(FavoriteFilledIcon, size, size, color);

export const getRecentIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(RecentlyViewedIcon, size, size, color);

export const getCalendarIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(CalendarIcon, size, size, color);

export const getTimeIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(TimeIcon, size, size, color);

export const getFilterIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(FilterIcon, size, size, color);

export const getChevronDownIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(ChevronDownIcon, size, size, color);

export const getChevronUpIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(ChevronUpIcon, size, size, color);

export const getCloseIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(CloseIcon, size, size, color);

export const getDepartureIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(DepartureIcon, size, size, color);

export const getStarFilledIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(StarFilledIcon, size, size, color);

export const getTrainIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(TrainIcon, size, size, color);

export const getBusIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(BusIcon, size, size, color);

export const getTramIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(TramIcon, size, size, color);

export const getSettingsIcon = (color: string, size = 20): React.ReactNode =>
  createIcon(SettingsIcon, size, size, color);
