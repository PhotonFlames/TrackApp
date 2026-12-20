import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Line,
  ComposedChart,
} from 'recharts';
import { Download, FileJson } from 'lucide-react';
import {
  CONNECTIVITY_HISTORY_24H,
  getSubtypeLabel,
  MONTHLY_UPTIME_TREND,
  WEEKLY_ACTIVITY,
} from '../data/mockData';
import { AlertItem, Device } from '../types/device';

interface ReportsViewProps {
  devices: Device[];
  alerts: AlertItem[];
  isDark: boolean;
}

type RangeKey = '24h' | '7d' | '30d';

export function ReportsView({ devices, alerts, isDark }: ReportsViewProps) {
  const [range, setRange] = useState<RangeKey>('7d');

  const gridColor = isDark ? '#1e293b' : '#e2e8f0';
  const tickColor = isDark ? '#94a3b8' : '#64748b';
  const tooltipStyle = {
    backgroundColor: isDark ? '#0f172a' : '#ffffff',
    borderColor: isDark ? '#334155' : '#cbd5e1',
    borderRadius: '0.5rem',
    fontSize: '12px',
    color: isDark ? '#f1f5f9' : '#0f172a',
  };

  const stats = useMemo(() => {
    const avgBattery = devices.length
      ? Math.round(devices.reduce((acc, d) => acc + d.battery, 0) / devices.length)
      : 0;
    const onlineDevices = devices.filter((d) => d.status !== 'offline');
    const avgSignal = onlineDevices.length
      ? Math.round(onlineDevices.reduce((acc, d) => acc + d.signalStrength, 0) / onlineDevices.length)
      : 0;
    const onlinePct = devices.length ? ((onlineDevices.length / devices.length) * 100).toFixed(1) : '0.0';
    const resolvedAlerts = alerts.filter((a) => a.acknowledged).length;
    const resolutionPct = alerts.length ? Math.round((resolvedAlerts / alerts.length) * 100) : 100;
    return { avgBattery, avgSignal, onlinePct, resolutionPct };
  }, [devices, alerts]);

  const batteryBuckets = useMemo(() => {
    const buckets = [
      { label: '0–20%', count: 0, fill: '#ef4444' },
      { label: '21–50%', count: 0, fill: '#f59e0b' },
      { label: '51–80%', count: 0, fill: '#3b82f6' },
      { label: '81–100%', count: 0, fill: '#10b981' },
    ];
    devices.forEach((d) => {
      if (d.battery <= 20) buckets[0].count++;
      else if (d.battery <= 50) buckets[1].count++;
      else if (d.battery <= 80) buckets[2].count++;
      else buckets[3].count++;
    });
    return buckets;
  }, [devices]);

  const categoryBreakdown = useMemo(() => {
    const counts = new Map<string, number>();
    devices.forEach((d) => {
      const label = getSubtypeLabel(d.subtype);
      counts.set(label, (counts.get(label) ?? 0) + 1);
    });
    const colors = ['#3b82f6', '#10b981', '#0ea5e9', '#f59e0b', '#8b5cf6', '#64748b'];
    return Array.from(counts.entries()).map(([name, value], i) => ({
      name,
      value,
      color: colors[i % colors.length],
    }));
  }, [devices]);

  const handleExportCsv = () => {
    const headers = [
      'Device ID',
      'Name',
      'Model',
      'Type',
      'Status',
      'Battery %',
      'Signal %',
      'Network',
      'Owner',
      'Zone',
      'Location',
      'Latitude',
      'Longitude',
      'Consent Verified',
      'Last Seen',
    ];
    const rows = devices.map((d) => [
      d.id,
      `"${d.name.replace(/"/g, '""')}"`,
      `"${d.model.replace(/"/g, '""')}"`,
      getSubtypeLabel(d.subtype),
      d.status,
      d.battery,
      d.signalStrength,
      d.networkType,
      `"${d.ownerName.replace(/"/g, '""')}"`,
      `"${d.zone.replace(/"/g, '""')}"`,
      `"${d.lastLocationName.replace(/"/g, '""')}"`,
      d.coords.lat,
      d.coords.lng,
      d.consentVerified ? 'Yes' : 'No',
      d.lastSeen,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devicetrack-report-${range}-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportJson = () => {
    const payload = {
      generatedAt: new Date().toISOString(),
      range,
      summary: stats,
      devices,
      alerts,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devicetrack-report-${range}-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Reports & analytics
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Fleet availability, battery distribution, signal quality, and downloadable audit exports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-[#0C1425] p-0.5 border border-slate-200 dark:border-slate-800">
            {([
              { id: '24h', label: '24 Hours' },
              { id: '7d', label: '7 Days' },
              { id: '30d', label: '30 Days' },
            ] as const).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setRange(item.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  range === item.id
                    ? 'bg-white dark:bg-[#172542] text-blue-600 dark:text-blue-400 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#16233E] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileJson className="h-3.5 w-3.5" />
            <span>JSON report</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Fleet availability</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
            {stats.onlinePct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Online & reporting</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Average battery</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {stats.avgBattery}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Across {devices.length} devices</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Mean signal strength</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
            {stats.avgSignal}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Active connected nodes</div>
        </div>
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5">
          <div className="text-xs text-slate-500 dark:text-slate-400">Alert resolution</div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {stats.resolutionPct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">Acknowledged events</div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              {range === '24h' && 'Hourly ping volume'}
              {range === '7d' && 'Weekly check-in volume'}
              {range === '30d' && 'Monthly uptime & alerts'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Aggregated telemetry frequency for the selected reporting window
            </p>
          </div>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              {range === '24h' ? (
                <BarChart data={CONNECTIVITY_HISTORY_24H} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: tickColor }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: tickColor }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="pings" name="Check-in pings" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : range === '7d' ? (
                <BarChart data={WEEKLY_ACTIVITY} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: tickColor }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: tickColor }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar dataKey="phones" name="Phones" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="iot" name="IoT devices" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              ) : (
                <ComposedChart data={MONTHLY_UPTIME_TREND} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                  <XAxis dataKey="period" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: tickColor }} />
                  <YAxis yAxisId="left" domain={[95, 100]} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: tickColor }} />
                  <YAxis yAxisId="right" orientation="right" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: tickColor }} />
                  <Tooltip contentStyle={tooltipStyle} />
                  <Bar yAxisId="right" dataKey="alerts" name="Alerts logged" fill="#f59e0b" radius={[4, 4, 0, 0]} maxBarSize={36} />
                  <Line yAxisId="left" type="monotone" dataKey="uptime" name="Uptime %" stroke="#10b981" strokeWidth={2.5} />
                </ComposedChart>
              )}
            </ResponsiveContainer>
          </div>
        </div>

        <div className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Fleet composition
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Registered hardware breakdown by device subtype
            </p>
          </div>
          <div className="h-52 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryBreakdown}
                  dataKey="value"
                  nameKey="name"
                  innerRadius={52}
                  outerRadius={82}
                  paddingAngle={3}
                >
                  {categoryBreakdown.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip contentStyle={tooltipStyle} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 text-xs">
            {categoryBreakdown.map((entry) => (
              <div key={entry.name} className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300 truncate">
                  <span className="h-2 w-2 rounded-full shrink-0" style={{ backgroundColor: entry.color }} />
                  <span className="truncate">{entry.name}</span>
                </span>
                <span className="font-mono text-slate-900 dark:text-slate-100 tabular-nums">{entry.value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="xl:col-span-12 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5">
          <div className="mb-4">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Battery charge distribution
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Current charge level buckets across all registered phones and IoT nodes
            </p>
          </div>
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={batteryBuckets} margin={{ top: 8, right: 16, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke={gridColor} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: tickColor }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: tickColor }} />
                <Tooltip contentStyle={tooltipStyle} />
                <Bar dataKey="count" name="Devices" radius={[6, 6, 0, 0]} maxBarSize={64}>
                  {batteryBuckets.map((b) => (
                    <Cell key={b.label} fill={b.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
