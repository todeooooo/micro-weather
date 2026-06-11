'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/lib/auth';
import { farmsApi } from '@/lib/api';
import { Navbar } from '@/components/Navbar';
import { FarmMap } from '@/components/FarmMap';
import type { Farm } from '@/lib/types';
import {
  Plus, MapPin, Trash2, Loader2, X, Mountain
} from 'lucide-react';
import toast from 'react-hot-toast';
import { format } from 'date-fns';

export default function FarmsPage() {
  const { user, loading: authLoading } = useAuth();
  const router = useRouter();
  const queryClient = useQueryClient();

  const [addingMode, setAddingMode] = useState(false);
  const [pendingCoords, setPendingCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [farmName, setFarmName] = useState('');
  const [farmDesc, setFarmDesc] = useState('');
  const [selectedFarm, setSelectedFarm] = useState<Farm | null>(null);

  useEffect(() => {
    if (!authLoading && !user) router.push('/login');
  }, [user, authLoading, router]);

  const { data: farms = [], isLoading } = useQuery({
    queryKey: ['farms'],
    queryFn: farmsApi.getAll,
    enabled: !!user,
  });

  const createMutation = useMutation({
    mutationFn: farmsApi.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['farms'] });
      toast.success('Farm added successfully! 🌾');
      setShowForm(false);
      setPendingCoords(null);
      setAddingMode(false);
      setFarmName('');
      setFarmDesc('');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to add farm');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: farmsApi.delete,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['farms'] });
      queryClient.invalidateQueries({ queryKey: ['weather'] });
      toast.success('Farm deleted');
      setSelectedFarm(null);
    },
  });

  const handleMapClick = (lat: number, lng: number) => {
    setPendingCoords({ lat, lng });
    setShowForm(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingCoords || !farmName.trim()) return;
    createMutation.mutate({
      name: farmName,
      lat: pendingCoords.lat,
      lng: pendingCoords.lng,
      description: farmDesc,
    });
  };

  return (
    <div className="min-h-screen bg-[#020817]">
      <Navbar />
      <main className="pt-20 md:pt-24 pb-12 px-4 max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2">
              <MapPin className="w-6 h-6 text-sky-400" />
              My Farm Locations
            </h1>
            <p className="text-slate-400 text-sm mt-1">
              {farms.length} farm{farms.length !== 1 ? 's' : ''} registered
            </p>
          </div>
          <button
            id="add-farm-button"
            onClick={() => {
              setAddingMode(!addingMode);
              if (addingMode) { setPendingCoords(null); setShowForm(false); }
            }}
            className={addingMode ? 'btn-danger flex items-center gap-2' : 'btn-primary flex items-center gap-2'}
          >
            {addingMode ? (
              <><X className="w-4 h-4" /> Cancel</>
            ) : (
              <><Plus className="w-4 h-4" /> Add Farm</>
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Map */}
          <div className="lg:col-span-2">
            <FarmMap
              farms={farms}
              selectedFarm={selectedFarm}
              onFarmClick={setSelectedFarm}
              onAddFarm={handleMapClick}
              addingMode={addingMode}
              height="520px"
            />

            {/* Add Farm Form */}
            {showForm && pendingCoords && (
              <div className="card p-5 mt-4 animate-slide-up">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-white font-semibold">📍 New Farm Location</h3>
                  <button onClick={() => { setShowForm(false); setPendingCoords(null); }}
                    className="text-slate-500 hover:text-slate-300">
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="bg-slate-700/30 rounded-lg p-3 mb-4 text-sm text-slate-400 flex gap-4">
                  <span>Lat: <strong className="text-white">{pendingCoords.lat.toFixed(6)}</strong></span>
                  <span>Lng: <strong className="text-white">{pendingCoords.lng.toFixed(6)}</strong></span>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">Farm Name *</label>
                    <input
                      id="farm-name-input"
                      type="text"
                      value={farmName}
                      onChange={(e) => setFarmName(e.target.value)}
                      className="input-field"
                      placeholder="e.g. North Rice Paddy"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-slate-300 mb-1.5">Description (optional)</label>
                    <input
                      type="text"
                      value={farmDesc}
                      onChange={(e) => setFarmDesc(e.target.value)}
                      className="input-field"
                      placeholder="e.g. Main crop: Jasmine rice"
                    />
                  </div>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <Mountain className="w-3 h-3" />
                    Elevation will be fetched automatically from Open-Elevation
                  </p>
                  <button
                    id="save-farm-button"
                    type="submit"
                    disabled={createMutation.isPending}
                    className="btn-primary w-full flex items-center justify-center gap-2"
                  >
                    {createMutation.isPending ? (
                      <><Loader2 className="w-4 h-4 animate-spin" /> Saving farm...</>
                    ) : (
                      <><Plus className="w-4 h-4" /> Save Farm Location</>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>

          {/* Farm List */}
          <div>
            <h2 className="text-white font-semibold mb-4">Registered Farms</h2>

            {isLoading && (
              <div className="flex items-center gap-2 text-slate-400 py-8">
                <Loader2 className="w-4 h-4 animate-spin" /> Loading farms...
              </div>
            )}

            {!isLoading && farms.length === 0 && (
              <div className="card p-8 text-center">
                <div className="text-4xl mb-3">🌾</div>
                <p className="text-slate-400 text-sm">
                  No farms yet. Click &quot;Add Farm&quot; then click on the map to pin your farm.
                </p>
              </div>
            )}

            <div className="space-y-3">
              {farms.map((farm: Farm) => (
                <div
                  key={farm.id}
                  className={`card p-4 cursor-pointer transition-all duration-200 ${
                    selectedFarm?.id === farm.id
                      ? 'border-sky-500/50 bg-sky-500/5'
                      : 'hover:border-slate-600/80 hover:-translate-y-0.5'
                  }`}
                  onClick={() => setSelectedFarm(farm)}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1 min-w-0">
                      <div className={`p-2 rounded-lg flex-shrink-0 ${selectedFarm?.id === farm.id ? 'bg-sky-500/20' : 'bg-slate-700/50'}`}>
                        <MapPin className={`w-4 h-4 ${selectedFarm?.id === farm.id ? 'text-sky-400' : 'text-slate-400'}`} />
                      </div>
                      <div className="min-w-0">
                        <p className="text-white font-medium truncate">{farm.name}</p>
                        <p className="text-slate-500 text-xs mt-0.5">
                          {farm.lat.toFixed(4)}, {farm.lng.toFixed(4)}
                        </p>
                        {farm.elevation && (
                          <p className="text-slate-500 text-xs flex items-center gap-1 mt-0.5">
                            <Mountain className="w-3 h-3" /> {farm.elevation}m
                          </p>
                        )}
                        {farm.description && (
                          <p className="text-slate-500 text-xs mt-1 truncate">{farm.description}</p>
                        )}
                        <p className="text-slate-600 text-xs mt-1">
                          Added {format(new Date(farm.createdAt), 'MMM d, yyyy')}
                        </p>
                      </div>
                    </div>

                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Delete "${farm.name}"?`)) deleteMutation.mutate(farm.id);
                      }}
                      className="p-1.5 text-slate-600 hover:text-red-400 hover:bg-red-500/10 rounded-lg transition-colors flex-shrink-0"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* View Weather Link */}
            {selectedFarm && (
              <a
                href="/dashboard"
                className="btn-primary w-full flex items-center justify-center gap-2 mt-4 text-sm"
              >
                View Weather for {selectedFarm.name}
              </a>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
