import {
  AlertItem,
  AlertRuleSettings,
  AuditEvent,
  Device,
  GeofenceZone,
  UserAccount,
} from '../types/device';

export const MAP_WIDTH = 1000;
export const MAP_HEIGHT = 640;

export const MAP_BOUNDS = {
  minLat: -1.355,
  maxLat: -1.225,
  minLng: 36.735,
  maxLng: 36.935,
};

export function xyToLatLng(x: number, y: number): { lat: number; lng: number } {
  const clampedX = Math.max(0, Math.min(MAP_WIDTH, x));
  const clampedY = Math.max(0, Math.min(MAP_HEIGHT, y));
  const lng = MAP_BOUNDS.minLng + (clampedX / MAP_WIDTH) * (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng);
  const lat = MAP_BOUNDS.maxLat - (clampedY / MAP_HEIGHT) * (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat);
  return {
    lat: Number(lat.toFixed(5)),
    lng: Number(lng.toFixed(5)),
  };
}

export function latLngToXY(lat: number, lng: number): { x: number; y: number } {
  const x = ((lng - MAP_BOUNDS.minLng) / (MAP_BOUNDS.maxLng - MAP_BOUNDS.minLng)) * MAP_WIDTH;
  const y = ((MAP_BOUNDS.maxLat - lat) / (MAP_BOUNDS.maxLat - MAP_BOUNDS.minLat)) * MAP_HEIGHT;
  return {
    x: Math.max(20, Math.min(MAP_WIDTH - 20, x)),
    y: Math.max(20, Math.min(MAP_HEIGHT - 20, y)),
  };
}

/** Approximate meters between two map canvas points using linear lat/lng projection */
export function distanceMeters(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const s =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(R * 2 * Math.atan2(Math.sqrt(s), Math.sqrt(1 - s)));
}

const minutesAgo = (mins: number) => new Date(Date.now() - mins * 60_000).toISOString();
const hoursAgo = (hrs: number) => new Date(Date.now() - hrs * 3_600_000).toISOString();

function buildTelemetry(
  baseBattery: number,
  baseSignal: number,
  drainPerStep: number,
  tempBase?: number
) {
  const labels = ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', 'Now'];
  return labels.map((time, idx) => {
    const rev = labels.length - 1 - idx;
    const battery = Math.max(5, Math.min(100, Math.round(baseBattery + rev * drainPerStep)));
    const signalWave = [4, -6, 2, 5, -3, 1, 0][idx] ?? 0;
    const signal = Math.max(0, Math.min(100, Math.round(baseSignal + signalWave)));
    const tempWave = [-2.1, -1.8, 0.2, 1.9, 1.1, 0.4, 0][idx] ?? 0;
    return {
      time,
      battery,
      signal,
      ...(tempBase !== undefined ? { tempC: Number((tempBase + tempWave).toFixed(1)) } : {}),
      uptimePct: baseSignal === 0 && idx >= 5 ? 42 : Math.min(100, Math.max(78, 96 + (idx % 4))),
    };
  });
}

function makeCoord(x: number, y: number) {
  return { x, y, ...xyToLatLng(x, y) };
}

function makeHistory(points: Array<{ x: number; y: number; minsAgo: number; label: string; speedKmh?: number }>) {
  return points.map((p) => ({
    ...makeCoord(p.x, p.y),
    timestamp: minutesAgo(p.minsAgo),
    label: p.label,
    speedKmh: p.speedKmh,
  }));
}

export const OPERATOR_AVATAR = '/src/assets/images/avatar_operator_1797760739635.jpg';
export const LOGIN_BACKDROP = '/src/assets/images/login_command_backdrop_1797760739441.jpg';

export const DEFAULT_USER: UserAccount = {
  id: 'usr-01',
  name: 'Amara Ochieng',
  email: 'amara.ochieng@devicetrack.io',
  role: 'Fleet Operations Lead',
  organization: 'MetroLink Asset Ops',
  avatarUrl: OPERATOR_AVATAR,
};

