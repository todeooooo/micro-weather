'use client';
import type { AlertLog } from '@/lib/types';
import { SEVERITY_CONFIG } from '@/lib/types';
import { Bell, AlertTriangle, Flame, Droplets, Wind, CloudRain, Loader2 } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import clsx from 'clsx';

const RULE_ICONS: Record<string, React.ReactNode> = {
  heavy_rain: <CloudRain className="w-5 h-5" />,
  heat_stress: <Flame className="w-5 h-5" />,
  fungus_risk: <Droplets className="w-5 h-5" />,
  drought_warning: <span className="text-lg">🌵</span>,
  crop_damage_wind: <Wind className="w-5 h-5" />,
  frost_risk: <span className="text-lg">❄️</span>,
};

const RULE_LABELS: Record<string, string> = {
  heavy_rain: 'Heavy Rain Alert',
  heat_stress: 'Heat Stress Warning',
  fungus_risk: 'Fungal Disease Risk',
  drought_warning: 'Drought Warning',
  crop_damage_wind: 'Wind Crop Damage',
  frost_risk: 'Frost Risk',
};

interface AlertListProps {
  alerts: AlertLog[];
  loading?: boolean;
  compact?: boolean;
}

export function AlertList({ alerts, loading, compact = false }: AlertListProps) {
  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-slate-500">
        <Loader2 className="w-5 h-5 animate-spin mr-2" />
        Loading alerts...
      </div>
    );
  }

  if (alerts.length === 0) {
    return (
      <div className="text-center py-12">
        <div className="w-14 h-14 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center mx-auto mb-4">
          <Bell className="w-7 h-7 text-emerald-400" />
        </div>
        <h3 className="text-white font-semibold mb-1">All Clear!</h3>
        <p className="text-slate-400 text-sm">No farming alerts at this time. Your crops look safe.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {alerts.map((alert) => {
        const severity = SEVERITY_CONFIG[alert.severity] || SEVERITY_CONFIG.LOW;
        const icon = RULE_ICONS[alert.ruleName] || <AlertTriangle className="w-5 h-5" />;
        const label = RULE_LABELS[alert.ruleName] || alert.ruleName.replace(/_/g, ' ');

        return (
          <div
            key={alert.id}
            className={clsx(
              'card p-4 border-l-4 hover:border-l-4 transition-all duration-200',
              severity.border.replace('border-', 'border-l-'),
              !compact && 'hover:-translate-x-0.5',
            )}
          >
            <div className="flex items-start gap-3">
              {/* Icon */}
              <div className={clsx('p-2 rounded-lg flex-shrink-0', severity.bg)}>
                <span className={severity.color}>{icon}</span>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className={clsx('severity-badge', severity.bg, severity.color)}>
                    {severity.label}
                  </span>
                  <span className="text-white font-medium text-sm">{label}</span>
                  {alert.farm && !compact && (
                    <span className="text-slate-500 text-xs">
                      📍 {alert.farm.name}
                    </span>
                  )}
                </div>
                <p className="text-slate-400 text-sm mt-1.5 leading-relaxed">{alert.message}</p>
                <p className="text-slate-600 text-xs mt-2">
                  {formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true })}
                  {alert.notified && <span className="ml-2 text-emerald-500/70">✓ Notified</span>}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
