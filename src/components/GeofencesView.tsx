import React, { useMemo, useState } from 'react';
import { Pencil, Plus, Radar, Trash2, X } from 'lucide-react';
import { distanceMeters, xyToLatLng } from '../data/mockData';
import { Device, GeofenceZone } from '../types/device';

interface GeofencesViewProps {
  geofences: GeofenceZone[];
  devices: Device[];
  onSave: (zone: GeofenceZone, isEdit: boolean) => void;
  onToggle: (zoneId: string) => void;
  onDelete: (zoneId: string) => void;
  onOpenDevice: (deviceId: string) => void;
  onViewMap: () => void;
}

const ZONE_PRESETS = [
  { label: 'Westlands HQ', x: 332, y: 212 },
  { label: 'Central Business District', x: 472, y: 286 },
  { label: 'Upper Hill', x: 418, y: 368 },
  { label: 'Kilimani', x: 286, y: 338 },
  { label: 'Industrial Area Depot', x: 590, y: 356 },
  { label: 'Roysambu Corridor', x: 628, y: 146 },
  { label: 'Eastleigh Logistics', x: 706, y: 268 },
  { label: 'East Cargo Terminal', x: 812, y: 492 },
  { label: 'Karen Residence', x: 152, y: 476 },
];

const COLOR_STYLES: Record<GeofenceZone['color'], { dot: string; ring: string; label: string }> = {
  blue: { dot: 'bg-blue-500', ring: 'border-blue-500/40', label: 'Electric Blue' },
  emerald: { dot: 'bg-emerald-500', ring: 'border-emerald-500/40', label: 'Emerald' },
  amber: { dot: 'bg-amber-500', ring: 'border-amber-500/40', label: 'Amber' },
  violet: { dot: 'bg-violet-500', ring: 'border-violet-500/40', label: 'Violet' },
};