export const DEFAULT_ALERT_RULES: AlertRuleSettings = {
  lowBatteryThreshold: 20,
  highTempThresholdC: 28,
  offlineTimeoutMinutes: 30,
  geofenceAlertsEnabled: true,
  autoFlagLowBattery: true,
  autoFlagHighTemp: true,
  emailDigestEnabled: true,
  soundAlertsEnabled: false,
};

export const INITIAL_GEOFENCES: GeofenceZone[] = [
  {
    id: 'GF-01',
    name: 'Westlands HQ Campus',
    description: 'Primary operations office and authorized mobile handset zone.',
    x: 332,
    y: 212,
    radiusM: 650,
    color: 'blue',
    enabled: true,
    notifyOnEntry: false,
    notifyOnExit: true,
    createdAt: '2026-08-14',
  },
  {
    id: 'GF-02',
    name: 'Central Business District',
    description: 'Field engineering & survey handset working perimeter.',
    x: 472,
    y: 286,
    radiusM: 750,
    color: 'emerald',
    enabled: true,
    notifyOnEntry: true,
    notifyOnExit: true,
    createdAt: '2026-09-01',
  },
  {
    id: 'GF-03',
    name: 'Industrial Area Depot',
    description: 'Cold room and thermal sensor storage compound.',
    x: 590,
    y: 356,
    radiusM: 600,
    color: 'amber',
    enabled: true,
    notifyOnEntry: true,
    notifyOnExit: true,
    createdAt: '2026-07-12',
  },
  {
    id: 'GF-04',
    name: 'East Cargo Terminal',
    description: 'High-priority cold chain transit checkpoint.',
    x: 812,
    y: 492,
    radiusM: 700,
    color: 'violet',
    enabled: true,
    notifyOnEntry: true,
    notifyOnExit: false,
    createdAt: '2026-09-18',
  },
];

