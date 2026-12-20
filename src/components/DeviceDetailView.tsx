import { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  BatteryCharging,
  CheckCircle2,
  Clock,
  FileJson,
  Gauge,
  MapPin,
  Pause,
  PauseCircle,
  Pencil,
  Play,
  PlayCircle,
  Radio,
  ShieldCheck,
  Signal,
  Thermometer,
  Trash2,
} from 'lucide-react';
import {
  distanceMeters,
  formatClockTime,
  formatRelativeTime,
  getSubtypeLabel,
  xyToLatLng,
} from '../data/mockData';
import { AlertItem, Device, DeviceStatus, GeofenceZone } from '../types/device';
import { DeviceMap } from './DeviceMap';
import { DeviceTelemetryChart } from './FleetCharts';
import { BatteryReadout, StatusIndicator } from './StatusIndicator';

type DetailTab = 'overview' | 'history' | 'telemetry' | 'alerts' | 'specs';

interface DeviceDetailViewProps {
  device: Device;
  alerts: AlertItem[];
  geofences: GeofenceZone[];
  isDark: boolean;
  onBack: () => void;
  onEdit: (device: Device) => void;
  onRemove: (device: Device) => void;
  onPingDevice: (deviceId: string) => void;
  onToggleSharing: (deviceId: string) => void;
  onChangeStatus: (deviceId: string, status: DeviceStatus) => void;
  onAcknowledgeAlert: (alertId: string) => void;
  onOpenOnMap: (deviceId: string) => void;
}

