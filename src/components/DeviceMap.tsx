import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Car,
  Cpu,
  Crosshair,
  Home,
  Layers,
  LocateFixed,
  MapPin,
  Maximize2,
  Minimize2,
  Minus,
  Navigation,
  Plus,
  Radar,
  Route,
  Search,
  Smartphone,
  Thermometer,
  X,
} from 'lucide-react';
import { formatClockTime, formatRelativeTime, getSubtypeLabel, MAP_HEIGHT, MAP_WIDTH } from '../data/mockData';
import { Device, DeviceCategory, DeviceStatus, GeofenceZone } from '../types/device';
import { BatteryReadout, StatusIndicator } from './StatusIndicator';

interface DeviceMapProps {
  devices: Device[];
  geofences?: GeofenceZone[];
  isDark: boolean;
  heightClass?: string;
  initialSelectedId?: string | null;
  showControls?: boolean;
  singleDeviceMode?: boolean;
  onSelectDevice?: (device: Device) => void;
  onOpenDetails?: (deviceId: string) => void;
  liveSimulation?: boolean;
  onToggleSimulation?: () => void;
}

const DISTRICTS = [
  { name: 'Westlands', x: 300, y: 185 },
  { name: 'Parklands', x: 468, y: 192 },
  { name: 'Roysambu', x: 642, y: 118 },
  { name: 'Lavington', x: 182, y: 266 },
  { name: 'Kilimani', x: 268, y: 368 },
  { name: 'CBD', x: 472, y: 276 },
  { name: 'Upper Hill', x: 404, y: 392 },
  { name: 'Eastleigh', x: 702, y: 242 },
  { name: 'Industrial Area', x: 580, y: 342 },
  { name: 'Karen', x: 145, y: 506 },
  { name: 'South C', x: 538, y: 468 },
  { name: 'Airport East', x: 818, y: 462 },
];

function getStatusColor(status: DeviceStatus) {
  if (status === 'online') return '#10b981';
  if (status === 'warning') return '#f59e0b';
  return '#ef4444';
}

function renderSubtypeIcon(subtype: Device['subtype'], className = 'h-3.5 w-3.5') {
  switch (subtype) {
    case 'smartphone':
      return <Smartphone className={className} />;
    case 'gps_tracker':
      return <Navigation className={className} />;
    case 'vehicle_sensor':
      return <Car className={className} />;
    case 'home_sensor':
      return <Home className={className} />;
    case 'temp_sensor':
      return <Thermometer className={className} />;
    default:
      return <Cpu className={className} />;
  }
}

