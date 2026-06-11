'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { farmsApi, weatherApi, alertsApi } from '@/lib/api';
import { Navbar } from '@/components/Navbar';
import { WeatherDashboard } from '@/components/WeatherDashboard';
import { RiskIndicators } from '@/components/RiskIndicators';
import { AlertList } from '@/components/AlertList';
import { FarmMap } from '@/components/FarmMap';
import type { Farm } from '@/lib/types';
import { MapPin, ChevronDown, CloudOff, Loader2 } from 'lucide-react';

export default function DashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);
  const [showFarmPicker, setShowFarmPicker] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  const { data: farms = [] } = useQuery({
    queryKey: ['farms'],
    queryFn: farmsApi.getAll,
    enabled: !!user,
  });

  // Auto-select first farm
  useEffect(() => {
    if (farms.length > 0 && !selectedFarm) {
      setSelectedFarm(farms[0]);
    }
  }, [farms, selectedFarm]);

  const {
    data: weather,
    isLoading: weatherLoading,
    isError: weatherError,
    refetch: refetchWeather,
    isFetching: weatherFetching,
  } = useQuery({
    queryKey: ['weather', selectedFarm?.id],
    queryFn: () => weatherApi.getForFarm(selectedFarm!.id),
    enabled: !!selectedFarm,
    staleTime: 15 * 60 * 1000,
  });

  const { data: alerts = [] } = useQuery({
    queryKey: ['alerts'],
    queryFn: () => alertsApi.getAll(10),
    enabled: !!user,
    refetchInterval: 5 * 60 * 1000,
  });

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
      <main className="pt-20 md:pt-24 pb-12 px-4 max-w-7xl mx-auto">
        {/* Farm Selector */}
        <div className="flex items-center gap-4 mb-6 flex-wrap">
          <div className="relative">
            <button
              id="farm-selector"
              onClick={() => setShowFarmPicker(!showFarmPicker)}
              className="flex items-center gap-2 bg-slate-800/60 border border-slate-700/50 rounded-xl px-4 py-2.5 hover:bg-slate-700/60 transition-all"
            >
              <MapPin className="w-4 h-4 text-sky-400" />
              <span className="text-white font-medium">
                {selectedFarm ? selectedFarm.name : 'Select Farm'}
              </span>
              <ChevronDown className="w-4 h-4 text-slate-400" />
            </button>

            {showFarmPicker && farms.length > 0 && (
              <div className="absolute left-0 top-12 w-64 card py-2 shadow-xl z-10">
                {farms.map((farm: Farm) => (
                  <button
                    key={farm.id}
                    onClick={() => { setSelectedFarm(farm); setShowFarmPicker(false); }}
                    className={`w-full text-left px-4 py-2.5 text-sm hover:bg-slate-700/40 transition-colors flex items-center gap-2 ${selectedFarm?.id === farm.id ? 'text-sky-400' : 'text-slate-300'}`}
                  >
                    <MapPin className="w-3.5 h-3.5 flex-shrink-0" />
                    <div>
                      <p className="font-medium">{farm.name}</p>
                      <p className="text-xs text-slate-500">{farm.lat.toFixed(4)}, {farm.lng.toFixed(4)}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>

          {farms.length === 0 && (
            <a href="/farms" className="text-sky-400 text-sm hover:text-sky-300">
              + Add your first farm
            </a>
          )}
        </div>

        {/* No farms state */}
        {farms.length === 0 && (
          <div className="card p-12 text-center">
            <div className="text-5xl mb-4">🌾</div>
            <h2 className="text-xl font-bold text-white mb-2">No Farms Yet</h2>
            <p className="text-slate-400 mb-6">Add your farm location to start monitoring weather.</p>
            <a href="/farms" className="btn-primary inline-flex items-center gap-2">
              <MapPin className="w-4 h-4" />
              Add Farm Location
            </a>
          </div>
        )}

        {/* Main dashboard grid */}
        {selectedFarm && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left col: Weather + Map */}
            <div className="lg:col-span-2 space-y-6">
              {/* Map */}
              <FarmMap
                farms={farms}
                selectedFarm={selectedFarm}
                onFarmClick={setSelectedFarm}
                height="280px"
              />

              {/* Weather */}
              {weatherLoading && (
                <div className="card p-12 text-center">
                  <Loader2 className="w-8 h-8 animate-spin text-sky-400 mx-auto mb-3" />
                  <p className="text-slate-400">Fetching micro-weather from 9 grid points...</p>
                  <p className="text-slate-500 text-sm mt-1">Applying IDW interpolation + elevation correction</p>
                </div>
              )}

              {weatherError && (
                <div className="card p-8 text-center">
                  <CloudOff className="w-10 h-10 text-slate-500 mx-auto mb-3" />
                  <p className="text-slate-400">Weather data unavailable</p>
                  <button onClick={() => refetchWeather()} className="btn-secondary mt-3">Retry</button>
                </div>
              )}

              {weather && (
                <WeatherDashboard
                  weather={weather}
                  farmName={selectedFarm.name}
                  onRefresh={() => {
                    queryClient.invalidateQueries({ queryKey: ['weather', selectedFarm.id] });
                    refetchWeather();
                  }}
                  isRefreshing={weatherFetching}
                />
              )}
            </div>

            {/* Right col: Risk indicators + Alerts */}
            <div className="space-y-6">
              {weather && (
                <div>
                  <h2 className="text-white font-semibold mb-4 flex items-center gap-2">
                    <span className="text-lg">⚠️</span>
                    Risk Indicators
                  </h2>
                  <RiskIndicators weather={weather} />
                </div>
              )}

              {/* Recent Alerts */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-white font-semibold flex items-center gap-2">
                    <span className="text-lg">🔔</span>
                    Recent Alerts
                  </h2>
                  <a href="/alerts" className="text-sky-400 text-xs hover:text-sky-300">View all →</a>
                </div>
                <AlertList alerts={alerts.slice(0, 4)} compact />
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