export const INITIAL_DEVICES: Device[] = [
  {
    id: 'DT-PHN-1042',
    name: 'Samsung Galaxy Phone',
    model: 'Galaxy S24 Ultra',
    category: 'phone',
    subtype: 'smartphone',
    status: 'online',
    battery: 84,
    signalStrength: 92,
    networkType: '5G',
    osVersion: 'Android 15 · One UI 7',
    serialNumber: 'SN-SMG-928K-4019',
    ownerName: 'Amara Ochieng',
    ownerRole: 'Operations Lead',
    consentVerified: true,
    consentDate: '2026-08-14',
    sharingPaused: false,
    lastLocationName: 'Westlands Business Hub',
    zone: 'Westlands',
    lastSeen: minutesAgo(1),
    speedKmh: 0,
    coords: makeCoord(332, 212),
    accuracyMeters: 6,
    geofenceRadiusM: 400,
    locationHistory: makeHistory([
      { x: 185, y: 278, minsAgo: 210, label: 'Lavington Green', speedKmh: 28 },
      { x: 244, y: 256, minsAgo: 155, label: 'Waiyaki Way West', speedKmh: 42 },
      { x: 288, y: 234, minsAgo: 98, label: 'Sarit Junction', speedKmh: 21 },
      { x: 315, y: 221, minsAgo: 40, label: 'Ring Road Westlands', speedKmh: 12 },
      { x: 332, y: 212, minsAgo: 1, label: 'Westlands Business Hub', speedKmh: 0 },
    ]),
    telemetryHistory: buildTelemetry(84, 92, 2.2),
    notes: 'Primary consented field-operations handset with geofence enabled around Westlands HQ.',
  },
  {
    id: 'DT-PHN-1088',
    name: 'Infinix Phone',
    model: 'Infinix Note 40 Pro',
    category: 'phone',
    subtype: 'smartphone',
    status: 'online',
    battery: 62,
    signalStrength: 79,
    networkType: '4G LTE',
    osVersion: 'Android 14 · XOS 14',
    serialNumber: 'SN-INF-40P-8832',
    ownerName: 'David Kamau',
    ownerRole: 'Field Coordinator',
    consentVerified: true,
    consentDate: '2026-09-02',
    sharingPaused: false,
    lastLocationName: 'Kilimani Regional Office',
    zone: 'Kilimani',
    lastSeen: minutesAgo(2),
    speedKmh: 8,
    coords: makeCoord(286, 338),
    accuracyMeters: 9,
    geofenceRadiusM: 500,
    locationHistory: makeHistory([
      { x: 408, y: 314, minsAgo: 195, label: 'City Center Plaza', speedKmh: 24 },
      { x: 365, y: 325, minsAgo: 140, label: 'Ngong Road East', speedKmh: 31 },
      { x: 324, y: 332, minsAgo: 85, label: 'Yaya Crossing', speedKmh: 14 },
      { x: 299, y: 335, minsAgo: 32, label: 'Argwings Kodhek Rd', speedKmh: 11 },
      { x: 286, y: 338, minsAgo: 2, label: 'Kilimani Regional Office', speedKmh: 8 },
    ]),
    telemetryHistory: buildTelemetry(62, 79, 4.1),
    notes: 'Assigned to Kilimani field coordination shift; location sharing verified by employee.',
  },
  {
    id: 'DT-PHN-1104',
    name: 'iPhone',
    model: 'iPhone 15 Pro',
    category: 'phone',
    subtype: 'smartphone',
    status: 'warning',
    battery: 18,
    signalStrength: 68,
    networkType: '5G',
    osVersion: 'iOS 18.2',
    serialNumber: 'SN-APL-15P-7194',
    ownerName: 'Grace Mwangi',
    ownerRole: 'Compliance Inspector',
    consentVerified: true,
    consentDate: '2026-07-21',
    sharingPaused: false,
    lastLocationName: 'Upper Hill Financial Tower',
    zone: 'Upper Hill',
    lastSeen: minutesAgo(4),
    speedKmh: 0,
    coords: makeCoord(418, 368),
    accuracyMeters: 7,
    geofenceRadiusM: 350,
    locationHistory: makeHistory([
      { x: 472, y: 285, minsAgo: 180, label: 'Parklands Avenue', speedKmh: 36 },
      { x: 454, y: 312, minsAgo: 130, label: 'Kenyatta Ave Roundabout', speedKmh: 19 },
      { x: 438, y: 342, minsAgo: 70, label: 'Haile Selassie Rd', speedKmh: 15 },
      { x: 425, y: 359, minsAgo: 24, label: 'Hospital Road', speedKmh: 6 },
      { x: 418, y: 368, minsAgo: 4, label: 'Upper Hill Financial Tower', speedKmh: 0 },
    ]),
    telemetryHistory: buildTelemetry(18, 68, 9.5),
    notes: 'Low battery warning triggered below 20% threshold. Charging reminder sent.',
  },
  {
    id: 'DT-IOT-2019',
    name: 'Smart GPS Tracker',
    model: 'TrackPro X4 Solar',
    category: 'iot',
    subtype: 'gps_tracker',
    status: 'online',
    battery: 91,
    signalStrength: 88,
    networkType: '4G LTE',
    osVersion: 'Firmware v4.2.1',
    serialNumber: 'SN-TPX-4001-2019',
    ownerName: 'Fleet Logistics Unit 04',
    ownerRole: 'Company Asset',
    consentVerified: true,
    consentDate: '2026-06-11',
    sharingPaused: false,
    lastLocationName: 'Mombasa Road Corridor',
    zone: 'South C / Highway',
    lastSeen: minutesAgo(1),
    speedKmh: 58,
    coords: makeCoord(612, 466),
    accuracyMeters: 4,
    geofenceRadiusM: 600,
    locationHistory: makeHistory([
      { x: 488, y: 404, minsAgo: 110, label: 'Nyayo Stadium Junction', speedKmh: 45 },
      { x: 526, y: 423, minsAgo: 80, label: 'Bellevue Interchange', speedKmh: 54 },
      { x: 558, y: 441, minsAgo: 48, label: 'South C Bypass', speedKmh: 62 },
      { x: 586, y: 454, minsAgo: 20, label: 'Imara Daima Approach', speedKmh: 59 },
      { x: 612, y: 466, minsAgo: 1, label: 'Mombasa Road Corridor', speedKmh: 58 },
    ]),
    telemetryHistory: buildTelemetry(91, 88, 1.1),
    notes: 'Solar-assisted high-precision GPS beacon mounted on delivery cargo crate #04.',
  },
  {
    id: 'DT-IOT-2045',
    name: 'Smart Vehicle Sensor',
    model: 'FleetOBD-V8 Telemetry',
    category: 'iot',
    subtype: 'vehicle_sensor',
    status: 'online',
    battery: 78,
    signalStrength: 85,
    networkType: '4G LTE',
    osVersion: 'Firmware v2.9.0',
    serialNumber: 'SN-OBD-V800-2045',
    ownerName: 'Service Van KDK-412B',
    ownerRole: 'Fleet Vehicle',
    consentVerified: true,
    consentDate: '2026-05-19',
    sharingPaused: false,
    lastLocationName: 'Thika Highway North',
    zone: 'Roysambu Corridor',
    lastSeen: minutesAgo(1),
    speedKmh: 64,
    temperatureC: 24.6,
    coords: makeCoord(628, 146),
    accuracyMeters: 5,
    geofenceRadiusM: 700,
    locationHistory: makeHistory([
      { x: 506, y: 236, minsAgo: 120, label: 'Museum Hill Ramp', speedKmh: 38 },
      { x: 538, y: 208, minsAgo: 86, label: 'Pangani Interchange', speedKmh: 49 },
      { x: 569, y: 186, minsAgo: 55, label: 'Muthaiga North', speedKmh: 61 },
      { x: 598, y: 164, minsAgo: 26, label: 'Kasarani Approach', speedKmh: 66 },
      { x: 628, y: 146, minsAgo: 1, label: 'Thika Highway North', speedKmh: 64 },
    ]),
    telemetryHistory: buildTelemetry(78, 85, 1.8, 24.6),
    notes: 'OBD-II diagnostics and consented fleet routing sensor on maintenance van KDK-412B.',
  },
  {
    id: 'DT-IOT-2071',
    name: 'Smart Home Sensor',
    model: 'SafeHome Hub Node 3',
    category: 'iot',
    subtype: 'home_sensor',
    status: 'offline',
    battery: 14,
    signalStrength: 0,
    networkType: 'Wi-Fi',
    osVersion: 'Firmware v3.1.4',
    serialNumber: 'SN-SHN-3104-2071',
    ownerName: 'Amara Ochieng',
    ownerRole: 'Personal Residence',
    consentVerified: true,
    consentDate: '2026-04-08',
    sharingPaused: false,
    lastLocationName: 'Karen Residence Gate',
    zone: 'Karen',
    lastSeen: hoursAgo(3.5),
    temperatureC: 21.8,
    humidityPct: 54,
    coords: makeCoord(152, 476),
    accuracyMeters: 12,
    locationHistory: makeHistory([
      { x: 152, y: 476, minsAgo: 1440, label: 'Karen Residence Gate', speedKmh: 0 },
      { x: 152, y: 476, minsAgo: 720, label: 'Karen Residence Gate', speedKmh: 0 },
      { x: 152, y: 476, minsAgo: 210, label: 'Last Heartbeat Received', speedKmh: 0 },
    ]),
    telemetryHistory: buildTelemetry(14, 0, 5.2, 21.8),
    notes: 'Lost Wi-Fi heartbeat 3.5 hours ago — check local power or router connectivity.',
  },
  {
    id: 'DT-IOT-2093',
    name: 'Temperature Sensor',
    model: 'ThermoGuard T2 Pro',
    category: 'iot',
    subtype: 'temp_sensor',
    status: 'warning',
    battery: 56,
    signalStrength: 74,
    networkType: 'LoRaWAN',
    osVersion: 'Firmware v1.8.6',
    serialNumber: 'SN-TGP-2093-88A',
    ownerName: 'Depot Cold Room B',
    ownerRole: 'Environmental Node',
    consentVerified: true,
    consentDate: '2026-03-27',
    sharingPaused: false,
    lastLocationName: 'Industrial Area Depot',
    zone: 'Industrial Area',
    lastSeen: minutesAgo(3),
    temperatureC: 31.4,
    humidityPct: 68,
    coords: makeCoord(590, 356),
    accuracyMeters: 8,
    locationHistory: makeHistory([
      { x: 590, y: 356, minsAgo: 720, label: 'Industrial Area Depot', speedKmh: 0 },
      { x: 590, y: 356, minsAgo: 180, label: 'Industrial Area Depot', speedKmh: 0 },
      { x: 590, y: 356, minsAgo: 3, label: 'Thermal Threshold Alert', speedKmh: 0 },
    ]),
    telemetryHistory: buildTelemetry(56, 74, 2.5, 31.4),
    notes: 'Temperature crossed the configured 28.0°C warning threshold inside Bay B storage.',
  },
  {
    id: 'DT-PHN-1139',
    name: 'Samsung Galaxy Phone',
    model: 'Galaxy A55 (Unit 07)',
    category: 'phone',
    subtype: 'smartphone',
    status: 'online',
    battery: 73,
    signalStrength: 90,
    networkType: '5G',
    osVersion: 'Android 14 · One UI 6.1',
    serialNumber: 'SN-SMG-A550-1139',
    ownerName: 'Brian Njoroge',
    ownerRole: 'Survey Engineer',
    consentVerified: true,
    consentDate: '2026-10-03',
    sharingPaused: false,
    lastLocationName: 'CBD Kenyatta Avenue',
    zone: 'Central Business District',
    lastSeen: minutesAgo(1),
    speedKmh: 4,
    coords: makeCoord(478, 286),
    accuracyMeters: 5,
    geofenceRadiusM: 300,
    locationHistory: makeHistory([
      { x: 432, y: 245, minsAgo: 140, label: 'University Way', speedKmh: 9 },
      { x: 454, y: 263, minsAgo: 92, label: 'Moi Avenue North', speedKmh: 5 },
      { x: 468, y: 278, minsAgo: 34, label: 'Kimathi Street', speedKmh: 4 },
      { x: 478, y: 286, minsAgo: 1, label: 'CBD Kenyatta Avenue', speedKmh: 4 },
    ]),
    telemetryHistory: buildTelemetry(73, 90, 3.0),
    notes: 'Active shift device for urban infrastructure asset auditing.',
  },
  {
    id: 'DT-IOT-2114',
    name: 'Smart GPS Tracker',
    model: 'AssetTag Mini LTE',
    category: 'iot',
    subtype: 'gps_tracker',
    status: 'offline',
    battery: 6,
    signalStrength: 0,
    networkType: 'NB-IoT',
    osVersion: 'Firmware v2.0.2',
    serialNumber: 'SN-ATM-2114-50C',
    ownerName: 'Equipment Case #12',
    ownerRole: 'Portable Asset',
    consentVerified: true,
    consentDate: '2026-08-29',
    sharingPaused: false,
    lastLocationName: 'Eastleigh Logistics Annex',
    zone: 'Eastleigh',
    lastSeen: hoursAgo(6.2),
    coords: makeCoord(706, 268),
    accuracyMeters: 18,
    locationHistory: makeHistory([
      { x: 642, y: 286, minsAgo: 560, label: 'Juja Road Entry', speedKmh: 28 },
      { x: 678, y: 276, minsAgo: 460, label: 'Eastleigh Main Gate', speedKmh: 16 },
      { x: 706, y: 268, minsAgo: 372, label: 'Eastleigh Logistics Annex', speedKmh: 0 },
    ]),
    telemetryHistory: buildTelemetry(6, 0, 6.0),
    notes: 'Battery depleted after prolonged standby. Scheduled for recharge pickup.',
  },
  {
    id: 'DT-IOT-2156',
    name: 'Temperature Sensor',
    model: 'ColdChain Probe C4',
    category: 'iot',
    subtype: 'temp_sensor',
    status: 'online',
    battery: 96,
    signalStrength: 94,
    networkType: 'LoRaWAN',
    osVersion: 'Firmware v3.4.0',
    serialNumber: 'SN-CCP-2156-90E',
    ownerName: 'Airport Cargo Gate 3',
    ownerRole: 'Cold Chain Unit',
    consentVerified: true,
    consentDate: '2026-09-18',
    sharingPaused: false,
    lastLocationName: 'East Cargo Terminal',
    zone: 'Airport East',
    lastSeen: minutesAgo(2),
    temperatureC: 4.2,
    humidityPct: 48,
    coords: makeCoord(812, 492),
    accuracyMeters: 6,
    locationHistory: makeHistory([
      { x: 812, y: 492, minsAgo: 480, label: 'East Cargo Terminal', speedKmh: 0 },
      { x: 812, y: 492, minsAgo: 2, label: 'East Cargo Terminal', speedKmh: 0 },
    ]),
    telemetryHistory: buildTelemetry(96, 94, 0.5, 4.2),
    notes: 'Holding steady inside optimal 2°C – 6°C refrigerated band.',
  },
];

