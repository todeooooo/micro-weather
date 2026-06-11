'use client';
import type { MicroWeather } from '@/lib/types';
import { Droplets, Thermometer, Wind, CloudRain } from 'lucide-react';
import clsx from 'clsx';

interface RiskIndicatorsProps {
  weather: MicroWeather;
}

interface RiskGaugeProps {
  label: string;
  icon: React.ReactNode;
  value: number; // 0–100
  level: 'low' | 'medium' | 'high' | 'critical';
  detail: string;
  emoji: string;
}

function RiskGauge({ label, icon, value, level, detail, emoji }: RiskGaugeProps) {
  const colors = {
    low: { bar: 'bg-emerald-500', text: 'text-emerald-400', glow: 'shadow-emerald-500/30', label: 'Low Risk' },
    medium: { bar: 'bg-amber-500', text: 'text-amber-400', glow: 'shadow-amber-500/30', label: 'Moderate' },
    high: { bar: 'bg-orange-500', text: 'text-orange-400', glow: 'shadow-orange-500/30', label: 'High Risk' },
    critical: { bar: 'bg-red-500', text: 'text-red-400', glow: 'shadow-red-500/30', label: 'Critical!' },
  };

  const c = colors[level];

  return (
    <div className="card p-5">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <span className={clsx('p-1.5 rounded-lg bg-slate-700/50', c.text)}>{icon}</span>
          <span className="text-slate-300 font-medium text-sm">{label}</span>
        </div>
        <span className="text-xl">{emoji}</span>
      </div>

      {/* Progress bar */}
      <div className="h-2.5 bg-slate-700 rounded-full overflow-hidden mb-3">
        <div
          className={clsx('h-full rounded-full transition-all duration-700', c.bar, value > 70 && `shadow-sm ${c.glow}`)}
          style={{ width: `${Math.min(value, 100)}%` }}
        />
      </div>

      <div className="flex items-center justify-between">
        <span className={clsx('text-sm font-semibold', c.text)}>{c.label}</span>
        <span className="text-slate-500 text-xs">{detail}</span>
      </div>
    </div>
  );
}

export function RiskIndicators({ weather }: RiskIndicatorsProps) {
  const c = weather.current;

  // ── Flood Risk ─────────────────────────────────────────────────────
  const floodScore = Math.min(
    (c.precipitation_probability * 0.5) + (c.precipitation * 10) + (c.cloud_cover * 0.2),
    100,
  );
  const floodLevel: 'low' | 'medium' | 'high' | 'critical' =
    floodScore > 80 ? 'critical' : floodScore > 60 ? 'high' : floodScore > 35 ? 'medium' : 'low';

  // ── Drought Risk ──────────────────────────────────────────────────
  const droughtScore = Math.min(
    (weather.droughtDays / 10) * 100 +
    (c.precipitation_probability < 20 ? 20 : 0) +
    (c.temperature_2m > 32 ? 15 : 0),
    100,
  );
  const droughtLevel: 'low' | 'medium' | 'high' | 'critical' =
    droughtScore > 80 ? 'critical' : droughtScore > 55 ? 'high' : droughtScore > 30 ? 'medium' : 'low';

  // ── Heat Stress Index ──────────────────────────────────────────────
  // Simple heat index formula approximation
  const heatIndex = c.temperature_2m + (c.relative_humidity_2m / 100) * 5;
  const heatScore = Math.min(Math.max(((heatIndex - 25) / 20) * 100, 0), 100);
  const heatLevel: 'low' | 'medium' | 'high' | 'critical' =
    heatScore > 80 ? 'critical' : heatScore > 60 ? 'high' : heatScore > 35 ? 'medium' : 'low';

  // ── Fungal Disease Risk ───────────────────────────────────────────
  const fungalScore = Math.min(
    (c.relative_humidity_2m > 80 ? (c.relative_humidity_2m - 80) * 3 : 0) +
    (c.precipitation_probability * 0.3) +
    (c.temperature_2m > 20 && c.temperature_2m < 32 ? 20 : 0),
    100,
  );
  const fungalLevel: 'low' | 'medium' | 'high' | 'critical' =
    fungalScore > 80 ? 'critical' : fungalScore > 55 ? 'high' : fungalScore > 30 ? 'medium' : 'low';

  // ── Wind Damage Risk ──────────────────────────────────────────────
  const windScore = Math.min((c.wind_speed_10m / 80) * 100, 100);
  const windLevel: 'low' | 'medium' | 'high' | 'critical' =
    windScore > 75 ? 'critical' : windScore > 50 ? 'high' : windScore > 25 ? 'medium' : 'low';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
        <RiskGauge
          label="Flood Risk"
          icon={<CloudRain className="w-4 h-4" />}
          value={Math.round(floodScore)}
          level={floodLevel}
          detail={`${c.precipitation_probability}% rain prob`}
          emoji="🌊"
        />
        <RiskGauge
          label="Drought Risk"
          icon={<span className="text-sm">🏜️</span>}
          value={Math.round(droughtScore)}
          level={droughtLevel}
          detail={`${weather.droughtDays} dry days`}
          emoji="🌵"
        />
        <RiskGauge
          label="Heat Stress Index"
          icon={<Thermometer className="w-4 h-4" />}
          value={Math.round(heatScore)}
          level={heatLevel}
          detail={`${c.temperature_2m}°C / ${c.relative_humidity_2m}% RH`}
          emoji="🌡️"
        />
        <RiskGauge
          label="Fungal Disease Risk"
          icon={<Droplets className="w-4 h-4" />}
          value={Math.round(fungalScore)}
          level={fungalLevel}
          detail={`${c.relative_humidity_2m}% humidity`}
          emoji="🍄"
        />
        <RiskGauge
          label="Wind Damage Risk"
          icon={<Wind className="w-4 h-4" />}
          value={Math.round(windScore)}
          level={windLevel}
          detail={`${c.wind_speed_10m} km/h`}
          emoji="🌪️"
        />
      </div>
    </div>
  );
}
