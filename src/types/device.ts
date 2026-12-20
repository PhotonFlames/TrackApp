export type DeviceCategory = 'phone' | 'iot';

export type DeviceStatus = 'online' | 'offline' | 'warning';

export type DeviceSubtype =
  | 'smartphone'
  | 'gps_tracker'
  | 'vehicle_sensor'
  | 'home_sensor'
  | 'temp_sensor'
  | 'gateway';

export interface Coordinate {
  /** Normalized map canvas X (0 - 1000) */
  x: number;
  /** Normalized map canvas Y (0 - 640) */
  y: number;
  lat: number;
  lng: number;
}

export interface LocationPoint extends Coordinate {
  timestamp: string;
  label: string;
  speedKmh?: number;
}

export interface TelemetryPoint {
  time: string;
  battery: number;
  signal: number;
  tempC?: number;
  uptimePct: number;
}

export interface Device {
  id: string;
  name: string;
  model: string;
  category: DeviceCategory;
  subtype: DeviceSubtype;
  status: DeviceStatus;
  battery: number;
  signalStrength: number;
  networkType: '5G' | '4G LTE' | 'Wi-Fi' | 'LoRaWAN' | 'NB-IoT';
  osVersion: string;
  serialNumber: string;
  ownerName: string;
  ownerRole: string;
  consentVerified: boolean;
  consentDate: string;
  sharingPaused: boolean;
  lastLocationName: string;
  zone: string;
  lastSeen: string;
  temperatureC?: number;
  humidityPct?: number;
  speedKmh?: number;
  coords: Coordinate;
  accuracyMeters: number;
  locationHistory: LocationPoint[];
  telemetryHistory: TelemetryPoint[];
  geofenceRadiusM?: number;
  notes?: string;
}

export interface AlertItem {
  id: string;
  deviceId: string;
  deviceName: string;
  severity: 'critical' | 'warning' | 'info';
  title: string;
  description: string;
  timestamp: string;
  acknowledged: boolean;
  category: 'battery' | 'connectivity' | 'geofence' | 'temperature' | 'consent';
}

export interface GeofenceZone {
  id: string;
  name: string;
  description: string;
  x: number;
  y: number;
  radiusM: number;
  color: 'blue' | 'emerald' | 'amber' | 'violet';
  enabled: boolean;
  notifyOnEntry: boolean;
  notifyOnExit: boolean;
  createdAt: string;
}

export interface AlertRuleSettings {
  lowBatteryThreshold: number;
  highTempThresholdC: number;
  offlineTimeoutMinutes: number;
  geofenceAlertsEnabled: boolean;
  autoFlagLowBattery: boolean;
  autoFlagHighTemp: boolean;
  emailDigestEnabled: boolean;
  soundAlertsEnabled: boolean;
}

export interface AuditEvent {
  id: string;
  actor: string;
  action: string;
  target: string;
  timestamp: string;
  category: 'auth' | 'device' | 'alert' | 'geofence' | 'settings';
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: string;
  organization: string;
  avatarUrl: string;
}

export interface StoredAccount extends UserAccount {
  passwordHash: string;
  createdAt: string;
}

export type AppView =
  | 'dashboard'
  | 'map'
  | 'devices'
  | 'device-detail'
  | 'geofences'
  | 'reports'
  | 'alerts'
  | 'settings';