export const INITIAL_ALERTS: AlertItem[] = [
  {
    id: 'ALT-901',
    deviceId: 'DT-IOT-2093',
    deviceName: 'Temperature Sensor',
    severity: 'warning',
    title: 'Temperature threshold exceeded',
    description: 'ThermoGuard T2 Pro reported 31.4°C in Industrial Area Depot (limit: 28.0°C).',
    timestamp: minutesAgo(3),
    acknowledged: false,
    category: 'temperature',
  },
  {
    id: 'ALT-902',
    deviceId: 'DT-PHN-1104',
    deviceName: 'iPhone',
    severity: 'warning',
    title: 'Low battery level (18%)',
    description: 'iPhone 15 Pro dropped below 20% charge while stationed at Upper Hill Financial Tower.',
    timestamp: minutesAgo(14),
    acknowledged: false,
    category: 'battery',
  },
  {
    id: 'ALT-903',
    deviceId: 'DT-IOT-2071',
    deviceName: 'Smart Home Sensor',
    severity: 'critical',
    title: 'Device heartbeat lost',
    description: 'SafeHome Hub Node 3 has been offline for 3h 30m at Karen Residence Gate.',
    timestamp: hoursAgo(3.5),
    acknowledged: false,
    category: 'connectivity',
  },
  {
    id: 'ALT-904',
    deviceId: 'DT-IOT-2114',
    deviceName: 'Smart GPS Tracker',
    severity: 'critical',
    title: 'Critical battery & offline',
    description: 'AssetTag Mini LTE last reported 6% charge at Eastleigh Logistics Annex before disconnecting.',
    timestamp: hoursAgo(6.2),
    acknowledged: false,
    category: 'battery',
  },
  {
    id: 'ALT-905',
    deviceId: 'DT-IOT-2019',
    deviceName: 'Smart GPS Tracker',
    severity: 'info',
    title: 'Geofence corridor check-in',
    description: 'TrackPro X4 Solar entered authorized Mombasa Road Corridor route on schedule.',
    timestamp: minutesAgo(42),
    acknowledged: true,
    category: 'geofence',
  },
];

