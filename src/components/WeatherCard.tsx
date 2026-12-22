import { CloudSun, CloudRain, AlertOctagon } from 'lucide-react';
import { fmtShort, type WeatherForecast } from '../lib/budgetEngine';

interface WeatherCardProps {
  weather: WeatherForecast;
}

export function WeatherCard({ weather }: WeatherCardProps) {
  const meta = {
    bonus: {
      Icon: CloudSun,
      tone: 'var(--success)',
      bg: 'rgba(48, 209, 88, 0.1)',
      border: 'rgba(48, 209, 88, 0.28)',
      title: 'Météo du cycle · Beau fixe',
    },
    crash: {
      Icon: CloudRain,
      tone: 'var(--warning)',
      bg: 'rgba(255, 184, 0, 0.1)',
      border: 'rgba(255, 184, 0, 0.3)',
      title: 'Météo du cycle · Alerte rythme',
    },
    critical: {
      Icon: AlertOctagon,
      tone: 'var(--danger)',
      bg: 'rgba(255, 69, 58, 0.1)',
      border: 'rgba(255, 69, 58, 0.32)',
      title: 'Météo du cycle · Plancher atteint',
    },
  }[weather.status];

  const Icon = meta.Icon;

  return (
    <div
      data-testid="weather-card"
      className="rounded-2xl border px-4 py-3 flex items-center gap-3"
      style={{
        background: meta.bg,
        borderColor: meta.border,
      }}
    >
      <div
        className="h-9 w-9 shrink-0 rounded-xl flex items-center justify-center"
        style={{ background: 'var(--surface)', color: meta.tone, border: '1px solid var(--border)' }}
      >
        <Icon size={18} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: meta.tone }}>
            {meta.title}
          </span>
          <span className="text-[10px] font-medium num shrink-0" style={{ color: 'var(--text-muted)' }}>
            {fmtShort(weather.dailyPace7)}/j (7j)
          </span>
        </div>
        <div className="text-xs font-semibold mt-0.5 leading-snug sensitive">
          {weather.message}
        </div>
      </div>
    </div>
  );
}
