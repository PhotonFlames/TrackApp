import { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Car,
  Cpu,
  Download,
  Eye,
  Home,
  Navigation,
  PauseCircle,
  Pencil,
  PlayCircle,
  Plus,
  Search,
  Smartphone,
  Thermometer,
  Trash2,
  X,
} from 'lucide-react';
import { formatRelativeTime, getSubtypeLabel } from '../data/mockData';
import { Device, DeviceCategory, DeviceStatus } from '../types/device';
import { BatteryReadout, StatusIndicator } from './StatusIndicator';

interface DeviceTableProps {
  devices: Device[];
  compact?: boolean;
  onViewDetails: (deviceId: string) => void;
  onAddDevice: () => void;
  onEditDevice: (device: Device) => void;
  onRemoveDevice: (device: Device) => void;
  onBulkToggleSharing?: (ids: string[], paused: boolean) => void;
  onBulkRemove?: (ids: string[]) => void;
}

type SortField = 'name' | 'battery' | 'lastSeen' | 'status';

function DeviceIcon({ subtype }: { subtype: Device['subtype'] }) {
  const cls = 'h-4 w-4 text-slate-500 dark:text-slate-400 shrink-0';
  switch (subtype) {
    case 'smartphone':
      return <Smartphone className={cls} />;
    case 'gps_tracker':
      return <Navigation className={cls} />;
    case 'vehicle_sensor':
      return <Car className={cls} />;
    case 'home_sensor':
      return <Home className={cls} />;
    case 'temp_sensor':
      return <Thermometer className={cls} />;
    default:
      return <Cpu className={cls} />;
  }
}