export const INITIAL_AUDIT_LOG: AuditEvent[] = [
  {
    id: 'AUD-101',
    actor: 'Amara Ochieng',
    action: 'Verified consent record',
    target: 'Samsung Galaxy Phone (DT-PHN-1139)',
    timestamp: hoursAgo(2),
    category: 'device',
  },
  {
    id: 'AUD-102',
    actor: 'Alert Engine',
    action: 'Triggered thermal warning',
    target: 'Temperature Sensor (DT-IOT-2093)',
    timestamp: minutesAgo(3),
    category: 'alert',
  },
  {
    id: 'AUD-103',
    actor: 'Amara Ochieng',
    action: 'Acknowledged geofence event',
    target: 'Smart GPS Tracker (DT-IOT-2019)',
    timestamp: minutesAgo(42),
    category: 'geofence',
  },
  {
    id: 'AUD-104',
    actor: 'System Policy',
    action: 'Updated alert threshold check',
    target: 'Battery < 20% rule',
    timestamp: hoursAgo(5),
    category: 'settings',
  },
];

export const CONNECTIVITY_HISTORY_24H = [
  { hour: '00:00', online: 8, offline: 2, warnings: 1, pings: 410 },
  { hour: '02:00', online: 8, offline: 2, warnings: 0, pings: 392 },
  { hour: '04:00', online: 7, offline: 3, warnings: 1, pings: 368 },
  { hour: '06:00', online: 8, offline: 2, warnings: 1, pings: 445 },
  { hour: '08:00', online: 9, offline: 1, warnings: 1, pings: 580 },
  { hour: '10:00', online: 9, offline: 1, warnings: 2, pings: 624 },
  { hour: '12:00', online: 8, offline: 2, warnings: 2, pings: 612 },
  { hour: '14:00', online: 8, offline: 2, warnings: 1, pings: 590 },
  { hour: '16:00', online: 8, offline: 2, warnings: 2, pings: 642 },
  { hour: '18:00', online: 7, offline: 3, warnings: 2, pings: 548 },
  { hour: '20:00', online: 6, offline: 2, warnings: 2, pings: 515 },
  { hour: '22:00', online: 6, offline: 2, warnings: 2, pings: 486 },
];

