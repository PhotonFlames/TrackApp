import { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  Bell,
  ChevronLeft,
  ChevronRight,
  Cpu,
  LayoutDashboard,
  LogOut,
  Map as MapIcon,
  Menu,
  Moon,
  Plus,
  Radar,
  Search,
  Settings,
  Smartphone,
  Sun,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import { AlertsView, SettingsView } from './components/AlertsAndSettings';
import { AuthPage } from './components/AuthPage';
import { BrandLogo } from './components/BrandLogo';
import { CommandPalette } from './components/CommandPalette';
import { DeviceDetailView } from './components/DeviceDetailView';
import { DeviceMap } from './components/DeviceMap';
import { DeviceModal } from './components/DeviceModal';
import { DeviceTable } from './components/DeviceTable';
import { ConnectivityHistoryChart, DeviceActivityChart } from './components/FleetCharts';
import { GeofencesView } from './components/GeofencesView';
import { ReportsView } from './components/ReportsView';
import { StatusIndicator } from './components/StatusIndicator';
import {
  DEFAULT_ALERT_RULES,
  DEFAULT_USER,
  hashPassword,
  INITIAL_ALERTS,
  INITIAL_AUDIT_LOG,
  INITIAL_DEVICES,
  INITIAL_GEOFENCES,
  MAP_HEIGHT,
  MAP_WIDTH,
  xyToLatLng,
} from './data/mockData';
import {
  AlertItem,
  AlertRuleSettings,
  AppView,
  AuditEvent,
  Device,
  DeviceStatus,
  GeofenceZone,
  StoredAccount,
  UserAccount,
} from './types/device';

const STORAGE_KEYS = {
  theme: 'devicetrack_theme',
  user: 'devicetrack_user',
  accounts: 'devicetrack_accounts_v1',
  devices: 'devicetrack_devices_v1',
  alerts: 'devicetrack_alerts_v1',
  geofences: 'devicetrack_geofences_v1',
  rules: 'devicetrack_rules_v1',
  audit: 'devicetrack_audit_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [isDark, setIsDark] = useState<boolean>(() => {
    const stored = localStorage.getItem(STORAGE_KEYS.theme);
    return stored ? stored === 'dark' : true;
  });

  const [accounts, setAccounts] = useState<StoredAccount[]>(() =>
    readStorage<StoredAccount[]>(STORAGE_KEYS.accounts, [])
  );

  const [user, setUser] = useState<UserAccount | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEYS.user);
      return saved ? (JSON.parse(saved) as UserAccount) : null;
    } catch {
      return null;
    }
  });

  const [devices, setDevices] = useState<Device[]>(() =>
    readStorage<Device[]>(STORAGE_KEYS.devices, INITIAL_DEVICES)
  );
  const [alerts, setAlerts] = useState<AlertItem[]>(() =>
    readStorage<AlertItem[]>(STORAGE_KEYS.alerts, INITIAL_ALERTS)
  );
  const [geofences, setGeofences] = useState<GeofenceZone[]>(() =>
    readStorage<GeofenceZone[]>(STORAGE_KEYS.geofences, INITIAL_GEOFENCES)
  );
  const [alertRules, setAlertRules] = useState<AlertRuleSettings>(() =>
    readStorage<AlertRuleSettings>(STORAGE_KEYS.rules, DEFAULT_ALERT_RULES)
  );
  const [auditLog, setAuditLog] = useState<AuditEvent[]>(() =>
    readStorage<AuditEvent[]>(STORAGE_KEYS.audit, INITIAL_AUDIT_LOG)
  );

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedDeviceId, setSelectedDeviceId] = useState<string | null>(INITIAL_DEVICES[0]?.id ?? null);
  const [mapFocusId, setMapFocusId] = useState<string | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [liveSimulation, setLiveSimulation] = useState(true);

  const [modalOpen, setModalOpen] = useState(false);
  const [commandOpen, setCommandOpen] = useState(false);
  const [editingDevice, setEditingDevice] = useState<Device | null>(null);
  const [deviceToRemove, setDeviceToRemove] = useState<Device | null>(null);
  const [bulkRemoveIds, setBulkRemoveIds] = useState<string[] | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  // Seed default workspace account with hashed password if directory is empty
  useEffect(() => {
    let active = true;
    if (accounts.length === 0) {
      hashPassword('DeviceTrack2026!').then((passwordHash) => {
        if (!active) return;
        const seeded: StoredAccount = {
          ...DEFAULT_USER,
          passwordHash,
          createdAt: new Date().toISOString(),
        };
        setAccounts([seeded]);
      });
    }
    return () => {
      active = false;
    };
  }, [accounts.length]);

  // Global keyboard shortcuts (Cmd/Ctrl+K quick search, Escape closes dialogs)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        if (user) {
          e.preventDefault();
          setCommandOpen((o) => !o);
        }
      } else if (e.key === 'Escape') {
        setCommandOpen(false);
        setModalOpen(false);
        setDeviceToRemove(null);
        setBulkRemoveIds(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [user]);

  // Sync Tailwind v4 .dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
    localStorage.setItem(STORAGE_KEYS.theme, isDark ? 'dark' : 'light');
  }, [isDark]);

  // Persist workspace data
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.accounts, JSON.stringify(accounts));
    } catch { /* ignore */ }
  }, [accounts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.devices, JSON.stringify(devices));
    } catch { /* ignore */ }
  }, [devices]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.alerts, JSON.stringify(alerts));
    } catch { /* ignore */ }
  }, [alerts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.geofences, JSON.stringify(geofences));
    } catch { /* ignore */ }
  }, [geofences]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.rules, JSON.stringify(alertRules));
    } catch { /* ignore */ }
  }, [alertRules]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.audit, JSON.stringify(auditLog));
    } catch { /* ignore */ }
  }, [auditLog]);

  // Periodic live position updates for moving devices
  useEffect(() => {
    if (!user || !liveSimulation) return;
    const interval = window.setInterval(() => {
      setDevices((prev) =>
        prev.map((d) => {
          if (d.status !== 'online' || d.sharingPaused) return d;
          if ((d.speedKmh ?? 0) <= 5) return d;
          const dx = Math.round((Math.random() - 0.5) * 10);
          const dy = Math.round((Math.random() - 0.5) * 8);
          const nextX = Math.max(40, Math.min(MAP_WIDTH - 40, d.coords.x + dx));
          const nextY = Math.max(40, Math.min(MAP_HEIGHT - 40, d.coords.y + dy));
          const latLng = xyToLatLng(nextX, nextY);
          const nowIso = new Date().toISOString();
          return {
            ...d,
            coords: { x: nextX, y: nextY, ...latLng },
            lastSeen: nowIso,
            locationHistory: [
              ...d.locationHistory.slice(-7),
              {
                x: nextX,
                y: nextY,
                ...latLng,
                timestamp: nowIso,
                label: d.lastLocationName,
                speedKmh: d.speedKmh,
              },
            ],
          };
        })
      );
    }, 6000);
    return () => window.clearInterval(interval);
  }, [user, liveSimulation]);

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => {
      setToast((curr) => (curr === message ? null : curr));
    }, 2800);
  };

  const logAudit = (action: string, target: string, category: AuditEvent['category']) => {
    const entry: AuditEvent = {
      id: `AUD-${Date.now().toString().slice(-5)}`,
      actor: user?.name ?? 'System',
      action,
      target,
      timestamp: new Date().toISOString(),
      category,
    };
    setAuditLog((prev) => [entry, ...prev].slice(0, 50));
  };

  const metrics = useMemo(() => {
    const total = devices.length;
    const online = devices.filter((d) => d.status === 'online').length;
    const offline = devices.filter((d) => d.status === 'offline').length;
    const warnings = devices.filter((d) => d.status === 'warning').length;
    const phones = devices.filter((d) => d.category === 'phone').length;
    const iot = devices.filter((d) => d.category === 'iot').length;
    const activeAlerts = alerts.filter((a) => !a.acknowledged).length;
    return { total, online, offline, warnings, phones, iot, activeAlerts };
  }, [devices, alerts]);

  const selectedDevice = useMemo(
    () => devices.find((d) => d.id === selectedDeviceId) ?? null,
    [devices, selectedDeviceId]
  );

  // Auth handlers
  const handleAuthenticate = (account: UserAccount, remember: boolean) => {
    setUser(account);
    if (remember) localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(account));
    else localStorage.removeItem(STORAGE_KEYS.user);
    setActiveView('dashboard');
    logAudit('Signed in to workspace', account.email, 'auth');
  };

  const handleRegisterAccount = (newAccount: StoredAccount) => {
    setAccounts((prev) => [...prev, newAccount]);
    showToast(`Account created for ${newAccount.name}`);
  };

  const handleResetPassword = (email: string, newPasswordHash: string): boolean => {
    const exists = accounts.some((a) => a.email.toLowerCase() === email.toLowerCase());
    if (!exists) return false;
    setAccounts((prev) =>
      prev.map((a) =>
        a.email.toLowerCase() === email.toLowerCase() ? { ...a, passwordHash: newPasswordHash } : a
      )
    );
    return true;
  };

  const handleUpdateProfile = (updates: Partial<UserAccount>) => {
    if (!user) return;
    const nextUser = { ...user, ...updates };
    setUser(nextUser);
    if (localStorage.getItem(STORAGE_KEYS.user)) {
      localStorage.setItem(STORAGE_KEYS.user, JSON.stringify(nextUser));
    }
    setAccounts((prev) =>
      prev.map((a) => (a.id === user.id || a.email === user.email ? { ...a, ...updates } : a))
    );
    logAudit('Updated operator profile', nextUser.name, 'settings');
    showToast('Profile saved');
  };

  const handleChangePassword = (currentHash: string, newHash: string): boolean => {
    if (!user) return false;
    const acc = accounts.find((a) => a.id === user.id || a.email === user.email);
    if (!acc || acc.passwordHash !== currentHash) return false;
    setAccounts((prev) =>
      prev.map((a) => (a.id === acc.id ? { ...a, passwordHash: newHash } : a))
    );
    logAudit('Changed account password', user.email, 'auth');
    return true;
  };

  const handleSignOut = () => {
    setUser(null);
    localStorage.removeItem(STORAGE_KEYS.user);
    setMobileMenuOpen(false);
    setCommandOpen(false);
  };

  // Device CRUD + Automated Alert Rule Evaluation
  const evaluateRulesForDevice = (dev: Device): { nextDevice: Device; generated: AlertItem[] } => {
    const generated: AlertItem[] = [];
    let status = dev.status;
    const nowIso = new Date().toISOString();

    if (alertRules.autoFlagLowBattery && dev.battery <= alertRules.lowBatteryThreshold && dev.status !== 'offline') {
      status = 'warning';
      generated.push({
        id: `ALT-${Date.now().toString().slice(-4)}-B`,
        deviceId: dev.id,
        deviceName: dev.name,
        severity: dev.battery <= 10 ? 'critical' : 'warning',
        title: `Low battery level (${dev.battery}%)`,
        description: `${dev.name} fell below your ${alertRules.lowBatteryThreshold}% low-battery threshold at ${dev.lastLocationName}.`,
        timestamp: nowIso,
        acknowledged: false,
        category: 'battery',
      });
    }

    if (
      alertRules.autoFlagHighTemp &&
      dev.temperatureC !== undefined &&
      dev.temperatureC >= alertRules.highTempThresholdC
    ) {
      if (status !== 'offline') status = 'warning';
      generated.push({
        id: `ALT-${Date.now().toString().slice(-4)}-T`,
        deviceId: dev.id,
        deviceName: dev.name,
        severity: dev.temperatureC >= alertRules.highTempThresholdC + 5 ? 'critical' : 'warning',
        title: `Temperature threshold exceeded (${dev.temperatureC.toFixed(1)}°C)`,
        description: `${dev.name} crossed the ${alertRules.highTempThresholdC}°C thermal limit at ${dev.lastLocationName}.`,
        timestamp: nowIso,
        acknowledged: false,
        category: 'temperature',
      });
    }

    return { nextDevice: { ...dev, status }, generated };
  };

  const handleSaveDevice = (saved: Device, isEdit: boolean) => {
    const { nextDevice, generated } = evaluateRulesForDevice(saved);
    if (isEdit) {
      setDevices((prev) => prev.map((d) => (d.id === nextDevice.id ? nextDevice : d)));
      logAudit('Updated device', `${nextDevice.name} (${nextDevice.id})`, 'device');
      showToast(`Updated ${nextDevice.name}`);
    } else {
      setDevices((prev) => [nextDevice, ...prev]);
      logAudit('Registered device', `${nextDevice.name} (${nextDevice.id})`, 'device');
      showToast(`Added ${nextDevice.name}`);
    }
    if (generated.length > 0) {
      setAlerts((prev) => [...generated, ...prev]);
    }
    setEditingDevice(null);
  };

  const handleConfirmRemove = () => {
    if (!deviceToRemove) return;
    const target = deviceToRemove;
    setDevices((prev) => prev.filter((d) => d.id !== target.id));
    setAlerts((prev) => prev.filter((a) => a.deviceId !== target.id));
    if (selectedDeviceId === target.id) {
      setSelectedDeviceId(null);
      if (activeView === 'device-detail') setActiveView('devices');
    }
    logAudit('Removed device', `${target.name} (${target.id})`, 'device');
    setDeviceToRemove(null);
    showToast(`Removed ${target.name}`);
  };

  const handleConfirmBulkRemove = () => {
    if (!bulkRemoveIds || bulkRemoveIds.length === 0) return;
    setDevices((prev) => prev.filter((d) => !bulkRemoveIds.includes(d.id)));
    setAlerts((prev) => prev.filter((a) => !bulkRemoveIds.includes(a.deviceId)));
    if (selectedDeviceId && bulkRemoveIds.includes(selectedDeviceId)) {
      setSelectedDeviceId(null);
    }
    logAudit('Removed multiple devices', `${bulkRemoveIds.length} devices`, 'device');
    showToast(`Removed ${bulkRemoveIds.length} devices`);
    setBulkRemoveIds(null);
  };

  const handleBulkToggleSharing = (ids: string[], paused: boolean) => {
    setDevices((prev) => prev.map((d) => (ids.includes(d.id) ? { ...d, sharingPaused: paused } : d)));
    logAudit(paused ? 'Paused sharing' : 'Resumed sharing', `${ids.length} devices`, 'device');
    showToast(paused ? `Paused sharing for ${ids.length} devices` : `Resumed sharing for ${ids.length} devices`);
  };

  const handlePingDevice = (deviceId: string) => {
    const nowIso = new Date().toISOString();
    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              lastSeen: nowIso,
              status: d.status === 'offline' ? 'online' : d.status,
              signalStrength: d.status === 'offline' ? 78 : d.signalStrength,
            }
          : d
      )
    );
    showToast('Location refresh acknowledged');
  };

  const handleToggleSharing = (deviceId: string) => {
    setDevices((prev) =>
      prev.map((d) => {
        if (d.id !== deviceId) return d;
        const nextPaused = !d.sharingPaused;
        logAudit(nextPaused ? 'Paused sharing' : 'Resumed sharing', `${d.name} (${d.id})`, 'device');
        showToast(nextPaused ? `Paused sharing for ${d.name}` : `Resumed sharing for ${d.name}`);
        return { ...d, sharingPaused: nextPaused };
      })
    );
  };

  const handleChangeStatus = (deviceId: string, nextStatus: DeviceStatus) => {
    setDevices((prev) =>
      prev.map((d) =>
        d.id === deviceId
          ? {
              ...d,
              status: nextStatus,
              signalStrength: nextStatus === 'offline' ? 0 : Math.max(62, d.signalStrength || 78),
              lastSeen: new Date().toISOString(),
            }
          : d
      )
    );
    showToast(`Device status set to ${nextStatus}`);
  };

  // Geofence handlers
  const handleSaveGeofence = (zone: GeofenceZone, isEdit: boolean) => {
    if (isEdit) {
      setGeofences((prev) => prev.map((g) => (g.id === zone.id ? zone : g)));
      logAudit('Updated geofence', zone.name, 'geofence');
      showToast(`Updated ${zone.name}`);
    } else {
      setGeofences((prev) => [zone, ...prev]);
      logAudit('Created geofence', zone.name, 'geofence');
      showToast(`Created ${zone.name}`);
    }
  };

  const handleToggleGeofence = (zoneId: string) => {
    setGeofences((prev) =>
      prev.map((g) => (g.id === zoneId ? { ...g, enabled: !g.enabled } : g))
    );
  };

  const handleDeleteGeofence = (zoneId: string) => {
    const target = geofences.find((g) => g.id === zoneId);
    setGeofences((prev) => prev.filter((g) => g.id !== zoneId));
    if (target) {
      logAudit('Deleted geofence', target.name, 'geofence');
      showToast(`Deleted ${target.name}`);
    }
  };

  // Alert handlers
  const handleAcknowledgeAlert = (alertId: string) => {
    const target = alerts.find((a) => a.id === alertId);
    setAlerts((prev) => prev.map((a) => (a.id === alertId ? { ...a, acknowledged: true } : a)));
    if (target) logAudit('Acknowledged alert', target.title, 'alert');
  };

  const handleAcknowledgeAll = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, acknowledged: true })));
    logAudit('Acknowledged all alerts', `${metrics.activeAlerts} events`, 'alert');
    showToast('All alerts acknowledged');
  };

  const handleClearResolved = () => {
    setAlerts((prev) => prev.filter((a) => !a.acknowledged));
    showToast('Cleared resolved alerts');
  };

  // Backup / Restore
  const handleExportBackup = () => {
    const backup = {
      version: 1,
      exportedAt: new Date().toISOString(),
      devices,
      geofences,
      alerts,
      alertRules,
      auditLog,
    };
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `devicetrack-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Workspace backup exported');
  };

  const handleImportBackup = (jsonText: string): boolean => {
    try {
      const parsed = JSON.parse(jsonText);
      if (!Array.isArray(parsed.devices)) return false;
      setDevices(parsed.devices);
      if (Array.isArray(parsed.geofences)) setGeofences(parsed.geofences);
      if (Array.isArray(parsed.alerts)) setAlerts(parsed.alerts);
      if (parsed.alertRules) setAlertRules(parsed.alertRules);
      if (Array.isArray(parsed.auditLog)) setAuditLog(parsed.auditLog);
      logAudit('Restored workspace backup', `${parsed.devices.length} devices`, 'settings');
      return true;
    } catch {
      return false;
    }
  };

  const handleResetDemoData = () => {
    setDevices(INITIAL_DEVICES);
    setAlerts(INITIAL_ALERTS);
    setGeofences(INITIAL_GEOFENCES);
    setAlertRules(DEFAULT_ALERT_RULES);
    setAuditLog(INITIAL_AUDIT_LOG);
    setSelectedDeviceId(INITIAL_DEVICES[0]?.id ?? null);
    showToast('Workspace defaults restored');
  };

  const handleOpenDetails = (deviceId: string) => {
    setSelectedDeviceId(deviceId);
    setActiveView('device-detail');
    setMobileMenuOpen(false);
  };

  const handleOpenOnMap = (deviceId: string) => {
    setMapFocusId(deviceId);
    setActiveView('map');
    setMobileMenuOpen(false);
  };

  const navItems: Array<{ id: AppView; label: string; icon: typeof LayoutDashboard; count?: number }> = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'map', label: 'Tracking Map', icon: MapIcon },
    { id: 'devices', label: 'Devices', icon: Smartphone, count: metrics.total },
    { id: 'geofences', label: 'Geofences', icon: Radar, count: geofences.filter((g) => g.enabled).length },
    { id: 'reports', label: 'Reports', icon: BarChart3 },
    { id: 'alerts', label: 'Alerts', icon: Bell, count: metrics.activeAlerts },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const pageTitle: Record<AppView, string> = {
    dashboard: 'Overview',
    map: 'Tracking Map',
    devices: 'Device Inventory',
    'device-detail': selectedDevice ? selectedDevice.name : 'Device Details',
    geofences: 'Geofence Zones',
    reports: 'Reports & Analytics',
    alerts: 'Alerts & Notifications',
    settings: 'Workspace Settings',
  };

  if (!user) {
    return (
      <AuthPage
        isDark={isDark}
        accounts={accounts}
        onToggleTheme={() => setIsDark((d) => !d)}
        onAuthenticate={handleAuthenticate}
        onRegisterAccount={handleRegisterAccount}
        onResetPassword={handleResetPassword}
      />
    );
  }

  return (
    <div className="min-h-screen w-full flex bg-slate-50 dark:bg-[#070D19] text-slate-900 dark:text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:flex flex-col border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0A1120] shrink-0 transition-[width] duration-200 ease-out sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div
          className={`flex items-center h-16 border-b border-slate-200 dark:border-slate-800/90 px-4 ${
            sidebarCollapsed ? 'justify-center' : 'justify-between'
          }`}
        >
          <BrandLogo compact={sidebarCollapsed} />
          {!sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
              aria-label="Collapse sidebar"
              title="Collapse sidebar"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              activeView === item.id || (activeView === 'device-detail' && item.id === 'devices');
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveView(item.id)}
                title={sidebarCollapsed ? item.label : undefined}
                className={`w-full flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  sidebarCollapsed ? 'justify-center' : 'justify-between'
                } ${
                  isActive
                    ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#121D34] hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="h-4.5 w-4.5 shrink-0" />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </span>
                {!sidebarCollapsed && item.count !== undefined && item.count > 0 && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      item.id === 'alerts'
                        ? 'text-amber-600 dark:text-amber-400 font-semibold'
                        : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 dark:border-slate-800/90 p-3 space-y-2">
          {sidebarCollapsed && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="w-full flex items-center justify-center rounded-lg p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-700 dark:hover:text-slate-200 transition-colors cursor-pointer"
              aria-label="Expand sidebar"
              title="Expand sidebar"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          )}

          <div
            className={`flex items-center gap-2.5 rounded-lg p-2 ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            <img
              src={user.avatarUrl || DEFAULT_USER.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-full object-cover border border-slate-200 dark:border-slate-700 shrink-0"
            />
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {user.name}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {user.role}
                </div>
              </div>
            )}
            {!sidebarCollapsed && (
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-md p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-red-500 transition-colors cursor-pointer shrink-0"
                aria-label="Sign out"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Slide-Over Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative z-10 w-64 max-w-[82vw] flex flex-col bg-white dark:bg-[#0A1120] border-r border-slate-200 dark:border-slate-800 h-full shadow-2xl">
            <div className="flex items-center justify-between h-16 px-4 border-b border-slate-200 dark:border-slate-800">
              <BrandLogo />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive =
                  activeView === item.id || (activeView === 'device-detail' && item.id === 'devices');
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveView(item.id);
                      setMobileMenuOpen(false);
                    }}
                    className={`w-full flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-700 dark:text-blue-400'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-[#121D34]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4.5 w-4.5" />
                      <span>{item.label}</span>
                    </span>
                    {item.count !== undefined && item.count > 0 && (
                      <span className="font-mono text-xs text-slate-400 tabular-nums">{item.count}</span>
                    )}
                  </button>
                );
              })}
            </nav>
            <div className="border-t border-slate-200 dark:border-slate-800 p-4 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <img
                  src={user.avatarUrl || DEFAULT_USER.avatarUrl}
                  alt={user.name}
                  referrerPolicy="no-referrer"
                  className="h-8 w-8 rounded-full object-cover shrink-0"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold truncate">{user.name}</div>
                  <div className="text-[11px] text-slate-500 truncate">{user.organization}</div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="rounded-md p-1.5 text-slate-400 hover:text-red-500 cursor-pointer"
                aria-label="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col min-h-screen">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-16 border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-[#070D19]/90 backdrop-blur-md px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden rounded-lg p-2 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer shrink-0"
              aria-label="Open navigation menu"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="hidden sm:inline text-slate-400 dark:text-slate-500 whitespace-nowrap">
                DeviceTrack
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {pageTitle[activeView]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="hidden md:inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0C1425] px-3 py-1.5 text-xs text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-300 dark:hover:border-slate-700 transition-colors cursor-pointer whitespace-nowrap"
              aria-label="Open quick search"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Quick search</span>
              <span className="font-mono text-[10px] text-slate-400 ml-2">Ctrl+K</span>
            </button>

            <button
              type="button"
              onClick={() => setCommandOpen(true)}
              className="md:hidden inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#142038] cursor-pointer shrink-0"
              aria-label="Search"
            >
              <Search className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setActiveView('alerts')}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#142038] transition-colors cursor-pointer whitespace-nowrap"
              aria-label={`View alerts (${metrics.activeAlerts} active)`}
            >
              <Bell className="h-3.5 w-3.5 text-amber-500" />
              <span className="font-mono tabular-nums text-amber-600 dark:text-amber-400">
                {metrics.activeAlerts}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-2 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#142038] transition-colors cursor-pointer shrink-0"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-blue-600" />}
            </button>

            <button
              type="button"
              onClick={() => {
                setEditingDevice(null);
                setModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Add device</span>
              <span className="sm:hidden">Add</span>
            </button>
          </div>
        </header>

        {/* Active View Body */}
        <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-7">
          {activeView === 'dashboard' && (
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                    Monitoring overview
                  </h1>
                  <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                    Real-time visibility for owned and consented phones and IoT assets across {geofences.filter((g) => g.enabled).length} active zones.
                  </p>
                </div>
                <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
                  {user.organization}
                </span>
              </div>

              {/* 6 Summary Cards */}
              <section
                aria-label="Fleet summary metrics"
                className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4"
              >
                <button
                  type="button"
                  onClick={() => setActiveView('devices')}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4 hover:border-blue-500/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Total devices</span>
                    <Activity className="h-4 w-4 text-blue-500" />
                  </div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                    {metrics.total}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Registered fleet</div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveView('map')}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4 hover:border-emerald-500/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Online</span>
                    <Wifi className="h-4 w-4 text-emerald-500" />
                  </div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
                    {metrics.online}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Reporting normally</div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveView('devices')}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4 hover:border-red-500/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Offline</span>
                    <WifiOff className="h-4 w-4 text-red-500" />
                  </div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-red-600 dark:text-red-400 tabular-nums">
                    {metrics.offline}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">No heartbeat</div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveView('devices')}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4 hover:border-blue-500/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Phones</span>
                    <Smartphone className="h-4 w-4 text-blue-500" />
                  </div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                    {metrics.phones}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Mobile handsets</div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveView('devices')}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4 hover:border-blue-500/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>IoT devices</span>
                    <Cpu className="h-4 w-4 text-sky-500" />
                  </div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-slate-50 tabular-nums">
                    {metrics.iot}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">Sensors & trackers</div>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveView('alerts')}
                  className="text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-4 hover:border-amber-500/40 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>Active alerts</span>
                    <AlertTriangle className="h-4 w-4 text-amber-500" />
                  </div>
                  <div className="mt-2 font-mono text-2xl font-semibold text-amber-600 dark:text-amber-400 tabular-nums">
                    {metrics.activeAlerts}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
                    {metrics.warnings} warning device{metrics.warnings === 1 ? '' : 's'}
                  </div>
                </button>
              </section>

              {/* Charts Row */}
              <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
                <div className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Connectivity history
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Online, warning, and offline counts over the past 24 hours
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                        Online
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-amber-500" />
                        Warning
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-full bg-red-500" />
                        Offline
                      </span>
                    </div>
                  </div>
                  <ConnectivityHistoryChart isDark={isDark} />
                </div>

                <div className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <div>
                      <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                        Weekly device activity
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        Check-in events by category
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-sm bg-blue-500" />
                        Phones
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2 w-2 rounded-sm bg-emerald-500" />
                        IoT
                      </span>
                    </div>
                  </div>
                  <DeviceActivityChart isDark={isDark} />
                </div>
              </section>

              {/* Map Snapshot */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Live tracking preview
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Select any marker to view status, coordinates, geofences, and recent trail.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView('map')}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    Open full map
                  </button>
                </div>
                <DeviceMap
                  devices={devices}
                  geofences={geofences}
                  isDark={isDark}
                  heightClass="h-[420px]"
                  liveSimulation={liveSimulation}
                  onToggleSimulation={() => setLiveSimulation((s) => !s)}
                  onOpenDetails={handleOpenDetails}
                />
              </section>

              {/* Compact Inventory Table */}
              <section className="space-y-3">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      Registered devices
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Showing top 6 devices from your monitored fleet
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveView('devices')}
                    className="text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline whitespace-nowrap cursor-pointer"
                  >
                    View all {metrics.total} devices
                  </button>
                </div>
                <DeviceTable
                  devices={devices}
                  compact
                  onViewDetails={handleOpenDetails}
                  onAddDevice={() => {
                    setEditingDevice(null);
                    setModalOpen(true);
                  }}
                  onEditDevice={(d) => {
                    setEditingDevice(d);
                    setModalOpen(true);
                  }}
                  onRemoveDevice={(d) => setDeviceToRemove(d)}
                />
              </section>
            </div>
          )}

          {activeView === 'map' && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                  Interactive device tracking map
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Monitor phone and IoT positions, geofence zones, map layers, route history, and live telemetry updates.
                </p>
              </div>

              <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
                <div className="xl:col-span-9">
                  <DeviceMap
                    devices={devices}
                    geofences={geofences}
                    isDark={isDark}
                    heightClass="h-[620px]"
                    initialSelectedId={mapFocusId}
                    liveSimulation={liveSimulation}
                    onToggleSimulation={() => setLiveSimulation((s) => !s)}
                    onSelectDevice={(d) => setMapFocusId(d.id)}
                    onOpenDetails={handleOpenDetails}
                  />
                </div>

                <aside className="xl:col-span-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] overflow-hidden">
                  <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                      Fleet list
                    </h2>
                    <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                      {devices.length}
                    </span>
                  </div>
                  <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-[572px] overflow-y-auto">
                    {devices.map((d) => {
                      const active = mapFocusId === d.id;
                      return (
                        <button
                          key={d.id}
                          type="button"
                          onClick={() => setMapFocusId(d.id)}
                          className={`w-full text-left px-4 py-3 transition-colors cursor-pointer ${
                            active
                              ? 'bg-blue-50 dark:bg-blue-500/15'
                              : 'hover:bg-slate-50 dark:hover:bg-[#111D35]/70'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                              {d.name}
                            </span>
                            <StatusIndicator status={d.status} compact />
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400 truncate">
                            {d.lastLocationName}
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
                            <span>{d.id}</span>
                            <span>{d.battery}%</span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </aside>
              </div>
            </div>
          )}

          {activeView === 'devices' && (
            <div className="space-y-5">
              <div>
                <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
                  Device management
                </h1>
                <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
                  Manage, filter, bulk-update, export, or register phones and IoT sensors in your monitoring fleet.
                </p>
              </div>
              <DeviceTable
                devices={devices}
                onViewDetails={handleOpenDetails}
                onAddDevice={() => {
                  setEditingDevice(null);
                  setModalOpen(true);
                }}
                onEditDevice={(d) => {
                  setEditingDevice(d);
                  setModalOpen(true);
                }}
                onRemoveDevice={(d) => setDeviceToRemove(d)}
                onBulkToggleSharing={handleBulkToggleSharing}
                onBulkRemove={(ids) => setBulkRemoveIds(ids)}
              />
            </div>
          )}

          {activeView === 'device-detail' && selectedDevice && (
            <DeviceDetailView
              device={selectedDevice}
              alerts={alerts}
              geofences={geofences}
              isDark={isDark}
              onBack={() => setActiveView('devices')}
              onEdit={(d) => {
                setEditingDevice(d);
                setModalOpen(true);
              }}
              onRemove={(d) => setDeviceToRemove(d)}
              onPingDevice={handlePingDevice}
              onToggleSharing={handleToggleSharing}
              onChangeStatus={handleChangeStatus}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onOpenOnMap={handleOpenOnMap}
            />
          )}

          {activeView === 'device-detail' && !selectedDevice && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-12 text-center">
              <p className="text-base font-medium text-slate-900 dark:text-slate-100">
                Select a device to inspect
              </p>
              <button
                type="button"
                onClick={() => setActiveView('devices')}
                className="mt-4 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-medium text-white cursor-pointer"
              >
                Browse devices
              </button>
            </div>
          )}

          {activeView === 'geofences' && (
            <GeofencesView
              geofences={geofences}
              devices={devices}
              onSave={handleSaveGeofence}
              onToggle={handleToggleGeofence}
              onDelete={handleDeleteGeofence}
              onOpenDevice={handleOpenDetails}
              onViewMap={() => setActiveView('map')}
            />
          )}

          {activeView === 'reports' && (
            <ReportsView devices={devices} alerts={alerts} isDark={isDark} />
          )}

          {activeView === 'alerts' && (
            <AlertsView
              alerts={alerts}
              onAcknowledge={handleAcknowledgeAlert}
              onAcknowledgeAll={handleAcknowledgeAll}
              onClearResolved={handleClearResolved}
              onOpenDevice={handleOpenDetails}
            />
          )}

          {activeView === 'settings' && (
            <SettingsView
              user={user}
              isDark={isDark}
              liveSimulation={liveSimulation}
              alertRules={alertRules}
              auditLog={auditLog}
              onToggleTheme={() => setIsDark((d) => !d)}
              onToggleSimulation={() => setLiveSimulation((s) => !s)}
              onUpdateProfile={handleUpdateProfile}
              onChangePassword={handleChangePassword}
              onUpdateAlertRules={setAlertRules}
              onExportBackup={handleExportBackup}
              onImportBackup={handleImportBackup}
              onResetDemoData={handleResetDemoData}
              onSignOut={handleSignOut}
            />
          )}
        </main>
      </div>

      {/* Global Command Palette (Ctrl/Cmd + K) */}
      <CommandPalette
        isOpen={commandOpen}
        devices={devices}
        geofences={geofences}
        onClose={() => setCommandOpen(false)}
        onNavigate={(view) => setActiveView(view)}
        onSelectDevice={handleOpenDetails}
      />

      {/* Add / Edit Device Modal */}
      <DeviceModal
        isOpen={modalOpen}
        editingDevice={editingDevice}
        onClose={() => {
          setModalOpen(false);
          setEditingDevice(null);
        }}
        onSave={handleSaveDevice}
      />

      {/* Remove Single Device Confirmation Dialog */}
      {deviceToRemove && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="remove-device-title"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0C1425] p-6 shadow-2xl">
            <h2 id="remove-device-title" className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              Remove device?
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              Remove <span className="font-medium text-slate-900 dark:text-slate-100">{deviceToRemove.name}</span>{' '}
              (<span className="font-mono text-xs">{deviceToRemove.id}</span>) and its associated alerts from this workspace?
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setDeviceToRemove(null)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmRemove}
                className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-sm font-medium text-white cursor-pointer"
              >
                Remove device
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk Remove Confirmation Dialog */}
      {bulkRemoveIds && bulkRemoveIds.length > 0 && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 backdrop-blur-sm p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-[#0C1425] p-6 shadow-2xl">
            <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-50">
              Remove {bulkRemoveIds.length} selected devices?
            </h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-400">
              This will remove the selected devices and their associated alerts from your local workspace.
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setBulkRemoveIds(null)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmBulkRemove}
                className="rounded-lg bg-red-600 hover:bg-red-700 px-4 py-2 text-sm font-medium text-white cursor-pointer"
              >
                Remove selected
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Feedback */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 rounded-lg border border-slate-700 bg-slate-900 text-slate-100 px-4 py-2.5 text-sm shadow-xl"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
