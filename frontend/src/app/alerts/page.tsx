'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { alertsApi } from '@/lib/api';
import { Navbar } from '@/components/Navbar';
import { AlertList } from '@/components/AlertList';
import { Bell, RefreshCw, Loader2 } from 'lucide-react';

export default function AlertsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  const {
    data: alerts = [],
    isLoading,
    refetch,
    isFetching,
  } = useQuery({
    queryKey: ['alerts', 'all'],
    queryFn: () => alertsApi.getAll(100),
    enabled: !!user,
    refetchInterval: 3 * 60 * 1000, // refresh every 3 min
  });

  // Group by severity
  const criticalAlerts = alerts.filter((a: any) => a.severity === 'CRITICAL');
  const highAlerts = alerts.filter((a: any) => a.severity === 'HIGH');
  const otherAlerts = alerts.filter((a: any) => !['CRITICAL', 'HIGH'].includes(a.severity));

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-sky-400" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#020817]">
      <Navbar />
      <main className="pt-20 md:pt-24 pb-12 px-4 max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <Bell className="w-6 h-6 text-sky-400" />
              Farm Alerts
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              Rule-based alerts checked every 10 minutes · {alerts.length} total
            </p>
          </div>
          <button
            id="refresh-alerts"
            onClick={() => refetch()}
            className="btn-secondary flex items-center gap-2"
            disabled={isFetching}
          >
            <RefreshCw className={`w-4 h-4 ${isFetching ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>

        {/* Alert stats */}
        <div className="grid grid-cols-4 gap-4 mb-8">
          {[
            { label: 'Critical', count: criticalAlerts.length, color: 'text-red-400', bg: 'bg-red-500/10 border-red-500/20' },
            { label: 'High', count: highAlerts.length, color: 'text-orange-400', bg: 'bg-orange-500/10 border-orange-500/20' },
            { label: 'Medium', count: alerts.filter((a: any) => a.severity === 'MEDIUM').length, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500/20' },
            { label: 'Total', count: alerts.length, color: 'text-sky-400', bg: 'bg-sky-500/10 border-sky-500/20' },
          ].map((s) => (
            <div key={s.label} className={`card border p-4 text-center ${s.bg}`}>
              <div className={`text-3xl font-bold ${s.color}`}>{s.count}</div>
              <div className="text-xs text-slate-500 mt-1">{s.label}</div>
            </div>
          ))}
        </div>

        {/* Alert rules info */}
        <div className="card p-4 mb-6">
          <p className="text-slate-400 text-xs font-medium uppercase tracking-wide mb-3">Active Monitoring Rules</p>
          <div className="flex flex-wrap gap-2">
            {[
              { rule: '🌧️ Rain > 80%', label: 'Heavy Rain' },
              { rule: '🌡️ Temp > 35°C', label: 'Heat Stress' },
              { rule: '🍄 Humidity > 85% + Rain', label: 'Fungus Risk' },
              { rule: '🌵 No rain > 5 days', label: 'Drought' },
              { rule: '💨 Wind > 40 km/h', label: 'Wind Damage' },
              { rule: '❄️ Temp < 5°C', label: 'Frost Risk' },
            ].map((r) => (
              <div key={r.label} className="bg-slate-700/40 rounded-lg px-3 py-1.5 text-xs text-slate-300">
                <span className="text-slate-400">{r.rule}</span> → <span className="text-sky-400">{r.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Alert sections by severity */}
        {isLoading ? (
          <AlertList alerts={[]} loading />
        ) : alerts.length === 0 ? (
          <AlertList alerts={[]} />
        ) : (
          <div className="space-y-8">
            {criticalAlerts.length > 0 && (
              <div>
                <h2 className="text-red-400 font-semibold mb-3 flex items-center gap-2">
                  🚨 Critical Alerts ({criticalAlerts.length})
                </h2>
                <AlertList alerts={criticalAlerts} />
              </div>
            )}
            {highAlerts.length > 0 && (
              <div>
                <h2 className="text-orange-400 font-semibold mb-3 flex items-center gap-2">
                  ⚠️ High Priority ({highAlerts.length})
                </h2>
                <AlertList alerts={highAlerts} />
              </div>
            )}
            {otherAlerts.length > 0 && (
              <div>
                <h2 className="text-slate-300 font-semibold mb-3 flex items-center gap-2">
                  📋 Other Alerts ({otherAlerts.length})
                </h2>
                <AlertList alerts={otherAlerts} />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
