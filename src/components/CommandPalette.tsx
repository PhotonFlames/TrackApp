import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BarChart3,
  Bell,
  LayoutDashboard,
  Map as MapIcon,
  Radar,
  Search,
  Settings,
  Smartphone,
  X,
} from 'lucide-react';
import { getSubtypeLabel } from '../data/mockData';
import { AppView, Device, GeofenceZone } from '../types/device';

interface CommandPaletteProps {
  isOpen: boolean;
  devices: Device[];
  geofences: GeofenceZone[];
  onClose: () => void;
  onNavigate: (view: AppView) => void;
  onSelectDevice: (deviceId: string) => void;
}

const QUICK_PAGES: Array<{ id: AppView; label: string; icon: typeof LayoutDashboard }> = [
  { id: 'dashboard', label: 'Dashboard Overview', icon: LayoutDashboard },
  { id: 'map', label: 'Tracking Map', icon: MapIcon },
  { id: 'devices', label: 'Device Inventory', icon: Smartphone },
  { id: 'geofences', label: 'Geofence Zones', icon: Radar },
  { id: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
  { id: 'alerts', label: 'Alerts & Notifications', icon: Bell },
  { id: 'settings', label: 'Workspace Settings', icon: Settings },
];

export function CommandPalette({
  isOpen,
  devices,
  geofences,
  onClose,
  onNavigate,
  onSelectDevice,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [isOpen]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const pages = QUICK_PAGES.filter((p) => !q || p.label.toLowerCase().includes(q));
    const matchedDevices = devices.filter(
      (d) =>
        !q ||
        d.name.toLowerCase().includes(q) ||
        d.id.toLowerCase().includes(q) ||
        d.zone.toLowerCase().includes(q) ||
        d.ownerName.toLowerCase().includes(q) ||
        getSubtypeLabel(d.subtype).toLowerCase().includes(q)
    );
    const matchedZones = geofences.filter(
      (z) => !q || z.name.toLowerCase().includes(q) || z.description.toLowerCase().includes(q)
    );
    return {
      pages,
      devices: matchedDevices.slice(0, 6),
      zones: matchedZones.slice(0, 4),
    };
  }, [query, devices, geofences]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/65 backdrop-blur-sm p-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label="Quick search"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0C1425] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-slate-200 dark:border-slate-800">
          <Search className="h-4 w-4 text-slate-400 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search devices, IDs, zones, or pages..."
            className="flex-1 bg-transparent text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            aria-label="Close quick search"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-2 space-y-3">
          {results.pages.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-medium text-slate-400">Pages</div>
              {results.pages.map((page) => {
                const Icon = page.icon;
                return (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() => {
                      onNavigate(page.id);
                      onClose();
                    }}
                    className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#16233E] transition-colors cursor-pointer text-left"
                  >
                    <Icon className="h-4 w-4 text-slate-400 shrink-0" />
                    <span>{page.label}</span>
                  </button>
                );
              })}
            </div>
          )}

          {results.devices.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-medium text-slate-400">Devices</div>
              {results.devices.map((device) => (
                <button
                  key={device.id}
                  type="button"
                  onClick={() => {
                    onSelectDevice(device.id);
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-[#16233E] transition-colors cursor-pointer text-left"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                      {device.name}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                      {device.zone} · {device.ownerName}
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400 shrink-0">{device.id}</span>
                </button>
              ))}
            </div>
          )}

          {results.zones.length > 0 && (
            <div>
              <div className="px-3 py-1 text-[11px] font-medium text-slate-400">Geofence zones</div>
              {results.zones.map((zone) => (
                <button
                  key={zone.id}
                  type="button"
                  onClick={() => {
                    onNavigate('geofences');
                    onClose();
                  }}
                  className="w-full flex items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm hover:bg-slate-100 dark:hover:bg-[#16233E] transition-colors cursor-pointer text-left"
                >
                  <span className="text-slate-800 dark:text-slate-200 truncate">{zone.name}</span>
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                    {zone.radiusM}m
                  </span>
                </button>
              ))}
            </div>
          )}

          {results.pages.length === 0 && results.devices.length === 0 && results.zones.length === 0 && (
            <div className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              No matches found for &ldquo;{query}&rdquo;
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