export function DeviceTable({
  devices,
  compact = false,
  onViewDetails,
  onAddDevice,
  onEditDevice,
  onRemoveDevice,
  onBulkToggleSharing,
  onBulkRemove,
}: DeviceTableProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'all' | DeviceCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | DeviceStatus>('all');
  const [sortField, setSortField] = useState<SortField>('name');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('asc');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  const filtered = useMemo(() => {
    const list = devices.filter((d) => {
      if (categoryFilter !== 'all' && d.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && d.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          d.name.toLowerCase().includes(q) ||
          d.id.toLowerCase().includes(q) ||
          d.model.toLowerCase().includes(q) ||
          d.lastLocationName.toLowerCase().includes(q) ||
          d.ownerName.toLowerCase().includes(q) ||
          getSubtypeLabel(d.subtype).toLowerCase().includes(q)
        );
      }
      return true;
    });

    const sorted = [...list].sort((a, b) => {
      let cmp = 0;
      if (sortField === 'name') cmp = a.name.localeCompare(b.name);
      else if (sortField === 'battery') cmp = a.battery - b.battery;
      else if (sortField === 'lastSeen')
        cmp = new Date(a.lastSeen).getTime() - new Date(b.lastSeen).getTime();
      else if (sortField === 'status') cmp = a.status.localeCompare(b.status);
      return sortDir === 'asc' ? cmp : -cmp;
    });

    return compact ? sorted.slice(0, 6) : sorted;
  }, [devices, categoryFilter, statusFilter, search, sortField, sortDir, compact]);

  const validSelected = useMemo(
    () => selectedIds.filter((id) => devices.some((d) => d.id === id)),
    [selectedIds, devices]
  );

  const allFilteredSelected =
    filtered.length > 0 && filtered.every((d) => validSelected.includes(d.id));

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filtered.map((d) => d.id));
    }
  };

  const toggleRow = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const exportCsvRows = (target: Device[]) => {
    const headers = ['Device ID', 'Name', 'Model', 'Category', 'Type', 'Status', 'Battery %', 'Signal %', 'Owner', 'Location', 'Last Seen'];
    const rows = target.map((d) => [
      d.id,
      `"${d.name.replace(/"/g, '""')}"`,
      `"${d.model.replace(/"/g, '""')}"`,
      d.category,
      getSubtypeLabel(d.subtype),
      d.status,
      d.battery,
      d.signalStrength,
      `"${d.ownerName.replace(/"/g, '""')}"`,
      `"${d.lastLocationName.replace(/"/g, '""')}"`,
      d.lastSeen,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devicetrack-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] overflow-hidden">
      {/* Header Toolbar */}
      {!compact && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 px-4 py-3.5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 flex-1">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Filter by name, ID, location..."
                className="w-full rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-[#080F1E] pl-9 pr-8 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center flex-wrap gap-2">
              <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-[#080F1E] p-0.5 border border-slate-200/80 dark:border-slate-800">
                {(['all', 'phone', 'iot'] as const).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      categoryFilter === cat
                        ? 'bg-white dark:bg-[#16233E] text-blue-600 dark:text-blue-400 shadow-sm'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    {cat === 'all' ? 'All' : cat === 'phone' ? 'Phones' : 'IoT'}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-[#080F1E] p-0.5 border border-slate-200/80 dark:border-slate-800">
                {(['all', 'online', 'warning', 'offline'] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setStatusFilter(s)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 capitalize cursor-pointer ${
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

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => exportCsvRows(filtered)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#16233E] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>
            <button
              type="button"
              onClick={onAddDevice}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add device</span>
            </button>
          </div>
        </div>
      )}

      {/* Bulk Action Bar */}
      {!compact && validSelected.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-blue-200 dark:border-blue-500/30 bg-blue-50 dark:bg-blue-500/10 text-xs">
          <div className="font-medium text-blue-800 dark:text-blue-200 font-mono tabular-nums">
            {validSelected.length} selected
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onBulkToggleSharing && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    onBulkToggleSharing(validSelected, true);
                    setSelectedIds([]);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-blue-500/40 bg-white dark:bg-[#0C1425] px-2.5 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <PauseCircle className="h-3.5 w-3.5 text-amber-500" />
                  <span>Pause sharing</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onBulkToggleSharing(validSelected, false);
                    setSelectedIds([]);
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-blue-500/40 bg-white dark:bg-[#0C1425] px-2.5 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  <PlayCircle className="h-3.5 w-3.5 text-emerald-500" />
                  <span>Resume sharing</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => {
                exportCsvRows(devices.filter((d) => validSelected.includes(d.id)));
              }}
              className="inline-flex items-center gap-1 rounded-md border border-blue-200 dark:border-blue-500/40 bg-white dark:bg-[#0C1425] px-2.5 py-1 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
            {onBulkRemove && (
              <button
                type="button"
                onClick={() => {
                  onBulkRemove(validSelected);
                  setSelectedIds([]);
                }}
                className="inline-flex items-center gap-1 rounded-md bg-red-600 hover:bg-red-700 px-2.5 py-1 text-white cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" />
                <span>Remove</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => setSelectedIds([])}
              className="text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 px-1 cursor-pointer"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[860px]">
          <thead>
            <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#091121]/80 text-xs font-medium text-slate-500 dark:text-slate-400">
              {!compact && (
                <th className="py-3 pl-4 pr-2 w-10">
                  <input
                    type="checkbox"
                    checked={allFilteredSelected}
                    onChange={toggleSelectAll}
                    aria-label="Select all visible devices"
                    className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                  />
                </th>
              )}
              <th className={`py-3 pr-3 ${compact ? 'pl-4' : 'pl-2'}`}>
                <button
                  type="button"
                  onClick={() => toggleSort('name')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                >
                  <span>Device name</span>
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap">Device ID</th>
              <th className="py-3 px-3 whitespace-nowrap">Type</th>
              <th className="py-3 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('status')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                >
                  <span>Status</span>
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('battery')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                >
                  <span>Battery</span>
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 px-3">Last known location</th>
              <th className="py-3 px-3 whitespace-nowrap">
                <button
                  type="button"
                  onClick={() => toggleSort('lastSeen')}
                  className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-200 cursor-pointer"
                >
                  <span>Last seen</span>
                  <ArrowUpDown className="h-3 w-3" />
                </button>
              </th>
              <th className="py-3 pl-3 pr-4 text-right whitespace-nowrap">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80 text-sm">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={compact ? 8 : 9} className="py-12 px-4 text-center">
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                    No matching devices found
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                    Adjust your search filters or register a new device.
                  </p>
                </td>
              </tr>
            ) : (
              filtered.map((device) => {
                const checked = validSelected.includes(device.id);
                return (
                  <tr
                    key={device.id}
                    className={`transition-colors ${
                      checked
                        ? 'bg-blue-50/60 dark:bg-blue-500/10'
                        : 'hover:bg-slate-50 dark:hover:bg-[#111D35]/70'
                    }`}
                  >
                    {!compact && (
                      <td className="py-3 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleRow(device.id)}
                          aria-label={`Select ${device.name}`}
                          className="h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
                        />
                      </td>
                    )}
                    <td className={`py-3 pr-3 ${compact ? 'pl-4' : 'pl-2'}`}>
                      <div className="flex items-center gap-2.5">
                        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 dark:bg-[#15223D] shrink-0">
                          <DeviceIcon subtype={device.subtype} />
                        </div>
                        <div className="min-w-0">
                          <button
                            type="button"
                            onClick={() => onViewDetails(device.id)}
                            className="font-medium text-slate-900 dark:text-slate-100 hover:text-blue-600 dark:hover:text-blue-400 transition-colors text-left truncate block cursor-pointer"
                          >
                            {device.name}
                          </button>
                          <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                            {device.model} · {device.ownerName}
                            {device.sharingPaused ? ' · Paused' : ''}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                      {device.id}
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                      {getSubtypeLabel(device.subtype)}
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <StatusIndicator status={device.status} />
                    </td>
                    <td className="py-3 px-3 whitespace-nowrap">
                      <BatteryReadout level={device.battery} />
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-700 dark:text-slate-300 max-w-[200px] truncate">
                      {device.lastLocationName}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                      {formatRelativeTime(device.lastSeen)}
                    </td>
                    <td className="py-3 pl-3 pr-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1">
                        <button
                          type="button"
                          onClick={() => onViewDetails(device.id)}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 dark:border-slate-700 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 hover:border-blue-500/50 hover:text-blue-600 dark:hover:text-blue-400 transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View details</span>
                        </button>
                        {!compact && (
                          <>
                            <button
                              type="button"
                              onClick={() => onEditDevice(device)}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
                              aria-label={`Edit ${device.name}`}
                              title="Edit device"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onRemoveDevice(device)}
                              className="rounded-md p-1.5 text-slate-400 hover:bg-red-50 dark:hover:bg-red-500/15 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer"
                              aria-label={`Remove ${device.name}`}
                              title="Remove device"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