export function GeofencesView({
  geofences,
  devices,
  onSave,
  onToggle,
  onDelete,
  onOpenDevice,
  onViewMap,
}: GeofencesViewProps) {
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<GeofenceZone | null>(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [presetLabel, setPresetLabel] = useState(ZONE_PRESETS[0].label);
  const [radiusM, setRadiusM] = useState(600);
  const [color, setColor] = useState<GeofenceZone['color']>('blue');
  const [notifyOnEntry, setNotifyOnEntry] = useState(true);
  const [notifyOnExit, setNotifyOnExit] = useState(true);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setDescription('');
    setPresetLabel(ZONE_PRESETS[0].label);
    setRadiusM(600);
    setColor('blue');
    setNotifyOnEntry(true);
    setNotifyOnExit(true);
    setModalOpen(true);
  };

  const openEdit = (zone: GeofenceZone) => {
    setEditing(zone);
    setName(zone.name);
    setDescription(zone.description);
    const closest = ZONE_PRESETS.reduce((best, curr) => {
      const currDist = Math.hypot(curr.x - zone.x, curr.y - zone.y);
      const bestDist = Math.hypot(best.x - zone.x, best.y - zone.y);
      return currDist < bestDist ? curr : best;
    }, ZONE_PRESETS[0]);
    setPresetLabel(closest.label);
    setRadiusM(zone.radiusM);
    setColor(zone.color);
    setNotifyOnEntry(zone.notifyOnEntry);
    setNotifyOnExit(zone.notifyOnExit);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const preset = ZONE_PRESETS.find((p) => p.label === presetLabel) ?? ZONE_PRESETS[0];
    const zone: GeofenceZone = {
      id: editing?.id ?? `GF-${String(geofences.length + 1).padStart(2, '0')}-${Date.now().toString().slice(-3)}`,
      name: name.trim(),
      description: description.trim() || `Authorized perimeter centered on ${preset.label}.`,
      x: editing && Math.hypot(editing.x - preset.x, editing.y - preset.y) < 30 ? editing.x : preset.x,
      y: editing && Math.hypot(editing.x - preset.x, editing.y - preset.y) < 30 ? editing.y : preset.y,
      radiusM: Math.max(200, Math.min(2500, radiusM)),
      color,
      enabled: editing?.enabled ?? true,
      notifyOnEntry,
      notifyOnExit,
      createdAt: editing?.createdAt ?? new Date().toISOString().slice(0, 10),
    };
    onSave(zone, Boolean(editing));
    setModalOpen(false);
  };

  const zoneMembership = useMemo(() => {
    const map = new Map<string, Device[]>();
    geofences.forEach((zone) => {
      const center = xyToLatLng(zone.x, zone.y);
      const inside = devices.filter((d) => distanceMeters(center, d.coords) <= zone.radiusM + 450);
      map.set(zone.id, inside);
    });
    return map;
  }, [geofences, devices]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Geofence zones
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Define authorized geographic perimeters and entry/exit notification policies across your map.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onViewMap}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#16233E] transition-colors cursor-pointer whitespace-nowrap"
          >
            Preview on map
          </button>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            <span>Create zone</span>
          </button>
        </div>
      </div>

      {geofences.length === 0 ? (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-12 text-center">
          <Radar className="h-7 w-7 text-slate-400 mx-auto mb-3" />
          <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">No geofence zones configured</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Create your first perimeter to monitor authorized device regions.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Create zone</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {geofences.map((zone) => {
            const members = zoneMembership.get(zone.id) ?? [];
            const center = xyToLatLng(zone.x, zone.y);
            const style = COLOR_STYLES[zone.color];

            return (
              <div
                key={zone.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5 flex flex-col gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`h-2.5 w-2.5 rounded-full shrink-0 ${style.dot}`} />
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {zone.name}
                      </h2>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
                      {zone.description}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onToggle(zone.id)}
                    role="switch"
                    aria-checked={zone.enabled}
                    aria-label={`Toggle ${zone.name}`}
                    className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
                      zone.enabled ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
                    }`}
                  >
                    <span
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white transition-transform ${
                        zone.enabled ? 'translate-x-4.5' : 'translate-x-0.5'
                      }`}
                    />
                  </button>
                </div>

                <dl className="grid grid-cols-3 gap-3 text-xs pt-3 border-t border-slate-100 dark:border-slate-800/80">
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Radius</dt>
                    <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                      {zone.radiusM}m
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Devices inside</dt>
                    <dd className="font-mono font-medium text-slate-900 dark:text-slate-100 mt-0.5 tabular-nums">
                      {members.length}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-slate-500 dark:text-slate-400">Triggers</dt>
                    <dd className="font-medium text-slate-900 dark:text-slate-100 mt-0.5 truncate">
                      {zone.notifyOnEntry && zone.notifyOnExit
                        ? 'Entry & Exit'
                        : zone.notifyOnEntry
                        ? 'Entry only'
                        : zone.notifyOnExit
                        ? 'Exit only'
                        : 'Log only'}
                    </dd>
                  </div>
                </dl>

                {members.length > 0 && (
                  <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="shrink-0">Nearby:</span>
                    {members.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => onOpenDevice(d.id)}
                        className="text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                      >
                        {d.name}
                      </button>
                    ))}
                  </div>
                )}

                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between gap-2 text-xs">
                  <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                    {center.lat.toFixed(4)}, {center.lng.toFixed(4)}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEdit(zone)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
                      aria-label={`Edit ${zone.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onDelete(zone.id)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 dark:hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400 cursor-pointer"
                      aria-label={`Delete ${zone.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-lg rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0C1425] shadow-2xl overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
                {editing ? 'Edit geofence zone' : 'Create geofence zone'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label htmlFor="gf-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Zone name *
                </label>
                <input
                  id="gf-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Westlands North Perimeter"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                  required
                />
              </div>

              <div>
                <label htmlFor="gf-desc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Description
                </label>
                <input
                  id="gf-desc"
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Authorized operating zone for fleet units"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="gf-preset" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Center landmark
                  </label>
                  <select
                    id="gf-preset"
                    value={presetLabel}
                    onChange={(e) => setPresetLabel(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                  >
                    {ZONE_PRESETS.map((p) => (
                      <option key={p.label} value={p.label}>
                        {p.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="gf-color" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    Zone highlight
                  </label>
                  <select
                    id="gf-color"
                    value={color}
                    onChange={(e) => setColor(e.target.value as GeofenceZone['color'])}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                  >
                    {Object.entries(COLOR_STYLES).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="gf-radius" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Perimeter radius ({radiusM}m)
                </label>
                <input
                  id="gf-radius"
                  type="range"
                  min={250}
                  max={2000}
                  step={50}
                  value={radiusM}
                  onChange={(e) => setRadiusM(Number(e.target.value))}
                  className="w-full accent-blue-600"
                />
              </div>

              <div className="flex items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyOnEntry}
                    onChange={(e) => setNotifyOnEntry(e.target.checked)}
                    className="h-4 w-4 rounded text-blue-600"
                  />
                  <span>Alert on entry</span>
                </label>
                <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={notifyOnExit}
                    onChange={(e) => setNotifyOnExit(e.target.checked)}
                    className="h-4 w-4 rounded text-blue-600"
                  />
                  <span>Alert on exit</span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200 dark:border-slate-800">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white cursor-pointer"
                >
                  {editing ? 'Save zone' : 'Create zone'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