export function DeviceMap({
  devices,
  geofences = [],
  isDark,
  heightClass = 'h-[540px]',
  initialSelectedId = null,
  showControls = true,
  singleDeviceMode = false,
  onSelectDevice,
  onOpenDetails,
  liveSimulation,
  onToggleSimulation,
}: DeviceMapProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | DeviceCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DeviceStatus>('all');
  const [selectedId, setSelectedId] = useState<string | null>(initialSelectedId);
  const [showHistory, setShowHistory] = useState(true);
  const [showGeofences, setShowGeofences] = useState(true);
  const [mapStyle, setMapStyle] = useState<'standard' | 'minimal' | 'topo'>('standard');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Camera transform state (zoom & pan in SVG units)
  const [zoom, setZoom] = useState(singleDeviceMode ? 1.55 : 1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId]);

  const filteredDevices = useMemo(() => {
    if (singleDeviceMode) return devices;
    return devices.filter((d) => {
      if (typeFilter !== 'all' && d.category !== typeFilter) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          d.name.toLowerCase().includes(q) ||
          d.id.toLowerCase().includes(q) ||
          d.model.toLowerCase().includes(q) ||
          d.zone.toLowerCase().includes(q) ||
          d.lastLocationName.toLowerCase().includes(q) ||
          d.ownerName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [devices, typeFilter, statusFilter, searchQuery, singleDeviceMode]);

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedId) ?? (singleDeviceMode ? devices[0] ?? null : null),
    [devices, selectedId, singleDeviceMode]
  );

  // Compute SVG viewBox around center + pan + zoom
  const viewWidth = MAP_WIDTH / zoom;
  const viewHeight = MAP_HEIGHT / zoom;

  const centerOnDevice = (device: Device, targetZoom?: number) => {
    const z = targetZoom ?? Math.max(zoom, 1.45);
    setZoom(z);
    setPan({
      x: device.coords.x - MAP_WIDTH / 2,
      y: device.coords.y - MAP_HEIGHT / 2,
    });
  };

  useEffect(() => {
    if (singleDeviceMode && devices[0]) {
      setPan({
        x: devices[0].coords.x - MAP_WIDTH / 2,
        y: devices[0].coords.y - MAP_HEIGHT / 2,
      });
    }
  }, [singleDeviceMode, devices[0]?.id]);

  const viewBoxX = MAP_WIDTH / 2 - viewWidth / 2 + pan.x;
  const viewBoxY = MAP_HEIGHT / 2 - viewHeight / 2 + pan.y;

  const clampedViewBox = useMemo(() => {
    const minX = -160;
    const minY = -120;
    const maxX = MAP_WIDTH - viewWidth + 160;
    const maxY = MAP_HEIGHT - viewHeight + 120;
    return {
      x: Math.max(minX, Math.min(maxX, viewBoxX)),
      y: Math.max(minY, Math.min(maxY, viewBoxY)),
    };
  }, [viewBoxX, viewBoxY, viewWidth, viewHeight]);

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleZoomIn = () => setZoom((z) => Math.min(3.0, Number((z + 0.35).toFixed(2))));
  const handleZoomOut = () => setZoom((z) => Math.max(0.85, Number((z - 0.35).toFixed(2))));

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if ((e.target as HTMLElement).closest('[data-marker="true"]')) return;
    setIsDragging(true);
    dragStartRef.current = {
      clientX: e.clientX,
      clientY: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!isDragging || !dragStartRef.current || !containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const scaleX = viewWidth / rect.width;
    const scaleY = viewHeight / rect.height;
    const dx = (e.clientX - dragStartRef.current.clientX) * scaleX;
    const dy = (e.clientY - dragStartRef.current.clientY) * scaleY;
    setPan({
      x: dragStartRef.current.panX - dx,
      y: dragStartRef.current.panY - dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
    dragStartRef.current = null;
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || singleDeviceMode) {
      e.preventDefault();
      const delta = e.deltaY > 0 ? -0.2 : 0.2;
      setZoom((z) => Math.max(0.85, Math.min(3.0, Number((z + delta).toFixed(2)))));
    }
  };

  const handleSelectMarker = (device: Device) => {
    setSelectedId(device.id);
    onSelectDevice?.(device);
  };

  // Cartography palette matching dark navy, crisp light themes, and selected map layer
  const palette = useMemo(() => {
    if (mapStyle === 'topo') {
      return isDark
        ? {
            bg: '#0c1518',
            grid: '#183034',
            park: '#12312a',
            parkStroke: '#1e4a40',
            water: '#0f2c44',
            highway: '#29494f',
            highwayCore: '#355c63',
            road: '#1a2f34',
            label: '#84a5a9',
            block: '#132226',
          }
        : {
            bg: '#f2f0e8',
            grid: '#dcd8c8',
            park: '#cfe5c9',
            parkStroke: '#b2d4aa',
            water: '#b9daf2',
            highway: '#c9c2b2',
            highwayCore: '#fffdf7',
            road: '#e0dbcc',
            label: '#5c5a4f',
            block: '#e5e1d5',
          };
    }
    if (mapStyle === 'minimal') {
      return isDark
        ? {
            bg: '#070b14',
            grid: '#0f172a',
            park: '#0a1220',
            parkStroke: '#142038',
            water: '#0a1b30',
            highway: '#1e293b',
            highwayCore: '#28364d',
            road: '#111a2b',
            label: '#64748b',
            block: '#0d1524',
          }
        : {
            bg: '#f8fafc',
            grid: '#e2e8f0',
            park: '#eef2f6',
            parkStroke: '#dde5ee',
            water: '#dbeafe',
            highway: '#cbd5e1',
            highwayCore: '#ffffff',
            road: '#e2e8f0',
            label: '#64748b',
            block: '#f1f5f9',
          };
    }
    return isDark
      ? {
          bg: '#091121',
          grid: '#13213a',
          park: '#0e2426',
          parkStroke: '#153636',
          water: '#0c2340',
          highway: '#1f365c',
          highwayCore: '#284575',
          road: '#14233d',
          label: '#6f85a8',
          block: '#0e192d',
        }
      : {
          bg: '#eff4f9',
          grid: '#dce5f0',
          park: '#d9eee2',
          parkStroke: '#bddfc9',
          water: '#c7e0f7',
          highway: '#cbd8e8',
          highwayCore: '#ffffff',
          road: '#e0e8f2',
          label: '#64748b',
          block: '#e6edf5',
        };
  }, [isDark, mapStyle]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isFullscreen) setIsFullscreen(false);
        else if (selectedId && !singleDeviceMode) setSelectedId(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isFullscreen, selectedId, singleDeviceMode]);

  const historyPath = useMemo(() => {
    if (!selectedDevice || selectedDevice.locationHistory.length < 2) return '';
    return selectedDevice.locationHistory
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x} ${pt.y}`)
      .join(' ');
  }, [selectedDevice]);

  return (
    <div
      className={`flex flex-col border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] overflow-hidden ${
        isFullscreen ? 'fixed inset-0 z-50 rounded-none' : 'rounded-xl'
      }`}
    >
      {/* Toolbar */}
      {showControls && !singleDeviceMode && (
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1 min-w-0">
            <div className="relative w-full sm:w-64 shrink-0">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search device, ID, or zone..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700/90 bg-slate-50 dark:bg-[#080F1E] pl-9 pr-8 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center flex-wrap gap-2">
              <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-[#080F1E] p-0.5 border border-slate-200/80 dark:border-slate-800">
                {(['all', 'phone', 'iot'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setTypeFilter(t)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      typeFilter === t
                        ? 'bg-white dark:bg-[#16233E] text-blue-600 dark:text-blue-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {t === 'all' ? 'All types' : t === 'phone' ? 'Phones' : 'IoT'}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-[#080F1E] p-0.5 border border-slate-200/80 dark:border-slate-800">
                {(['all', 'online', 'warning', 'offline'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatusFilter(s)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer capitalize ${
                      statusFilter === s
                        ? 'bg-white dark:bg-[#16233E] text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="flex items-center flex-wrap gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowHistory((h) => !h)}
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showHistory
                  ? 'border-blue-500/40 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                  : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <Route className="h-3.5 w-3.5" />
              <span>Trail</span>
            </button>

            {geofences.length > 0 && (
              <button
                type="button"
                onClick={() => setShowGeofences((g) => !g)}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showGeofences
                    ? 'border-blue-500/40 bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Radar className="h-3.5 w-3.5" />
                <span>Zones</span>
              </button>
            )}

            <button
              type="button"
              onClick={() =>
                setMapStyle((prev) =>
                  prev === 'standard' ? 'minimal' : prev === 'minimal' ? 'topo' : 'standard'
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer capitalize"
              title="Switch map layer style"
            >
              <Layers className="h-3.5 w-3.5" />
              <span>{mapStyle}</span>
            </button>

            {onToggleSimulation && (
              <button
                type="button"
                onClick={onToggleSimulation}
                className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  liveSimulation
                    ? 'border-emerald-500/40 bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                    : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    liveSimulation ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'
                  }`}
                />
                <span>{liveSimulation ? 'Live updates' : 'Paused'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => setIsFullscreen((f) => !f)}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 p-1.5 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              aria-label={isFullscreen ? 'Exit fullscreen map' : 'Fullscreen map'}
              title={isFullscreen ? 'Exit fullscreen' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            </button>

            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums pl-1 whitespace-nowrap">
              {filteredDevices.length} shown
            </span>
          </div>
        </div>
      )}

      {/* Map Canvas */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        className={`relative w-full overflow-hidden select-none ${isFullscreen ? 'flex-1 min-h-0' : heightClass}`}
        style={{ backgroundColor: palette.bg }}
      >
        <svg
          viewBox={`${clampedViewBox.x} ${clampedViewBox.y} ${viewWidth} ${viewHeight}`}
          className={`h-full w-full block ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          role="img"
          aria-label="Interactive device tracking map showing simulated phone and IoT locations"
        >
          <defs>
            <pattern id="map-grid-pattern" width="50" height="50" patternUnits="userSpaceOnUse">
              <path
                d="M 50 0 L 0 0 0 50"
                fill="none"
                stroke={palette.grid}
                strokeWidth="0.7"
                opacity="0.75"
              />
            </pattern>
          </defs>

          {/* Background base + subtle grid */}
          <rect x="-200" y="-160" width="1400" height="960" fill={palette.bg} />
          <rect x="-200" y="-160" width="1400" height="960" fill="url(#map-grid-pattern)" />

          {/* Urban building blocks (subtle cartography texture) */}
          <g fill={palette.block} opacity="0.8">
            <rect x="425" y="242" width="38" height="24" rx="3" />
            <rect x="470" y="246" width="44" height="22" rx="3" />
            <rect x="430" y="274" width="32" height="28" rx="3" />
            <rect x="472" y="274" width="40" height="28" rx="3" />
            <rect x="292" y="198" width="42" height="26" rx="3" />
            <rect x="342" y="204" width="36" height="22" rx="3" />
            <rect x="556" y="330" width="58" height="36" rx="4" />
            <rect x="622" y="336" width="48" height="32" rx="4" />
            <rect x="678" y="244" width="48" height="36" rx="4" />
            <rect x="252" y="320" width="46" height="30" rx="3" />
            <rect x="780" y="458" width="66" height="44" rx="5" />
          </g>

          {/* Green parks & reserves */}
          <g fill={palette.park} stroke={palette.parkStroke} strokeWidth="1.2">
            <path d="M 358 106 C 412 88, 492 94, 520 144 C 482 178, 405 174, 358 148 Z" />
            <path d="M 102 390 C 176 378, 224 416, 238 476 C 194 522, 118 524, 92 480 Z" />
            <path d="M 272 478 C 340 460, 444 480, 498 548 C 460 598, 342 610, 268 576 Z" />
            <ellipse cx="445" cy="316" rx="22" ry="14" />
          </g>

          {/* Water / River feature */}
          <path
            d="M 88 214 Q 204 206, 286 244 T 474 218 T 658 232 T 912 204"
            fill="none"
            stroke={palette.water}
            strokeWidth="10"
            strokeLinecap="round"
            opacity="0.85"
          />
          <ellipse cx="224" cy="402" rx="18" ry="11" fill={palette.water} opacity="0.85" />

          {/* Secondary street network */}
          <g fill="none" stroke={palette.road} strokeWidth="2.5" strokeLinecap="round">
            <path d="M 120 148 L 870 148" />
            <path d="M 100 326 L 860 326" />
            <path d="M 130 412 L 850 412" />
            <path d="M 230 90 L 230 560" />
            <path d="M 380 80 L 380 540" />
            <path d="M 548 90 L 548 560" />
            <path d="M 730 90 L 730 560" />
            <path d="M 185 278 L 418 368" />
            <path d="M 506 236 L 718 268" />
            <path d="M 332 212 L 478 286" />
          </g>

          {/* Major highways / arterial corridors (outer casing) */}
          <g fill="none" stroke={palette.highway} strokeWidth="8.5" strokeLinecap="round" strokeLinejoin="round">
            {/* Waiyaki -> Mombasa Rd corridor */}
            <path d="M 96 196 Q 220 202, 318 222 Q 418 242, 474 300 Q 512 368, 560 438 Q 624 476, 868 518" />
            {/* Thika Superhighway */}
            <path d="M 476 286 Q 530 218, 594 166 Q 664 114, 768 62" />
            {/* Ngong Road -> Karen */}
            <path d="M 442 326 Q 340 332, 272 346 Q 194 402, 134 504" />
            {/* Eastern Bypass */}
            <path d="M 768 62 Q 798 220, 818 370 Q 828 450, 868 518" />
          </g>
          {/* Highway inner core */}
          <g fill="none" stroke={palette.highwayCore} strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 96 196 Q 220 202, 318 222 Q 418 242, 474 300 Q 512 368, 560 438 Q 624 476, 868 518" />
            <path d="M 476 286 Q 530 218, 594 166 Q 664 114, 768 62" />
            <path d="M 442 326 Q 340 332, 272 346 Q 194 402, 134 504" />
            <path d="M 768 62 Q 798 220, 818 370 Q 828 450, 868 518" />
          </g>

          {/* District Labels */}
          <g>
            {DISTRICTS.map((dist) => (
              <text
                key={dist.name}
                x={dist.x}
                y={dist.y}
                textAnchor="middle"
                fill={palette.label}
                fontSize={dist.name === 'CBD' ? '12' : '10.5'}
                fontWeight={dist.name === 'CBD' ? '600' : '500'}
                letterSpacing="0.06em"
                style={{ pointerEvents: 'none', textTransform: 'uppercase' }}
              >
                {dist.name}
              </text>
            ))}
          </g>

          {/* Active Geofence Zones Layer */}
          {showGeofences &&
            geofences
              .filter((g) => g.enabled)
              .map((zone) => {
                const fillMap = {
                  blue: 'rgba(59, 130, 246, 0.08)',
                  emerald: 'rgba(16, 185, 129, 0.08)',
                  amber: 'rgba(245, 158, 11, 0.08)',
                  violet: 'rgba(139, 92, 246, 0.08)',
                };
                const strokeMap = {
                  blue: 'rgba(59, 130, 246, 0.5)',
                  emerald: 'rgba(16, 185, 129, 0.5)',
                  amber: 'rgba(245, 158, 11, 0.5)',
                  violet: 'rgba(139, 92, 246, 0.5)',
                };
                const r = Math.min(108, Math.max(36, zone.radiusM / 11));
                return (
                  <g key={zone.id} style={{ pointerEvents: 'none' }}>
                    <circle
                      cx={zone.x}
                      cy={zone.y}
                      r={r}
                      fill={fillMap[zone.color]}
                      stroke={strokeMap[zone.color]}
                      strokeWidth="1.4"
                      strokeDasharray="6 4"
                    />
                    <text
                      x={zone.x}
                      y={zone.y - r - 6}
                      textAnchor="middle"
                      fontSize="9.5"
                      fontWeight="500"
                      fill={strokeMap[zone.color]}
                    >
                      {zone.name}
                    </text>
                  </g>
                );
              })}

          {/* Geofence halo + Accuracy radius for selected device */}
          {selectedDevice && (
            <g style={{ pointerEvents: 'none' }}>
              {selectedDevice.geofenceRadiusM && (
                <circle
                  cx={selectedDevice.coords.x}
                  cy={selectedDevice.coords.y}
                  r={Math.min(72, Math.max(28, selectedDevice.geofenceRadiusM / 9))}
                  fill="rgba(59, 130, 246, 0.08)"
                  stroke="rgba(59, 130, 246, 0.45)"
                  strokeWidth="1.2"
                  strokeDasharray="5 4"
                />
              )}
              <circle
                cx={selectedDevice.coords.x}
                cy={selectedDevice.coords.y}
                r={18}
                fill={getStatusColor(selectedDevice.status)}
                opacity="0.16"
              />
            </g>
          )}

          {/* Location history polyline trail */}
          {showHistory && selectedDevice && historyPath && (
            <g style={{ pointerEvents: 'none' }}>
              <path
                d={historyPath}
                fill="none"
                stroke="#3b82f6"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeDasharray="6 5"
                opacity="0.9"
              />
              {selectedDevice.locationHistory.slice(0, -1).map((pt, idx) => (
                <g key={`${selectedDevice.id}-pt-${idx}`}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="4.5"
                    fill={isDark ? '#0c1425' : '#ffffff'}
                    stroke="#3b82f6"
                    strokeWidth="2"
                  />
                  <text
                    x={pt.x}
                    y={pt.y - 9}
                    textAnchor="middle"
                    fontSize="9"
                    fontFamily="IBM Plex Mono, monospace"
                    fill={isDark ? '#93c5fd' : '#1d4ed8'}
                  >
                    {formatClockTime(pt.timestamp)}
                  </text>
                </g>
              ))}
            </g>
          )}

          {/* Device Markers */}
          {filteredDevices.map((device) => {
            const isSelected = selectedDevice?.id === device.id;
            const color = getStatusColor(device.status);
            const scale = isSelected ? 1.18 : 1;

            return (
              <g
                key={device.id}
                data-marker="true"
                transform={`translate(${device.coords.x}, ${device.coords.y}) scale(${scale})`}
                onClick={(e) => {
                  e.stopPropagation();
                  handleSelectMarker(device);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleSelectMarker(device);
                  }
                }}
                tabIndex={0}
                role="button"
                aria-label={`${device.name} (${device.status}) in ${device.zone}`}
                className="cursor-pointer focus:outline-none"
                style={{ transition: 'transform 180ms cubic-bezier(0.16, 1, 0.3, 1)' }}
              >
                {/* Live subtle ping ring strictly for online/warning devices */}
                {device.status === 'online' && liveSimulation && (
                  <circle r="19" fill="none" stroke={color} strokeWidth="1.2" opacity="0.35" />
                )}

                {isSelected && (
                  <circle
                    r="21"
                    fill="none"
                    stroke="#3b82f6"
                    strokeWidth="2"
                  />
                )}

                {device.category === 'phone' ? (
                  /* Circular pin marker for Phones */
                  <circle
                    r="14"
                    fill={isDark ? '#0f1b33' : '#ffffff'}
                    stroke={color}
                    strokeWidth="2.6"
                  />
                ) : (
                  /* Rounded square / rotated diamond marker for IoT devices */
                  <rect
                    x="-12.5"
                    y="-12.5"
                    width="25"
                    height="25"
                    rx="6"
                    transform="rotate(45)"
                    fill={isDark ? '#0f1b33' : '#ffffff'}
                    stroke={color}
                    strokeWidth="2.6"
                  />
                )}

                {/* Inner crisp icon via foreignObject */}
                <foreignObject x="-8" y="-8" width="16" height="16" style={{ pointerEvents: 'none' }}>
                  <div
                    className="flex h-full w-full items-center justify-center"
                    style={{ color }}
                  >
                    {renderSubtypeIcon(device.subtype, 'h-3.5 w-3.5')}
                  </div>
                </foreignObject>

                {/* Subtle label beneath marker */}
                {(zoom >= 1.15 || isSelected || singleDeviceMode) && (
                  <g transform="translate(0, 26)">
                    <rect
                      x={-(device.name.length * 3.2 + 8)}
                      y="-9"
                      width={device.name.length * 6.4 + 16}
                      height="17"
                      rx="4"
                      fill={isDark ? 'rgba(7,13,25,0.88)' : 'rgba(255,255,255,0.92)'}
                      stroke={isDark ? 'rgba(51,65,85,0.8)' : 'rgba(203,213,225,0.9)'}
                      strokeWidth="0.8"
                    />
                    <text
                      textAnchor="middle"
                      y="3"
                      fontSize="9.5"
                      fontWeight="500"
                      fill={isDark ? '#e2e8f0' : '#0f172a'}
                    >
                      {device.name}
                    </text>
                  </g>
                )}
              </g>
            );
          })}
        </svg>

        {/* Legend (bottom-left) */}
        <div className="pointer-events-none absolute left-3 bottom-3 flex flex-wrap items-center gap-3 rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white/90 dark:bg-[#091121]/90 backdrop-blur-sm px-3 py-1.5 text-[11px] text-slate-600 dark:text-slate-300">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full border-2 border-emerald-500" />
            Phone
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rotate-45 rounded-[2px] border-2 border-blue-500" />
            IoT sensor
          </span>
          <span className="h-3 w-px bg-slate-200 dark:bg-slate-700" aria-hidden="true" />
          <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">Online</span>
          <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">Warning</span>
          <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">Offline</span>
        </div>

        {/* Zoom Controls (bottom-right) */}
        <div className="absolute right-3 bottom-3 flex flex-col gap-1.5">
          <div className="flex flex-col rounded-lg border border-slate-200/80 dark:border-slate-700/80 bg-white/95 dark:bg-[#0C1425]/95 backdrop-blur-sm overflow-hidden shadow-sm">
            <button
              type="button"
              onClick={handleZoomIn}
              className="p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172542] transition-colors cursor-pointer"
              aria-label="Zoom in"
              title="Zoom in"
            >
              <Plus className="h-4 w-4" />
            </button>
            <div className="h-px bg-slate-200 dark:bg-slate-700/80" />
            <button
              type="button"
              onClick={handleZoomOut}
              className="p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172542] transition-colors cursor-pointer"
              aria-label="Zoom out"
              title="Zoom out"
            >
              <Minus className="h-4 w-4" />
            </button>
            <div className="h-px bg-slate-200 dark:bg-slate-700/80" />
            <button
              type="button"
              onClick={handleResetView}
              className="p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172542] transition-colors cursor-pointer"
              aria-label="Reset map view"
              title="Fit all devices"
            >
              <LocateFixed className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Scale / Zoom readout (top-left) */}
        <div className="pointer-events-none absolute left-3 top-3 rounded-md border border-slate-200/80 dark:border-slate-700/80 bg-white/85 dark:bg-[#091121]/85 backdrop-blur-sm px-2.5 py-1 font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
          Zoom {(zoom * 100).toFixed(0)}% · Metro Grid
        </div>

        {/* Empty filter notice */}
        {!singleDeviceMode && filteredDevices.length === 0 && (
          <div className="absolute inset-0 flex items-center justify-center p-6 pointer-events-none">
            <div className="pointer-events-auto rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-[#0C1425]/95 px-5 py-4 text-center shadow-lg max-w-xs">
              <MapPin className="h-5 w-5 text-slate-400 mx-auto mb-2" />
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">No devices match filters</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Try clearing your search or switching status filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setTypeFilter('all');
                  setStatusFilter('all');
                }}
                className="mt-3 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-medium text-white cursor-pointer"
              >
                Reset filters
              </button>
            </div>
          </div>
        )}

        {/* Selected Device Popup Card */}
        {selectedDevice && !singleDeviceMode && (
          <div className="absolute right-3 top-3 w-72 max-w-[calc(100%-24px)] rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-[#0C1425]/95 backdrop-blur-md p-4 shadow-xl">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                  {selectedDevice.id} · {getSubtypeLabel(selectedDevice.subtype)}
                </div>
                <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate mt-0.5">
                  {selectedDevice.name}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
                  {selectedDevice.model}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer shrink-0"
                aria-label="Close device popup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-3 pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Status</span>
                <StatusIndicator status={selectedDevice.status} />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Battery</span>
                <BatteryReadout level={selectedDevice.battery} />
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400 shrink-0">Location</span>
                <span className="text-slate-800 dark:text-slate-200 font-medium truncate text-right">
                  {selectedDevice.lastLocationName}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-500 dark:text-slate-400 shrink-0">Coordinates</span>
                <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                  {selectedDevice.coords.lat.toFixed(4)}, {selectedDevice.coords.lng.toFixed(4)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 dark:text-slate-400">Last updated</span>
                <span className="font-mono text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
                  {formatRelativeTime(selectedDevice.lastSeen)}
                </span>
              </div>
            </div>

            <div className="mt-3.5 flex items-center gap-2">
              <button
                type="button"
                onClick={() => centerOnDevice(selectedDevice, 1.85)}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172542] transition-colors cursor-pointer shrink-0"
              >
                <Crosshair className="h-3.5 w-3.5" />
                <span>Focus</span>
              </button>
              {onOpenDetails && (
                <button
                  type="button"
                  onClick={() => onOpenDetails(selectedDevice.id)}
                  className="flex-1 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
                >
                  View details
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
