import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { xyToLatLng } from '../data/mockData';
import { Device, DeviceCategory, DeviceStatus, DeviceSubtype } from '../types/device';

interface DeviceModalProps {
  isOpen: boolean;
  editingDevice: Device | null;
  onClose: () => void;
  onSave: (device: Device, isEdit: boolean) => void;
}

const ZONE_PRESETS: Array<{ zone: string; location: string; x: number; y: number }> = [
  { zone: 'Westlands', location: 'Westlands Business Hub', x: 330, y: 205 },
  { zone: 'Kilimani', location: 'Kilimani Regional Office', x: 280, y: 345 },
  { zone: 'Central Business District', location: 'CBD Kenyatta Avenue', x: 472, y: 282 },
  { zone: 'Upper Hill', location: 'Upper Hill Financial Tower', x: 416, y: 372 },
  { zone: 'Industrial Area', location: 'Industrial Area Depot', x: 594, y: 358 },
  { zone: 'Karen', location: 'Karen Residence Gate', x: 158, y: 478 },
  { zone: 'Roysambu Corridor', location: 'Thika Highway North', x: 632, y: 148 },
  { zone: 'Eastleigh', location: 'Eastleigh Logistics Annex', x: 704, y: 266 },
  { zone: 'Airport East', location: 'East Cargo Terminal', x: 810, y: 488 },
];

