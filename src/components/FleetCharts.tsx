import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CONNECTIVITY_HISTORY_24H, WEEKLY_ACTIVITY } from '../data/mockData';
import { TelemetryPoint } from '../types/device';

interface ThemeProps {
  isDark: boolean;
}

export function ConnectivityHistoryChart({ isDark }: ThemeProps) {
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#cbd5e1';

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={CONNECTIVITY_HISTORY_24H} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <defs>
            <linearGradient id="dtOnlineFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#10b981" stopOpacity={0.28} />
              <stop offset="95%" stopColor="#10b981" stopOpacity={0.02} />
            </linearGradient>
            <linearGradient id="dtWarningFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.24} />
              <stop offset="95%" stopColor="#f59e0b" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
          <XAxis
            dataKey="hour"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: tickColor, fontFamily: 'IBM Plex Mono, monospace' }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            allowDecimals={false}
            tick={{ fontSize: 11, fill: tickColor, fontFamily: 'IBM Plex Mono, monospace' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: tooltipBg,
              borderColor: tooltipBorder,
              borderRadius: '0.5rem',
              fontSize: '12px',
              color: isDark ? '#f1f5f9' : '#0f172a',
            }}
          />
          <Area
            type="monotone"
            dataKey="online"
            name="Online"
            stroke="#10b981"
            strokeWidth={2}
            fill="url(#dtOnlineFill)"
          />
          <Area
            type="monotone"
            dataKey="warnings"
            name="Warnings"
            stroke="#f59e0b"
            strokeWidth={1.8}
            fill="url(#dtWarningFill)"
          />
          <Line
            type="monotone"
            dataKey="offline"
            name="Offline"
            stroke="#ef4444"
            strokeWidth={1.8}
            dot={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DeviceActivityChart({ isDark }: ThemeProps) {
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#cbd5e1';

  return (
    <div className="h-64 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={WEEKLY_ACTIVITY} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barGap={4}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
          <XAxis
            dataKey="day"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: tickColor }}
          />
          <YAxis
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: tickColor, fontFamily: 'IBM Plex Mono, monospace' }}
          />
          <Tooltip
            cursor={{ fill: isDark ? 'rgba(59,130,246,0.08)' : 'rgba(59,130,246,0.06)' }}
            contentStyle={{
              backgroundColor: tooltipBg,
              borderColor: tooltipBorder,
              borderRadius: '0.5rem',
              fontSize: '12px',
              color: isDark ? '#f1f5f9' : '#0f172a',
            }}
          />
          <Bar dataKey="phones" name="Phone check-ins" fill="#3b82f6" radius={[4, 4, 0, 0]} maxBarSize={20} />
          <Bar dataKey="iot" name="IoT telemetry" fill="#10b981" radius={[4, 4, 0, 0]} maxBarSize={20} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

interface DeviceTelemetryChartProps {
  data: TelemetryPoint[];
  isDark: boolean;
  showTemp?: boolean;
}

export function DeviceTelemetryChart({ data, isDark, showTemp }: DeviceTelemetryChartProps) {
  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipBg = isDark ? '#0f172a' : '#ffffff';
  const tooltipBorder = isDark ? '#334155' : '#cbd5e1';

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 8, right: 12, left: -18, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
          <XAxis
            dataKey="time"
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: tickColor, fontFamily: 'IBM Plex Mono, monospace' }}
          />
          <YAxis
            domain={[0, 100]}
            axisLine={false}
            tickLine={false}
            tick={{ fontSize: 11, fill: tickColor, fontFamily: 'IBM Plex Mono, monospace' }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: tooltipBg,
              borderColor: tooltipBorder,
              borderRadius: '0.5rem',
              fontSize: '12px',
              color: isDark ? '#f1f5f9' : '#0f172a',
            }}
          />
          <Line
            type="monotone"
            dataKey="battery"
            name="Battery (%)"
            stroke="#3b82f6"
            strokeWidth={2.2}
            dot={{ r: 3 }}
            activeDot={{ r: 5 }}
          />
          <Line
            type="monotone"
            dataKey="signal"
            name="Signal (%)"
            stroke="#10b981"
            strokeWidth={2}
            dot={{ r: 2.5 }}
          />
          {showTemp && (
            <Line
              type="monotone"
              dataKey="tempC"
              name="Temp (°C)"
              stroke="#f59e0b"
              strokeWidth={2}
              dot={{ r: 2.5 }}
            />
          )}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
