export interface User {
  id: string;
  email: string;
  name?: string;
  createdAt: string;
}

export interface Farm {
  id: string;
  userId: string;
  name: string;
  lat: number;
  lng: number;
  elevation?: number;
  description?: string;
  createdAt: string;
}

export interface WeatherCurrent {
  temperature_2m: number;
  relative_humidity_2m: number;
  apparent_temperature: number;
  precipitation: number;
  precipitation_probability: number;
  wind_speed_10m: number;
  wind_direction_10m: number;
  weather_code: number;
  cloud_cover: number;
  surface_pressure: number;
}

export interface WeatherHourly {
  time: string[];
  temperature_2m: number[];
  relative_humidity_2m: number[];
  precipitation_probability: number[];
  precipitation: number[];
  wind_speed_10m: number[];
  weather_code: number[];
  uv_index: number[];
  visibility: number[];
}

export interface WeatherDaily {
  time: string[];
  temperature_2m_max: number[];
  temperature_2m_min: number[];
  precipitation_sum: number[];
  precipitation_probability_max: number[];
  wind_speed_10m_max: number[];
  weather_code: number[];
  sunrise: string[];
  sunset: string[];
  uv_index_max: number[];
}

export interface MicroWeather {
  farmId: string;
  lat: number;
  lng: number;
  elevation: number | null;
  interpolated: boolean;
  gridPointsUsed: number;
  current: WeatherCurrent;
  hourly: WeatherHourly;
  daily: WeatherDaily;
  droughtDays: number;
  fetchedAt: string;
}

export interface AlertLog {
  id: string;
  farmId: string;
  userId: string;
  ruleName: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  message: string;
  weatherSnapshot?: any;
  notified: boolean;
  createdAt: string;
  farm?: {
    name: string;
    lat: number;
    lng: number;
  };
}

// WMO Weather Interpretation Code descriptions
export const WMO_CODES: Record<number, { label: string; emoji: string }> = {
  0: { label: 'Clear sky', emoji: '☀️' },
  1: { label: 'Mainly clear', emoji: '🌤️' },
  2: { label: 'Partly cloudy', emoji: '⛅' },
  3: { label: 'Overcast', emoji: '☁️' },
  45: { label: 'Foggy', emoji: '🌫️' },
  48: { label: 'Icy fog', emoji: '🌫️' },
  51: { label: 'Light drizzle', emoji: '🌦️' },
  53: { label: 'Moderate drizzle', emoji: '🌦️' },
  55: { label: 'Dense drizzle', emoji: '🌧️' },
  61: { label: 'Slight rain', emoji: '🌧️' },
  63: { label: 'Moderate rain', emoji: '🌧️' },
  65: { label: 'Heavy rain', emoji: '🌧️' },
  71: { label: 'Slight snow', emoji: '🌨️' },
  73: { label: 'Moderate snow', emoji: '❄️' },
  75: { label: 'Heavy snow', emoji: '❄️' },
  80: { label: 'Rain showers', emoji: '🌦️' },
  81: { label: 'Moderate showers', emoji: '🌧️' },
  82: { label: 'Violent showers', emoji: '⛈️' },
  95: { label: 'Thunderstorm', emoji: '⛈️' },
  96: { label: 'Thunderstorm w/ hail', emoji: '⛈️' },
  99: { label: 'Thunderstorm w/ heavy hail', emoji: '🌩️' },
};

export function getWeatherInfo(code: number) {
  return WMO_CODES[code] || { label: 'Unknown', emoji: '🌡️' };
}

export const SEVERITY_CONFIG = {
  LOW: { color: 'text-emerald-400', bg: 'bg-emerald-500/20', border: 'border-emerald-500/40', label: 'Low' },
  MEDIUM: { color: 'text-amber-400', bg: 'bg-amber-500/20', border: 'border-amber-500/40', label: 'Medium' },
  HIGH: { color: 'text-orange-400', bg: 'bg-orange-500/20', border: 'border-orange-500/40', label: 'High' },
  CRITICAL: { color: 'text-red-400', bg: 'bg-red-500/20', border: 'border-red-500/40', label: 'Critical' },
};