export const WEEKLY_ACTIVITY = [
  { day: 'Mon', phones: 1840, iot: 3120 },
  { day: 'Tue', phones: 1960, iot: 3290 },
  { day: 'Wed', phones: 2110, iot: 3440 },
  { day: 'Thu', phones: 2040, iot: 3380 },
  { day: 'Fri', phones: 2290, iot: 3610 },
  { day: 'Sat', phones: 1620, iot: 2980 },
  { day: 'Sun', phones: 1490, iot: 2860 },
];

export const MONTHLY_UPTIME_TREND = [
  { period: 'Wk 1', uptime: 98.4, alerts: 6 },
  { period: 'Wk 2', uptime: 99.1, alerts: 4 },
  { period: 'Wk 3', uptime: 97.8, alerts: 9 },
  { period: 'Wk 4', uptime: 99.4, alerts: 5 },
];

export function formatRelativeTime(isoString: string): string {
  const diffMs = Math.max(0, Date.now() - new Date(isoString).getTime());
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) {
    const remMins = mins % 60;
    return remMins > 0 ? `${hrs}h ${remMins}m ago` : `${hrs}h ago`;
  }
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

export function formatClockTime(isoString: string): string {
  return new Date(isoString).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

export function getSubtypeLabel(subtype: Device['subtype']): string {
  switch (subtype) {
    case 'smartphone':
      return 'Smartphone';
    case 'gps_tracker':
      return 'GPS Tracker';
    case 'vehicle_sensor':
      return 'Vehicle Sensor';
    case 'home_sensor':
      return 'Home Sensor';
    case 'temp_sensor':
      return 'Temperature Sensor';
    case 'gateway':
      return 'IoT Gateway';
  }
}

export async function hashPassword(plain: string): Promise<string> {
  if (typeof crypto !== 'undefined' && crypto.subtle) {
    const data = new TextEncoder().encode(`dt::${plain}`);
    const digest = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  // Fallback deterministic digest if Web Crypto is unavailable
  let h = 2166136261;
  for (let i = 0; i < plain.length; i++) {
    h ^= plain.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fb_${(h >>> 0).toString(16)}`;
}