export function DeviceModal({ isOpen, editingDevice, onClose, onSave }: DeviceModalProps) {
  const [name, setName] = useState('');
  const [model, setModel] = useState('');
  const [deviceId, setDeviceId] = useState('');
  const [category, setCategory] = useState<DeviceCategory>('phone');
  const [subtype, setSubtype] = useState<DeviceSubtype>('smartphone');
  const [status, setStatus] = useState<DeviceStatus>('online');
  const [battery, setBattery] = useState(85);
  const [signalStrength, setSignalStrength] = useState(86);
  const [networkType, setNetworkType] = useState<Device['networkType']>('5G');
  const [ownerName, setOwnerName] = useState('');
  const [ownerRole, setOwnerRole] = useState('');
  const [zone, setZone] = useState('Westlands');
  const [locationName, setLocationName] = useState('Westlands Business Hub');
  const [temperatureC, setTemperatureC] = useState('');
  const [geofenceRadiusM, setGeofenceRadiusM] = useState('400');
  const [consentVerified, setConsentVerified] = useState(true);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    setError('');
    if (editingDevice) {
      setName(editingDevice.name);
      setModel(editingDevice.model);
      setDeviceId(editingDevice.id);
      setCategory(editingDevice.category);
      setSubtype(editingDevice.subtype);
      setStatus(editingDevice.status);
      setBattery(editingDevice.battery);
      setSignalStrength(editingDevice.signalStrength);
      setNetworkType(editingDevice.networkType);
      setOwnerName(editingDevice.ownerName);
      setOwnerRole(editingDevice.ownerRole);
      setZone(editingDevice.zone);
      setLocationName(editingDevice.lastLocationName);
      setTemperatureC(editingDevice.temperatureC !== undefined ? String(editingDevice.temperatureC) : '');
      setGeofenceRadiusM(editingDevice.geofenceRadiusM ? String(editingDevice.geofenceRadiusM) : '400');
      setConsentVerified(editingDevice.consentVerified);
      setNotes(editingDevice.notes ?? '');
    } else {
      const rand = Math.floor(2200 + Math.random() * 7000);
      setName('');
      setModel('');
      setDeviceId(`DT-PHN-${rand}`);
      setCategory('phone');
      setSubtype('smartphone');
      setStatus('online');
      setBattery(88);
      setSignalStrength(85);
      setNetworkType('5G');
      setOwnerName('');
      setOwnerRole('Team Member');
      setZone('Westlands');
      setLocationName('Westlands Business Hub');
      setTemperatureC('');
      setGeofenceRadiusM('400');
      setConsentVerified(true);
      setNotes('');
    }
  }, [isOpen, editingDevice]);

  if (!isOpen) return null;

  const handleCategoryChange = (next: DeviceCategory) => {
    setCategory(next);
    if (next === 'phone') {
      setSubtype('smartphone');
      setNetworkType('5G');
      if (!editingDevice) {
        setDeviceId(`DT-PHN-${Math.floor(2200 + Math.random() * 7000)}`);
      }
    } else {
      setSubtype('gps_tracker');
      setNetworkType('4G LTE');
      if (!editingDevice) {
        setDeviceId(`DT-IOT-${Math.floor(2200 + Math.random() * 7000)}`);
      }
    }
  };

  const handleZoneChange = (nextZone: string) => {
    setZone(nextZone);
    const preset = ZONE_PRESETS.find((z) => z.zone === nextZone);
    if (preset) {
      setLocationName(preset.location);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Device name is required.');
      return;
    }
    if (!consentVerified) {
      setError('Explicit device ownership or sharing consent must be confirmed.');
      return;
    }

    const preset = ZONE_PRESETS.find((z) => z.zone === zone) ?? ZONE_PRESETS[0];
    const jitterX = editingDevice ? editingDevice.coords.x : preset.x + Math.round((Math.random() - 0.5) * 34);
    const jitterY = editingDevice ? editingDevice.coords.y : preset.y + Math.round((Math.random() - 0.5) * 26);
    const latLng = xyToLatLng(jitterX, jitterY);
    const nowIso = new Date().toISOString();
    const numericTemp = temperatureC.trim() !== '' ? Number(temperatureC) : undefined;
    const clampedBattery = Math.max(0, Math.min(100, Number(battery) || 0));
    const resolvedSignal = status === 'offline' ? 0 : Math.max(0, Math.min(100, Number(signalStrength) || 0));

    const payload: Device = {
      id: deviceId.trim() || `DT-${category === 'phone' ? 'PHN' : 'IOT'}-${Date.now().toString().slice(-4)}`,
      name: name.trim(),
      model: model.trim() || (category === 'phone' ? 'Standard Handset' : 'Smart Node v2'),
      category,
      subtype,
      status,
      battery: clampedBattery,
      signalStrength: resolvedSignal,
      networkType,
      osVersion: editingDevice?.osVersion ?? (category === 'phone' ? 'Android 15' : 'Firmware v3.0.1'),
      serialNumber: editingDevice?.serialNumber ?? `SN-DT-${Math.floor(100000 + Math.random() * 899999)}`,
      ownerName: ownerName.trim() || 'Assigned Operator',
      ownerRole: ownerRole.trim() || (category === 'phone' ? 'Authorized User' : 'Company Asset'),
      consentVerified: true,
      consentDate: editingDevice?.consentDate ?? nowIso.slice(0, 10),
      sharingPaused: editingDevice?.sharingPaused ?? false,
      lastLocationName: locationName.trim() || preset.location,
      zone,
      lastSeen: nowIso,
      temperatureC: numericTemp !== undefined && !Number.isNaN(numericTemp) ? numericTemp : undefined,
      humidityPct: editingDevice?.humidityPct,
      speedKmh: editingDevice?.speedKmh ?? 0,
      coords: { x: jitterX, y: jitterY, ...latLng },
      accuracyMeters: editingDevice?.accuracyMeters ?? (category === 'phone' ? 6 : 8),
      geofenceRadiusM: Number(geofenceRadiusM) || 400,
      locationHistory: editingDevice?.locationHistory?.length
        ? editingDevice.locationHistory
        : [
            {
              x: jitterX - 24,
              y: jitterY + 14,
              ...xyToLatLng(jitterX - 24, jitterY + 14),
              timestamp: new Date(Date.now() - 45 * 60_000).toISOString(),
              label: `Near ${zone}`,
              speedKmh: 12,
            },
            {
              x: jitterX,
              y: jitterY,
              ...latLng,
              timestamp: nowIso,
              label: locationName.trim() || preset.location,
              speedKmh: 0,
            },
          ],
      telemetryHistory: editingDevice?.telemetryHistory ?? [
        { time: '00:00', battery: Math.min(100, clampedBattery + 12), signal: resolvedSignal || 68, uptimePct: 98, ...(numericTemp !== undefined ? { tempC: numericTemp - 1.2 } : {}) },
        { time: '06:00', battery: Math.min(100, clampedBattery + 8), signal: resolvedSignal || 72, uptimePct: 99, ...(numericTemp !== undefined ? { tempC: numericTemp - 0.6 } : {}) },
        { time: '12:00', battery: Math.min(100, clampedBattery + 5), signal: resolvedSignal || 74, uptimePct: 99, ...(numericTemp !== undefined ? { tempC: numericTemp + 0.5 } : {}) },
        { time: '18:00', battery: Math.min(100, clampedBattery + 2), signal: resolvedSignal || 70, uptimePct: 97, ...(numericTemp !== undefined ? { tempC: numericTemp + 0.2 } : {}) },
        { time: 'Now', battery: clampedBattery, signal: resolvedSignal, uptimePct: status === 'offline' ? 0 : 99, ...(numericTemp !== undefined ? { tempC: numericTemp } : {}) },
      ],
      notes: notes.trim(),
    };

    onSave(payload, Boolean(editingDevice));
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="device-modal-title"
    >
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0C1425] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h2 id="device-modal-title" className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              {editingDevice ? 'Edit device' : 'Register device'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {editingDevice
                ? `Update profile and monitoring settings for ${editingDevice.id}`
                : 'Add an owned or consented phone or IoT node to your workspace.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="overflow-y-auto px-6 py-5 space-y-5">
          {error && (
            <div className="rounded-lg border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 px-4 py-2.5 text-sm text-red-700 dark:text-red-300">
              {error}
            </div>
          )}

          {/* Category Selector */}
          <div>
            <span className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Device category
            </span>
            <div className="grid grid-cols-2 gap-2 p-1 rounded-lg bg-slate-100 dark:bg-[#080F1E] border border-slate-200 dark:border-slate-800">
              {(['phone', 'iot'] as const).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleCategoryChange(cat)}
                  className={`py-2 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    category === cat
                      ? 'bg-white dark:bg-[#172542] text-blue-600 dark:text-blue-400 shadow-sm'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                  }`}
                >
                  {cat === 'phone' ? 'Phone / Mobile' : 'IoT Sensor / Tracker'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="dev-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Device name *
              </label>
              <input
                id="dev-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={category === 'phone' ? 'Samsung Galaxy Phone' : 'Smart GPS Tracker'}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                required
              />
            </div>

            <div>
              <label htmlFor="dev-model" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Model
              </label>
              <input
                id="dev-model"
                type="text"
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder={category === 'phone' ? 'Galaxy S24 FE' : 'TrackPro X5'}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            <div>
              <label htmlFor="dev-id" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Device ID
              </label>
              <input
                id="dev-id"
                type="text"
                value={deviceId}
                disabled={Boolean(editingDevice)}
                onChange={(e) => setDeviceId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] disabled:opacity-60 px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="dev-subtype" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Device type
              </label>
              <select
                id="dev-subtype"
                value={subtype}
                onChange={(e) => setSubtype(e.target.value as DeviceSubtype)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              >
                {category === 'phone' ? (
                  <option value="smartphone">Smartphone</option>
                ) : (
                  <>
                    <option value="gps_tracker">GPS Tracker</option>
                    <option value="vehicle_sensor">Vehicle Sensor</option>
                    <option value="home_sensor">Home Sensor</option>
                    <option value="temp_sensor">Temperature Sensor</option>
                    <option value="gateway">IoT Gateway</option>
                  </>
                )}
              </select>
            </div>

            <div>
              <label htmlFor="dev-status" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Status
              </label>
              <select
                id="dev-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as DeviceStatus)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              >
                <option value="online">Online</option>
                <option value="warning">Warning</option>
                <option value="offline">Offline</option>
              </select>
            </div>

            <div>
              <label htmlFor="dev-network" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Connectivity
              </label>
              <select
                id="dev-network"
                value={networkType}
                onChange={(e) => setNetworkType(e.target.value as Device['networkType'])}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              >
                <option value="5G">5G</option>
                <option value="4G LTE">4G LTE</option>
                <option value="Wi-Fi">Wi-Fi</option>
                <option value="LoRaWAN">LoRaWAN</option>
                <option value="NB-IoT">NB-IoT</option>
              </select>
            </div>

            <div>
              <label htmlFor="dev-battery" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Battery level ({battery}%)
              </label>
              <input
                id="dev-battery"
                type="range"
                min={0}
                max={100}
                value={battery}
                onChange={(e) => setBattery(Number(e.target.value))}
                className="w-full accent-blue-600 mt-2"
              />
            </div>

            <div>
              <label htmlFor="dev-signal" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Signal strength ({status === 'offline' ? 0 : signalStrength}%)
              </label>
              <input
                id="dev-signal"
                type="range"
                min={0}
                max={100}
                disabled={status === 'offline'}
                value={status === 'offline' ? 0 : signalStrength}
                onChange={(e) => setSignalStrength(Number(e.target.value))}
                className="w-full accent-emerald-600 mt-2 disabled:opacity-40"
              />
            </div>

            <div>
              <label htmlFor="dev-zone" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Zone
              </label>
              <select
                id="dev-zone"
                value={zone}
                onChange={(e) => handleZoneChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              >
                {ZONE_PRESETS.map((p) => (
                  <option key={p.zone} value={p.zone}>
                    {p.zone}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="dev-loc" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Last known location
              </label>
              <input
                id="dev-loc"
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="dev-owner" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Owner / Assigned unit
              </label>
              <input
                id="dev-owner"
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Alex Wanjiku or Fleet Van 02"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="dev-geofence" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Geofence (m)
                </label>
                <input
                  id="dev-geofence"
                  type="number"
                  min={100}
                  max={2000}
                  value={geofenceRadiusM}
                  onChange={(e) => setGeofenceRadiusM(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="dev-temp" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Temp (°C)
                </label>
                <input
                  id="dev-temp"
                  type="number"
                  step="0.1"
                  value={temperatureC}
                  onChange={(e) => setTemperatureC(e.target.value)}
                  placeholder="Optional"
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 font-mono text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label htmlFor="dev-notes" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Monitoring notes
            </label>
            <textarea
              id="dev-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional note about device placement or alert thresholds..."
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs leading-relaxed text-slate-600 dark:text-slate-400 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={consentVerified}
              onChange={(e) => setConsentVerified(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500"
            />
            <span>
              Confirm this device is owned by your organization or has explicit location-sharing consent recorded.
            </span>
          </label>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-200 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-medium text-white transition-colors cursor-pointer"
            >
              {editingDevice ? 'Save changes' : 'Add device'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
