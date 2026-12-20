import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCheck,
  CheckCircle2,
  Download,
  Info,
  Moon,
  RotateCcw,
  ShieldCheck,
  Sun,
  Upload,
  WifiOff,
} from 'lucide-react';
import { formatRelativeTime, hashPassword } from '../data/mockData';
import { AlertItem, AlertRuleSettings, AuditEvent, UserAccount } from '../types/device';

interface AlertsViewProps {
  alerts: AlertItem[];
  onAcknowledge: (alertId: string) => void;
  onAcknowledgeAll: () => void;
  onClearResolved: () => void;
  onOpenDevice: (deviceId: string) => void;
}

export function AlertsView({
  alerts,
  onAcknowledge,
  onAcknowledgeAll,
  onClearResolved,
  onOpenDevice,
}: AlertsViewProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | 'critical' | 'warning' | 'info'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'resolved'>('all');

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (severityFilter !== 'all' && a.severity !== severityFilter) return false;
      if (statusFilter === 'active' && a.acknowledged) return false;
      if (statusFilter === 'resolved' && !a.acknowledged) return false;
      return true;
    });
  }, [alerts, severityFilter, statusFilter]);

  const activeCount = alerts.filter((a) => !a.acknowledged).length;
  const resolvedCount = alerts.filter((a) => a.acknowledged).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            Alerts & notifications
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            {activeCount} active alert{activeCount === 1 ? '' : 's'} across battery, connectivity, geofence, and thermal monitors.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClearResolved}
            disabled={resolvedCount === 0}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#16233E] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            Clear resolved
          </button>
          <button
            type="button"
            onClick={onAcknowledgeAll}
            disabled={activeCount === 0}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 px-3.5 py-2 text-xs font-medium text-white disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap cursor-pointer"
          >
            <CheckCheck className="h-4 w-4" />
            <span>Acknowledge all</span>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2.5">
        <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-[#0C1425] p-0.5 border border-slate-200 dark:border-slate-800">
          {(['all', 'active', 'resolved'] as const).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                statusFilter === s
                  ? 'bg-white dark:bg-[#172542] text-slate-900 dark:text-slate-100 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {s}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center rounded-lg bg-slate-100 dark:bg-[#0C1425] p-0.5 border border-slate-200 dark:border-slate-800">
          {(['all', 'critical', 'warning', 'info'] as const).map((sev) => (
            <button
              key={sev}
              type="button"
              onClick={() => setSeverityFilter(sev)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md capitalize transition-colors cursor-pointer ${
                severityFilter === sev
                  ? 'bg-white dark:bg-[#172542] text-blue-600 dark:text-blue-400 shadow-sm'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {sev}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] divide-y divide-slate-100 dark:divide-slate-800/80 overflow-hidden">
        {filtered.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <CheckCircle2 className="h-6 w-6 text-emerald-500 mx-auto mb-2" />
            <p className="text-sm font-medium text-slate-900 dark:text-slate-100">All clear</p>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              No alerts match your current filter selection.
            </p>
          </div>
        ) : (
          filtered.map((alert) => {
            const Icon =
              alert.severity === 'critical'
                ? WifiOff
                : alert.severity === 'warning'
                ? AlertTriangle
                : Info;
            const iconColor =
              alert.severity === 'critical'
                ? 'text-red-500'
                : alert.severity === 'warning'
                ? 'text-amber-500'
                : 'text-blue-500';

            return (
              <div
                key={alert.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 px-5 py-4 hover:bg-slate-50 dark:hover:bg-[#111D35]/60 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className={`mt-0.5 shrink-0 ${iconColor}`}>
                    <Icon className="h-5 w-5" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                        {alert.title}
                      </h3>
                      <span className="text-xs text-slate-400">·</span>
                      <span className={`text-xs font-medium capitalize ${iconColor}`}>
                        {alert.severity}
                      </span>
                      {alert.acknowledged && (
                        <>
                          <span className="text-xs text-slate-400">·</span>
                          <span className="text-xs text-emerald-600 dark:text-emerald-400">Acknowledged</span>
                        </>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                      {alert.description}
                    </p>
                    <div className="mt-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {alert.deviceName} ({alert.deviceId}) · {formatRelativeTime(alert.timestamp)}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:pl-4">
                  <button
                    type="button"
                    onClick={() => onOpenDevice(alert.deviceId)}
                    className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172542] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    Inspect device
                  </button>
                  {!alert.acknowledged && (
                    <button
                      type="button"
                      onClick={() => onAcknowledge(alert.id)}
                      className="rounded-lg bg-blue-600 hover:bg-blue-700 px-3 py-1.5 text-xs font-medium text-white transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Acknowledge
                    </button>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}

interface SettingsViewProps {
  user: UserAccount;
  isDark: boolean;
  liveSimulation: boolean;
  alertRules: AlertRuleSettings;
  auditLog: AuditEvent[];
  onToggleTheme: () => void;
  onToggleSimulation: () => void;
  onUpdateProfile: (updates: Partial<UserAccount>) => void;
  onChangePassword: (currentHash: string, newHash: string) => boolean;
  onUpdateAlertRules: (rules: AlertRuleSettings) => void;
  onExportBackup: () => void;
  onImportBackup: (jsonText: string) => boolean;
  onResetDemoData: () => void;
  onSignOut: () => void;
}

export function SettingsView({
  user,
  isDark,
  liveSimulation,
  alertRules,
  auditLog,
  onToggleTheme,
  onToggleSimulation,
  onUpdateProfile,
  onChangePassword,
  onUpdateAlertRules,
  onExportBackup,
  onImportBackup,
  onResetDemoData,
  onSignOut,
}: SettingsViewProps) {
  const [name, setName] = useState(user.name);
  const [role, setRole] = useState(user.role);
  const [org, setOrg] = useState(user.organization);
  const [profileSaved, setProfileSaved] = useState(false);

  const [currentPw, setCurrentPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [pwMsg, setPwMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [backupMsg, setBackupMsg] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onUpdateProfile({
      name: name.trim(),
      role: role.trim() || 'Operator',
      organization: org.trim() || 'Independent Fleet',
    });
    setProfileSaved(true);
    window.setTimeout(() => setProfileSaved(false), 2200);
  };

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPw.length < 8) {
      setPwMsg({ type: 'err', text: 'New password must be at least 8 characters.' });
      return;
    }
    const currHash = await hashPassword(currentPw);
    const nextHash = await hashPassword(newPw);
    const ok = onChangePassword(currHash, nextHash);
    if (ok) {
      setCurrentPw('');
      setNewPw('');
      setPwMsg({ type: 'ok', text: 'Account password updated successfully.' });
    } else {
      setPwMsg({ type: 'err', text: 'Current password is incorrect.' });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const ok = onImportBackup(String(reader.result ?? ''));
      setBackupMsg(ok ? 'Workspace backup restored.' : 'Invalid backup file format.');
      window.setTimeout(() => setBackupMsg(null), 3000);
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-50">
          Workspace settings
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
          Manage your profile, security credentials, alert rules, data backups, and activity log.
        </p>
      </div>

      {/* Account Profile Editor */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={user.avatarUrl}
              alt={user.name}
              referrerPolicy="no-referrer"
              className="h-14 w-14 rounded-full object-cover border border-slate-200 dark:border-slate-700"
            />
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">{user.name}</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172542] transition-colors cursor-pointer self-start sm:self-center"
          >
            Sign out
          </button>
        </div>

        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-100 dark:border-slate-800/80">
          <div>
            <label htmlFor="prof-name" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Full name
            </label>
            <input
              id="prof-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="prof-role" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Role
            </label>
            <input
              id="prof-role"
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="prof-org" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Organization
            </label>
            <input
              id="prof-org"
              type="text"
              value={org}
              onChange={(e) => setOrg(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
            />
          </div>
          <div className="sm:col-span-3 flex items-center justify-between gap-3">
            <span className="text-xs text-emerald-600 dark:text-emerald-400">
              {profileSaved ? 'Profile changes saved.' : ''}
            </span>
            <button
              type="submit"
              className="rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-xs font-medium text-white cursor-pointer"
            >
              Save profile
            </button>
          </div>
        </form>
      </section>

      {/* Password Update */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-6 space-y-4">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">Change password</h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Update the password associated with your DeviceTrack account.
          </p>
        </div>
        <form onSubmit={handlePasswordSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="curr-pw" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              Current password
            </label>
            <input
              id="curr-pw"
              type="password"
              value={currentPw}
              onChange={(e) => setCurrentPw(e.target.value)}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              required
            />
          </div>
          <div>
            <label htmlFor="new-pw" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1">
              New password
            </label>
            <input
              id="new-pw"
              type="password"
              value={newPw}
              onChange={(e) => setNewPw(e.target.value)}
              placeholder="Minimum 8 characters"
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#080F1E] px-3 py-2 text-sm text-slate-900 dark:text-slate-100 focus:border-blue-500 focus:outline-none"
              required
            />
          </div>
          <div className="sm:col-span-2 flex items-center justify-between gap-3">
            <span
              className={`text-xs ${
                pwMsg?.type === 'ok'
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-red-600 dark:text-red-400'
              }`}
            >
              {pwMsg?.text ?? ''}
            </span>
            <button
              type="submit"
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172542] cursor-pointer"
            >
              Update password
            </button>
          </div>
        </form>
      </section>

      {/* Appearance, Tracking & Alert Rules */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] divide-y divide-slate-100 dark:divide-slate-800/80">
        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Color theme</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Switch between dark navy operations theme and daylight mode.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172542] transition-colors cursor-pointer whitespace-nowrap"
          >
            {isDark ? <Sun className="h-3.5 w-3.5 text-amber-400" /> : <Moon className="h-3.5 w-3.5 text-blue-600" />}
            <span>{isDark ? 'Use light mode' : 'Use dark mode'}</span>
          </button>
        </div>

        <div className="p-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Live position updates</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Automatically refresh moving device markers on the tracking map.
            </p>
          </div>
          <button
            type="button"
            onClick={onToggleSimulation}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors cursor-pointer shrink-0 ${
              liveSimulation ? 'bg-blue-600' : 'bg-slate-300 dark:bg-slate-700'
            }`}
            role="switch"
            aria-checked={liveSimulation}
            aria-label="Toggle live position updates"
          >
            <span
              className={`inline-block h-4 w-4 rounded-full bg-white transition-transform ${
                liveSimulation ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">Automated alert rules</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Devices added or edited outside these limits automatically trigger alerts and warning states.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="pref-bat" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Low battery ({alertRules.lowBatteryThreshold}%)
              </label>
              <input
                id="pref-bat"
                type="range"
                min={10}
                max={45}
                value={alertRules.lowBatteryThreshold}
                onChange={(e) =>
                  onUpdateAlertRules({ ...alertRules, lowBatteryThreshold: Number(e.target.value) })
                }
                className="w-full accent-blue-600"
              />
            </div>
            <div>
              <label htmlFor="pref-temp" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Thermal limit ({alertRules.highTempThresholdC}°C)
              </label>
              <input
                id="pref-temp"
                type="range"
                min={18}
                max={45}
                value={alertRules.highTempThresholdC}
                onChange={(e) =>
                  onUpdateAlertRules({ ...alertRules, highTempThresholdC: Number(e.target.value) })
                }
                className="w-full accent-amber-500"
              />
            </div>
            <div>
              <label htmlFor="pref-offline" className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
                Offline timeout ({alertRules.offlineTimeoutMinutes}m)
              </label>
              <input
                id="pref-offline"
                type="range"
                min={5}
                max={120}
                step={5}
                value={alertRules.offlineTimeoutMinutes}
                onChange={(e) =>
                  onUpdateAlertRules({ ...alertRules, offlineTimeoutMinutes: Number(e.target.value) })
                }
                className="w-full accent-emerald-500"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-x-6 gap-y-2 pt-2">
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={alertRules.autoFlagLowBattery}
                onChange={(e) =>
                  onUpdateAlertRules({ ...alertRules, autoFlagLowBattery: e.target.checked })
                }
                className="h-4 w-4 rounded text-blue-600"
              />
              <span>Auto-warn on low battery</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={alertRules.autoFlagHighTemp}
                onChange={(e) =>
                  onUpdateAlertRules({ ...alertRules, autoFlagHighTemp: e.target.checked })
                }
                className="h-4 w-4 rounded text-blue-600"
              />
              <span>Auto-warn on thermal threshold</span>
            </label>
            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={alertRules.geofenceAlertsEnabled}
                onChange={(e) =>
                  onUpdateAlertRules({ ...alertRules, geofenceAlertsEnabled: e.target.checked })
                }
                className="h-4 w-4 rounded text-blue-600"
              />
              <span>Enable geofence alerts</span>
            </label>
          </div>
        </div>
      </section>

      {/* Data Backup & Consent Policy */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] p-5 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldCheck className="h-5 w-5 text-blue-500 shrink-0 mt-0.5" />
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Data backup & privacy policy
            </h3>
            <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 mt-1">
              Export your complete workspace (devices, geofences, alerts, and rules) as JSON or restore from a previous backup. Monitor only devices with explicit sharing consent.
            </p>
          </div>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            {backupMsg ?? 'Stored in local browser storage.'}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <button
              type="button"
              onClick={onExportBackup}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172542] cursor-pointer whitespace-nowrap"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export backup</span>
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172542] cursor-pointer whitespace-nowrap"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Restore JSON</span>
            </button>
            <button
              type="button"
              onClick={onResetDemoData}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-[#172542] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset defaults</span>
            </button>
          </div>
        </div>
      </section>

      {/* Audit Activity Log */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0C1425] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Recent activity log
          </h3>
        </div>
        <div className="divide-y divide-slate-100 dark:divide-slate-800/80 max-h-72 overflow-y-auto">
          {auditLog.length === 0 ? (
            <p className="p-5 text-xs text-slate-500 dark:text-slate-400">No activity recorded yet.</p>
          ) : (
            auditLog.slice(0, 15).map((event) => (
              <div key={event.id} className="px-5 py-3 flex items-center justify-between gap-4 text-xs">
                <div className="min-w-0">
                  <span className="font-medium text-slate-900 dark:text-slate-100">{event.actor}</span>{' '}
                  <span className="text-slate-500 dark:text-slate-400">{event.action.toLowerCase()}</span>{' '}
                  <span className="text-slate-700 dark:text-slate-300 font-medium">{event.target}</span>
                </div>
                <span className="font-mono text-[11px] text-slate-400 tabular-nums shrink-0">
                  {formatRelativeTime(event.timestamp)}
                </span>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  );
}