export function DeviceDetailView({
  device,
  alerts,
  geofences,
  isDark,
  onBack,
  onEdit,
  onRemove,
  onPingDevice,
  onToggleSharing,
  onChangeStatus,
  onAcknowledgeAlert,
  onOpenOnMap,
}: DeviceDetailViewProps) {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [pingFeedback, setPingFeedback] = useState(false);

  // Route playback state for Location History tab
  const maxStep = Math.max(0, device.locationHistory.length - 1);
  const [playbackIdx, setPlaybackIdx] = useState(maxStep);
  const [isPlaying, setIsPlaying] = useState(false);

  useEffect(() => {
    setPlaybackIdx(Math.max(0, device.locationHistory.length - 1));
    setIsPlaying(false);
  }, [device.id, device.locationHistory.length]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setPlaybackIdx((prev) => {
        if (prev >= maxStep) {
          setIsPlaying(false);
          return maxStep;
        }
        return prev + 1;
      });
    }, 1100);
    return () => window.clearInterval(timer);
  }, [isPlaying, maxStep]);

  const deviceAlerts = useMemo(
    () => alerts.filter((a) => a.deviceId === device.id),
    [alerts, device.id]
  );

  const nearbyZones = useMemo(() => {
    return geofences
      .filter((z) => z.enabled)
      .map((z) => {
        const dist = distanceMeters(xyToLatLng(z.x, z.y), device.coords);
        return { zone: z, dist, inside: dist <= z.radiusM + 450 };
      })
      .sort((a, b) => a.dist - b.dist);
  }, [geofences, device.coords]);

  const handlePing = () => {
    onPingDevice(device.id);
    setPingFeedback(true);
    window.setTimeout(() => setPingFeedback(false), 1800);
  };

  const handleExportDevice = () => {
    const blob = new Blob([JSON.stringify({ exportedAt: new Date().toISOString(), device, alerts: deviceAlerts }, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${device.id.toLowerCase()}-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Device snapshot moved to playback waypoint when scrubbing history tab
  const playbackDevice: Device = useMemo(() => {
    const pt = device.locationHistory[playbackIdx];
    if (!pt || activeTab !== 'history') return device;
    return {
      ...device,
      coords: { x: pt.x, y: pt.y, lat: pt.lat, lng: pt.lng },
      lastLocationName: pt.label,
      speedKmh: pt.speedKmh ?? 0,
      lastSeen: pt.timestamp,
      locationHistory: device.locationHistory.slice(0, playbackIdx + 1),
    };
  }, [device, playbackIdx, activeTab]);

  const telemetryStats = useMemo(() => {
    const pts = device.telemetryHistory;
    if (!pts.length) return { minBat: device.battery, avgSig: device.signalStrength, avgUptime: 99 };
    const minBat = Math.min(...pts.map((p) => p.battery));
    const avgSig = Math.round(pts.reduce((a, p) => a + p.signal, 0) / pts.length);
    const avgUptime = Math.round(pts.reduce((a, p) => a + p.uptimePct, 0) / pts.length);
    return { minBat, avgSig, avgUptime };
  }, [device]);

  const tabs: Array<{ id: DetailTab; label: string; count?: number }> = [
    { id: 'overview', label: 'Overview' },
    { id: 'history', label: 'Location History', count: device.locationHistory.length },
    { id: 'telemetry', label: 'Telemetry' },
    { id: 'alerts', label: 'Alerts', count: deviceAlerts.filter((a) => !a.acknowledged).length },
    { id: 'specs', label: 'Specs & Consent' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to inventory</span>
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
              {device.name}
            </h1>
            <StatusIndicator status={device.status} />
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
            <span className="font-mono">{device.id}</span>
            <span aria-hidden="true">·</span>
            <span>{device.model}</span>
            <span aria-hidden="true">·</span>
            <span>{getSubtypeLabel(device.subtype)}</span>
            <span aria-hidden="true">·</span>
            <span>Assigned to {device.ownerName}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePing}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-2 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Radio className="h-3.5 w-3.5" />
            <span>{pingFeedback ? 'Ping acknowledged' : 'Refresh location'}</span>
          </button>
          <button
            type="button"
            onClick={() => onToggleSharing(device.id)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#16233E] transition-colors cursor-pointer whitespace-nowrap"
          >
            {device.sharingPaused ? (
              <>
                <PlayCircle className="h-3.5 w-3.5 text-emerald-500" />
                <span>Resume sharing</span>
              </>
            ) : (
              <>
                <PauseCircle className="h-3.5 w-3.5 text-amber-500" />
                <span>Pause sharing</span>
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleExportDevice}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#16233E] transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileJson className="h-3.5 w-3.5" />
            <span>Export</span>
          </button>
          <button
            type="button"
            onClick={() => onEdit(device)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#16233E] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Pencil className="h-3.5 w-3.5" />
            <span>Edit</span>
          </button>
          <button
            type="button"
            onClick={() => onRemove(device)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 dark:border-red-500/30 px-3 py-2 text-xs font-medium text-red-700 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Remove</span>
          </button>
        </div>
      </div>

      {device.sharingPaused && (
        <div className="rounded-xl border border-amber-200 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-300">
          Location sharing is currently paused for this device. Resume sharing to receive position updates.
        </div>
      )}

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Battery charge</span>
            <BatteryCharging className="h-4 w-4 text-blue-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {device.battery}%
          </div>
          <div className="mt-2">
            <BatteryReadout level={device.battery} />
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Signal strength</span>
            <Signal className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {device.signalStrength}%
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {device.networkType} network
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>Last check-in</span>
            <Clock className="h-4 w-4 text-slate-400" />
          </div>
          <div className="mt-2 font-mono text-xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {formatRelativeTime(device.lastSeen)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
            {formatClockTime(device.lastSeen)} · ±{device.accuracyMeters}m
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{device.temperatureC !== undefined ? 'Temperature' : 'Current speed'}</span>
            {device.temperatureC !== undefined ? (
              <Thermometer className="h-4 w-4 text-amber-500" />
            ) : (
              <Gauge className="h-4 w-4 text-blue-500" />
            )}
          </div>
          <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
            {device.temperatureC !== undefined
              ? `${device.temperatureC.toFixed(1)}°C`
              : `${device.speedKmh ?? 0} km/h`}
          </div>
          <div className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
            {device.humidityPct !== undefined
              ? `Humidity ${device.humidityPct}%`
              : device.speedKmh && device.speedKmh > 0
              ? 'In transit'
              : 'Stationary'}
          </div>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="border-b border-slate-200 dark:border-slate-800 flex items-center gap-1 overflow-x-auto">
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'border-blue-600 text-blue-600 dark:text-blue-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'overview' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-stretch">
          <div className="xl:col-span-7 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  Live position & route
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {device.lastLocationName} · {device.coords.lat.toFixed(5)}, {device.coords.lng.toFixed(5)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => onOpenOnMap(device.id)}
                className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline cursor-pointer whitespace-nowrap"
              >
                Open full map
              </button>
            </div>
            <DeviceMap
              devices={[device]}
              geofences={geofences}
              isDark={isDark}
              heightClass="h-[340px]"
              singleDeviceMode
              showControls={false}
            />
          </div>

          <div className="xl:col-span-5 flex flex-col gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                  State controls
                </h2>
                <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-[#080F1E] p-0.5 border border-slate-200/80 dark:border-slate-800">
                  {(['online', 'warning', 'offline'] as const).map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => onChangeStatus(device.id, s)}
                      className={`px-2.5 py-1 text-[11px] font-medium rounded-md capitalize transition-colors cursor-pointer ${
                        device.status === s
                          ? 'bg-white dark:bg-[#172542] text-slate-900 dark:text-slate-100 shadow-sm'
                          : 'text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Manually override connectivity status to verify downstream alert indicators and reporting behavior.
              </p>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5 flex-1">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-3">
                Geofence proximity
              </h2>
              {nearbyZones.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">No active geofences configured.</p>
              ) : (
                <ul className="divide-y divide-slate-100 dark:divide-slate-800/80 text-xs">
                  {nearbyZones.slice(0, 4).map(({ zone, dist, inside }) => (
                    <li key={zone.id} className="py-2.5 flex items-center justify-between gap-3">
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                        {zone.name}
                      </span>
                      <span
                        className={`font-mono tabular-nums shrink-0 ${
                          inside ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-slate-500 dark:text-slate-400'
                        }`}
                      >
                        {inside ? 'Inside zone' : `${(dist / 1000).toFixed(1)} km away`}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4 flex flex-col sm:flex-row sm:items-center gap-4">
            <button
              type="button"
              onClick={() => {
                if (playbackIdx >= maxStep) setPlaybackIdx(0);
                setIsPlaying((p) => !p);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-medium text-white cursor-pointer shrink-0 whitespace-nowrap"
            >
              {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              <span>{isPlaying ? 'Pause playback' : 'Replay route'}</span>
            </button>

            <div className="flex-1 min-w-0 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                  {playbackDevice.lastLocationName}
                </span>
                <span className="font-mono tabular-nums shrink-0 ml-2">
                  Stop {playbackIdx + 1} / {device.locationHistory.length}
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={maxStep}
                value={playbackIdx}
                onChange={(e) => {
                  setIsPlaying(false);
                  setPlaybackIdx(Number(e.target.value));
                }}
                aria-label="Route playback timeline"
                className="w-full accent-blue-600"
              />
            </div>
          </div>

          <DeviceMap
            devices={[playbackDevice]}
            geofences={geofences}
            isDark={isDark}
            heightClass="h-[340px]"
            singleDeviceMode
            showControls={false}
          />

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[520px]">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#091121]/80 text-xs font-medium text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 pl-5 pr-3">Checkpoint</th>
                    <th className="py-2.5 px-3">Coordinates</th>
                    <th className="py-2.5 px-3 text-right">Speed</th>
                    <th className="py-2.5 pl-3 pr-5 text-right">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
                  {device.locationHistory.map((pt, idx) => {
                    const isCurrent = idx === playbackIdx;
                    return (
                      <tr
                        key={`${device.id}-hist-${idx}`}
                        onClick={() => {
                          setIsPlaying(false);
                          setPlaybackIdx(idx);
                        }}
                        className={`cursor-pointer transition-colors ${
                          isCurrent
                            ? 'bg-blue-50 dark:bg-blue-500/15'
                            : 'hover:bg-slate-50 dark:hover:bg-[#111D35]/60'
                        }`}
                      >
                        <td className="py-3 pl-5 pr-3">
                          <div className="flex items-center gap-2">
                            <MapPin className={`h-3.5 w-3.5 shrink-0 ${isCurrent ? 'text-blue-500' : 'text-slate-400'}`} />
                            <span className="text-slate-900 dark:text-slate-100 font-medium text-xs">
                              {pt.label}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-3 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                          {pt.lat.toFixed(5)}, {pt.lng.toFixed(5)}
                        </td>
                        <td className="py-3 px-3 text-right font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums">
                          {pt.speedKmh ?? 0} km/h
                        </td>
                        <td className="py-3 pl-3 pr-5 text-right font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                          {formatClockTime(pt.timestamp)} · {formatRelativeTime(pt.timestamp)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'telemetry' && (
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Lowest recorded battery</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                {telemetryStats.minBat}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Average signal quality</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                {telemetryStats.avgSig}%
              </div>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4">
              <div className="text-xs text-slate-500 dark:text-slate-400">Period uptime</div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-blue-600 dark:text-blue-400 tabular-nums">
                {telemetryStats.avgUptime}%
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-6">
            <div className="mb-4">
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Telemetry diagnostics curve
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Battery charge, signal strength{device.temperatureC !== undefined ? ', and ambient temperature' : ''}
              </p>
            </div>
            <DeviceTelemetryChart
              data={device.telemetryHistory}
              isDark={isDark}
              showTemp={device.temperatureC !== undefined}
            />
          </div>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
          {deviceAlerts.length === 0 ? (
            <div className="py-12 px-6 text-center">
              <CheckCircle2 className="h-6 w-6 text-emerald-500 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">No alerts for this device</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Operating within all configured thresholds.
              </p>
            </div>
          ) : (
            deviceAlerts.map((alert) => (
              <div key={alert.id} className="px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      {alert.title}
                    </span>
                    <span
                      className={`text-xs font-medium capitalize ${
                        alert.severity === 'critical'
                          ? 'text-red-600 dark:text-red-400'
                          : alert.severity === 'warning'
                          ? 'text-amber-600 dark:text-amber-400'
                          : 'text-blue-600 dark:text-blue-400'
                      }`}
                    >
                      · {alert.severity}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{alert.description}</p>
                  <p className="text-[11px] font-mono text-slate-400 mt-1 tabular-nums">
                    {formatRelativeTime(alert.timestamp)} {alert.acknowledged ? '· Acknowledged' : '· Active'}
                  </p>
                </div>
                {!alert.acknowledged && (
                  <button
                    type="button"
                    onClick={() => onAcknowledgeAlert(alert.id)}
                    className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-medium text-white cursor-pointer whitespace-nowrap self-start sm:self-center"
                  >
                    Acknowledge
                  </button>
                )}
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'specs' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-6 max-w-3xl">
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-4">
            Hardware specifications & consent record
          </h2>
          <dl className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Device ID</dt>
              <dd className="font-mono text-xs text-slate-900 dark:text-slate-100">{device.id}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Serial number</dt>
              <dd className="font-mono text-xs text-slate-900 dark:text-slate-100">{device.serialNumber}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Model</dt>
              <dd className="text-xs text-slate-900 dark:text-slate-100">{device.model}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">OS / Firmware</dt>
              <dd className="text-xs text-slate-900 dark:text-slate-100">{device.osVersion}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Connectivity</dt>
              <dd className="text-xs text-slate-900 dark:text-slate-100">{device.networkType}</dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Assigned owner</dt>
              <dd className="text-xs text-slate-900 dark:text-slate-100">
                {device.ownerName} · {device.ownerRole}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Geofence radius</dt>
              <dd className="font-mono text-xs text-slate-900 dark:text-slate-100 tabular-nums">
                {device.geofenceRadiusM ?? 400}m around {device.zone}
              </dd>
            </div>
            <div className="py-3 flex items-center justify-between gap-4">
              <dt className="text-slate-500 dark:text-slate-400">Consent verification</dt>
              <dd className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Verified ({device.consentDate})</span>
              </dd>
            </div>
          </dl>
          {device.notes && (
            <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-800">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 mb-1">Operator notes</div>
              <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed">{device.notes}</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
