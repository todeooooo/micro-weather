'use client';
import type { MicroWeather } from '@/lib/types';
import { getWeatherInfo } from '@/lib/types';
import {
  Thermometer, Droplets, Wind, Eye, Sun, Gauge,
  CloudRain, Layers, RefreshCw, Clock
} from 'lucide-react';
import { format } from 'date-fns';
import {
  AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar
} from 'recharts';
import clsx from 'clsx';

interface WeatherDashboardProps {
  weather: MicroWeather;
  farmName: string;
  onRefresh?: () => void;
  isRefreshing?: boolean;
}

function StatCard({ icon, label, value, unit, sub, color }: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  unit?: string;
  sub?: string;
  color?: string;
}) {
  return (
    <div className="stat-card">
      <div className="flex items-center gap-2 text-slate-400 text-xs uppercase tracking-wide mb-1">
        <span className={color}>{icon}</span>
        {label}
      </div>
      <div className="flex items-end gap-1">
        <span className="text-2xl font-bold text-white">{value}</span>
        {unit && <span className="text-slate-400 text-sm mb-0.5">{unit}</span>}
      </div>
      {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

export function WeatherDashboard({ weather, farmName, onRefresh, isRefreshing }: WeatherDashboardProps) {
  const { current, hourly, daily } = weather;
  const weatherInfo = getWeatherInfo(current.weather_code);

  // Prepare hourly chart data (next 24 hours)
  const hourlyChartData = hourly.time.slice(0, 24).map((time, i) => ({
    time: format(new Date(time), 'HH:mm'),
    temp: hourly.temperature_2m[i],
    rain: hourly.precipitation_probability[i],
    wind: hourly.wind_speed_10m[i],
    humidity: hourly.relative_humidity_2m[i],
  }));

  // Prepare daily chart data
  const dailyChartData = daily.time.map((time, i) => ({
    day: format(new Date(time), 'EEE'),
    high: daily.temperature_2m_max[i],
    low: daily.temperature_2m_min[i],
    rain: daily.precipitation_sum[i],
    rainProb: daily.precipitation_probability_max[i],
    code: daily.weather_code[i],
  }));

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 border border-slate-700 rounded-lg px-3 py-2 text-sm">
          <p className="text-slate-400 mb-1">{label}</p>
          {payload.map((p: any) => (
            <p key={p.name} style={{ color: p.color }}>
              {p.name}: {p.value}
              {p.name === 'temp' ? '°C' : p.name === 'rain' || p.name === 'rainProb' ? '%' : p.name === 'wind' ? ' km/h' : ''}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <span className="text-3xl">{weatherInfo.emoji}</span>
            {farmName}
          </h2>
          <p className="text-slate-400 text-sm mt-0.5">
            {weatherInfo.label} ·{' '}
            <Clock className="inline w-3 h-3 mr-0.5" />
            Updated {format(new Date(weather.fetchedAt), 'HH:mm')} ·{' '}
            <Layers className="inline w-3 h-3 mr-0.5" />
            {weather.gridPointsUsed} grid points · IDW interpolated
          </p>
        </div>
        <button
          onClick={onRefresh}
          disabled={isRefreshing}
          className="btn-secondary flex items-center gap-2 text-sm"
          id="weather-refresh"
        >
          <RefreshCw className={clsx('w-4 h-4', isRefreshing && 'animate-spin')} />
          Refresh
        </button>
      </div>

      {/* Current Weather Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <StatCard
          icon={<Thermometer className="w-4 h-4" />}
          label="Temperature"
          value={current.temperature_2m}
          unit="°C"
          sub={`Feels like ${current.apparent_temperature}°C`}
          color="text-orange-400"
        />
        <StatCard
          icon={<Droplets className="w-4 h-4" />}
          label="Humidity"
          value={current.relative_humidity_2m}
          unit="%"
          sub={current.relative_humidity_2m > 85 ? '⚠ High — fungus risk' : 'Normal'}
          color="text-sky-400"
        />
        <StatCard
          icon={<CloudRain className="w-4 h-4" />}
          label="Rain Prob."
          value={current.precipitation_probability}
          unit="%"
          sub={current.precipitation_probability > 80 ? '⚠ Heavy rain alert' : current.precipitation > 0 ? `${current.precipitation}mm now` : 'No rain'}
          color="text-blue-400"
        />
        <StatCard
          icon={<Wind className="w-4 h-4" />}
          label="Wind"
          value={current.wind_speed_10m}
          unit="km/h"
          sub={current.wind_speed_10m > 40 ? '⚠ Crop damage risk' : `${current.wind_direction_10m}° direction`}
          color="text-teal-400"
        />
        <StatCard
          icon={<Eye className="w-4 h-4" />}
          label="Cloud Cover"
          value={current.cloud_cover}
          unit="%"
          sub={`${(hourly.uv_index[0] || 0).toFixed(1)} UV index`}
          color="text-slate-400"
        />
        <StatCard
          icon={<Gauge className="w-4 h-4" />}
          label="Pressure"
          value={current.surface_pressure}
          unit="hPa"
          sub={weather.elevation ? `${weather.elevation}m elev.` : 'Sea level ref.'}
          color="text-purple-400"
        />
      </div>

      {/* Drought Alert Banner */}
      {weather.droughtDays > 5 && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start gap-3">
          <span className="text-2xl">🌵</span>
          <div>
            <p className="text-amber-400 font-semibold">Drought Warning</p>
            <p className="text-amber-300/70 text-sm mt-0.5">
              No significant rainfall for {weather.droughtDays} consecutive days.
              Consider activating irrigation protocols.
            </p>
          </div>
        </div>
      )}

      {/* 24-Hour Temperature & Rain Chart */}
      <div className="card p-5">
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <Thermometer className="w-4 h-4 text-orange-400" />
          24-Hour Forecast
        </h3>
        <ResponsiveContainer width="100%" height={200}>
          <AreaChart data={hourlyChartData} margin={{ top: 5, right: 5, bottom: 5, left: -20 }}>
            <defs>
              <linearGradient id="tempGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#f97316" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#f97316" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="rainGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#0ea5e9" stopOpacity={0.3} />
                <stop offset="95%" stopColor="#0ea5e9" stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="time" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} interval={3} />
            <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
            <Tooltip content={<CustomTooltip />} />
            <Area type="monotone" dataKey="temp" stroke="#f97316" strokeWidth={2} fill="url(#tempGrad)" name="temp" />
            <Area type="monotone" dataKey="rain" stroke="#0ea5e9" strokeWidth={2} fill="url(#rainGrad)" name="rain" />
          </AreaChart>
        </ResponsiveContainer>
        <div className="flex items-center gap-4 mt-2 text-xs text-slate-500">
          <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-orange-400 inline-block" /> Temperature (°C)</span>
          <span className="flex items-center gap-1"><span className="w-3 h-0.5 bg-sky-400 inline-block" /> Rain Prob. (%)</span>
        </div>
      </div>

      {/* 7-Day Daily Forecast */}
      <div className="card p-5">
        <h3 className="text-white font-semibold mb-4 flex items-center gap-2">
          <Sun className="w-4 h-4 text-yellow-400" />
          7-Day Forecast
        </h3>
        <div className="grid grid-cols-7 gap-2">
          {dailyChartData.map((d, i) => {
            const info = getWeatherInfo(d.code);
            return (
              <div key={i} className="text-center">
                <p className="text-xs text-slate-500 mb-2">{i === 0 ? 'Today' : d.day}</p>
                <div className="text-2xl mb-2">{info.emoji}</div>
                <p className="text-xs text-orange-400 font-semibold">{d.high}°</p>
                <p className="text-xs text-sky-400">{d.low}°</p>
                <div className="mt-2 text-xs">
                  {d.rainProb > 0 && (
                    <p className="text-blue-400">{d.rainProb}%</p>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Precipitation bars */}
        <div className="mt-4">
          <ResponsiveContainer width="100%" height={80}>
            <BarChart data={dailyChartData} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
              <XAxis dataKey="day" tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
              <YAxis hide />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="rain" fill="#0ea5e9" opacity={0.7} radius={[3, 3, 0, 0]} name="rain" />
            </BarChart>
          </ResponsiveContainer>
          <p className="text-xs text-slate-600 text-center mt-1">Precipitation (mm)</p>
        </div>
      </div>
    </div>
  );
}
