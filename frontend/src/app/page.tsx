'use client';
import Link from 'next/link';
import { useAuth } from '@/lib/auth';
import {
  CloudRain, Thermometer, Wind, MapPin, Bell, Zap,
  ArrowRight, Shield, BarChart3, Layers
} from 'lucide-react';

const features = [
  {
    icon: <Layers className="w-6 h-6" />,
    title: 'Micro-Weather Engine',
    desc: 'IDW interpolation across 9 grid points gives you hyper-local weather for your exact farm location.',
    color: 'from-sky-500 to-cyan-400',
  },
  {
    icon: <Bell className="w-6 h-6" />,
    title: 'Smart Farming Alerts',
    desc: 'Rule-based engine checks for heat stress, heavy rain, fungus risk, drought, and wind damage every 10 minutes.',
    color: 'from-violet-500 to-purple-400',
  },
  {
    icon: <MapPin className="w-6 h-6" />,
    title: 'Interactive Farm Map',
    desc: 'Pin your farm locations on OpenStreetMap. Track multiple farms across different regions.',
    color: 'from-emerald-500 to-teal-400',
  },
  {
    icon: <BarChart3 className="w-6 h-6" />,
    title: '7-Day Forecast',
    desc: 'Hourly and daily forecasts with precipitation probability, UV index, and wind data.',
    color: 'from-orange-500 to-amber-400',
  },
  {
    icon: <Shield className="w-6 h-6" />,
    title: 'Risk Indicators',
    desc: 'Real-time flood risk, drought index, and heat stress indicators for actionable farming decisions.',
    color: 'from-red-500 to-rose-400',
  },
  {
    icon: <Zap className="w-6 h-6" />,
    title: 'Instant Notifications',
    desc: 'Email alerts via MailHog and web push notifications keep you informed anywhere.',
    color: 'from-yellow-500 to-amber-400',
  },
];

const stats = [
  { label: 'Grid Points per Farm', value: '9' },
  { label: 'Alert Check Interval', value: '10 min' },
  { label: 'Weather Cache TTL', value: '15 min' },
  { label: 'Forecast Days', value: '7' },
];

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-[#020817] overflow-x-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-slate-800/50 bg-[#020817]/80 backdrop-blur-xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center">
                <CloudRain className="w-4 h-4 text-white" />
              </div>
              <span className="font-bold text-white text-lg">MicroWeather</span>
            </div>
            <div className="flex items-center gap-3">
              {user ? (
                <Link href="/dashboard" className="btn-primary text-sm py-2 px-5">
                  Go to Dashboard
                </Link>
              ) : (
                <>
                  <Link href="/login" className="btn-secondary text-sm">
                    Sign In
                  </Link>
                  <Link href="/register" className="btn-primary text-sm py-2 px-5">
                    Get Started
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative pt-32 pb-20 px-4">
        {/* Background effects */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[600px] bg-gradient-to-b from-sky-500/10 via-indigo-500/5 to-transparent rounded-full blur-3xl" />
          <div className="absolute top-40 left-1/4 w-64 h-64 bg-violet-500/5 rounded-full blur-3xl" />
          <div className="absolute top-20 right-1/4 w-96 h-96 bg-cyan-500/5 rounded-full blur-3xl" />
        </div>

        <div className="relative max-w-5xl mx-auto text-center">
          {/* Badge */}
          <div className="inline-flex items-center gap-2 bg-sky-500/10 border border-sky-500/20 rounded-full px-4 py-1.5 mb-8">
            <div className="w-2 h-2 bg-sky-400 rounded-full animate-pulse" />
            <span className="text-sky-400 text-sm font-medium">100% Free & Open Source · No API Keys Required</span>
          </div>

          <h1 className="text-5xl sm:text-6xl lg:text-7xl font-extrabold text-white leading-tight mb-6">
            Hyper-Local Weather{' '}
            <span className="text-gradient">for Every Farm</span>
          </h1>

          <p className="text-xl text-slate-400 max-w-3xl mx-auto mb-10 leading-relaxed">
            Micro-weather interpolation using IDW across 9 grid points. Real-time farming
            alerts for heat stress, heavy rain, fungus risk, drought, and more.
            Powered by{' '}
            <span className="text-sky-400 font-medium">Open-Meteo</span> — completely free.
          </p>

          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link
              href={user ? '/dashboard' : '/register'}
              className="btn-primary text-base py-4 px-8 inline-flex items-center gap-2 group"
            >
              {user ? 'Open Dashboard' : 'Start Monitoring'}
              <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform" />
            </Link>
            <Link
              href="/login"
              className="btn-secondary text-base py-4 px-8 inline-flex items-center gap-2"
            >
              Demo: farmer@microweather.local / farmer123
            </Link>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-16 max-w-3xl mx-auto">
            {stats.map((s) => (
              <div key={s.label} className="card p-4 text-center">
                <div className="text-3xl font-bold text-gradient">{s.value}</div>
                <div className="text-xs text-slate-500 mt-1">{s.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Weather indicators preview */}
      <section className="py-12 px-4">
        <div className="max-w-5xl mx-auto">
          <div className="card p-6 flex flex-wrap justify-around gap-6">
            {[
              { icon: <Thermometer className="w-5 h-5 text-orange-400" />, label: 'Temperature', value: '32.4°C', sub: 'Heat stress zone' },
              { icon: <CloudRain className="w-5 h-5 text-sky-400" />, label: 'Rain Probability', value: '84%', sub: '⚠ Heavy rain alert' },
              { icon: <Wind className="w-5 h-5 text-teal-400" />, label: 'Wind Speed', value: '23 km/h', sub: 'Moderate winds' },
              { icon: <span className="text-xl">💧</span>, label: 'Humidity', value: '91%', sub: 'Fungus risk elevated' },
              { icon: <span className="text-xl">🏔️</span>, label: 'Elevation', value: '316 m', sub: 'Corrected temp: +2.1°C' },
              { icon: <span className="text-xl">📍</span>, label: 'Grid Points', value: '9/9', sub: 'IDW interpolated' },
            ].map((item) => (
              <div key={item.label} className="text-center group">
                <div className="flex items-center justify-center gap-2 mb-1">
                  {item.icon}
                  <span className="text-slate-400 text-sm">{item.label}</span>
                </div>
                <div className="text-2xl font-bold text-white">{item.value}</div>
                <div className="text-xs text-slate-500 mt-0.5">{item.sub}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="py-20 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-14">
            <h2 className="text-4xl font-bold text-white mb-4">
              Built for{' '}
              <span className="text-gradient">Precision Farming</span>
            </h2>
            <p className="text-slate-400 text-lg max-w-2xl mx-auto">
              Everything a modern farmer needs to make data-driven decisions about their crops.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((f) => (
              <div
                key={f.title}
                className="card p-6 hover:border-slate-600/80 hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group"
              >
                <div
                  className={`w-12 h-12 rounded-xl bg-gradient-to-br ${f.color} flex items-center justify-center text-white mb-4 group-hover:scale-110 transition-transform duration-200`}
                >
                  {f.icon}
                </div>
                <h3 className="text-white font-semibold text-lg mb-2">{f.title}</h3>
                <p className="text-slate-400 text-sm leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-20 px-4">
        <div className="max-w-3xl mx-auto text-center">
          <div className="card p-12 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-sky-500/10 via-indigo-500/5 to-transparent" />
            <div className="relative">
              <h2 className="text-4xl font-bold text-white mb-4">
                Start Protecting Your Crops Today
              </h2>
              <p className="text-slate-400 mb-8">
                Free, open-source, and runs locally. No cloud dependency, no API keys.
              </p>
              <Link href={user ? '/dashboard' : '/register'} className="btn-primary text-base py-4 px-10 inline-flex items-center gap-2">
                {user ? 'Open Dashboard' : 'Create Free Account'}
                <ArrowRight className="w-5 h-5" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-8 px-4 text-center text-slate-500 text-sm">
        <p>
          Micro Weather Alert System · Powered by{' '}
          <a href="https://open-meteo.com" className="text-sky-400 hover:text-sky-300">Open-Meteo</a>{' '}
          &amp;{' '}
          <a href="https://openstreetmap.org" className="text-sky-400 hover:text-sky-300">OpenStreetMap</a>
        </p>
      </footer>
    </div>
  );
}
