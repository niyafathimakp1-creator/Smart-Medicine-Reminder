import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  BellRing,
  Check,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  Mail,
  Send,
  ShieldCheck,
  UserRound,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api';
import { formatDate, validatePassword } from '../lib/utils';
import {
  disablePushNotifications,
  enablePushNotifications,
  notificationPermission,
  pushEnabledLocally,
  sendTestPushNotification,
} from '../lib/notifications';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/Button';
import { Card, CardHeader, Badge } from '../components/Card';
import { Input, Select } from '../components/Form';

const FALLBACK_ZONES = [
  'UTC',
  'Asia/Kolkata',
  'Asia/Dubai',
  'Asia/Singapore',
  'Europe/London',
  'Europe/Berlin',
  'Europe/Paris',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Australia/Sydney',
  'Pacific/Auckland',
];

function Toggle({ checked, onChange, label, description }) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 rounded-xl bg-slate-50/80 px-4 py-3.5 ring-1 ring-inset ring-slate-100">
      <span>
        <span className="block text-[13px] font-semibold text-slate-800">{label}</span>
        {description ? <span className="mt-0.5 block text-[11.5px] leading-relaxed text-slate-500">{description}</span> : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${
          checked ? 'bg-brand-600' : 'bg-slate-300'
        }`}
      >
        <span
          className={`inline-block h-[18px] w-[18px] transform rounded-full bg-white shadow-sm transition ${
            checked ? 'translate-x-[22px]' : 'translate-x-[3px]'
          }`}
        />
      </button>
    </label>
  );
}

export function Settings() {
  const { user, updateUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();

  const [profile, setProfile] = useState({
    name: user?.name || '',
    timezone: user?.timezone || 'UTC',
    notificationsEnabled: user?.notificationsEnabled !== false,
  });
  const [profileErrors, setProfileErrors] = useState({});
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwordForm, setPasswordForm] = useState({ currentPassword: '', newPassword: '', confirmPassword: '' });
  const [passwordErrors, setPasswordErrors] = useState({});
  const [savingPassword, setSavingPassword] = useState(false);

  const [permission, setPermission] = useState(notificationPermission());
  const [pushOn, setPushOn] = useState(pushEnabledLocally());
  const [pushBusy, setPushBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [serverPush, setServerPush] = useState(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    setProfile({
      name: user?.name || '',
      timezone: user?.timezone || 'UTC',
      notificationsEnabled: user?.notificationsEnabled !== false,
    });
  }, [user]);

  useEffect(() => {
    api
      .get('/push/public-key')
      .then((data) => setServerPush(data))
      .catch(() => setServerPush({ enabled: false }));
  }, []);

  const zones = useMemo(() => {
    let list = [];
    try {
      if (typeof Intl.supportedValuesOf === 'function') list = Intl.supportedValuesOf('timeZone');
    } catch {
      list = [];
    }
    if (!list.length) list = FALLBACK_ZONES;
    if (user?.timezone && !list.includes(user.timezone)) list = [user.timezone, ...list];
    return list;
  }, [user?.timezone]);

  const updateProfileField = (key, value) => {
    setProfile((previous) => ({ ...previous, [key]: value }));
    setProfileErrors((previous) => {
      if (!previous[key]) return previous;
      const next = { ...previous };
      delete next[key];
      return next;
    });
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    if (profile.name.trim().length < 2) {
      setProfileErrors({ name: 'Enter your name (at least 2 characters).' });
      return;
    }
    setSavingProfile(true);
    try {
      const data = await api.patch('/auth/me', {
        name: profile.name.trim(),
        timezone: profile.timezone,
        notificationsEnabled: profile.notificationsEnabled,
      });
      updateUser(data.user);
      toast.success('Profile updated', 'Your account details were saved.');
    } catch (error) {
      if (error.fieldErrors) setProfileErrors(error.fieldErrors);
      toast.error('Could not save profile', error.message);
    } finally {
      setSavingProfile(false);
    }
  };

  const changePassword = async (event) => {
    event.preventDefault();
    setPasswordErrors({});
    const errors = {};
    if (!passwordForm.currentPassword) errors.currentPassword = 'Enter your current password.';
    const passwordError = validatePassword(passwordForm.newPassword);
    if (passwordError) errors.newPassword = passwordError;
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
    if (Object.keys(errors).length > 0) {
      setPasswordErrors(errors);
      return;
    }

    setSavingPassword(true);
    try {
      const result = await api.post('/auth/change-password', {
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      });
      toast.success('Password changed', result.message);
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
    } catch (error) {
      if (error.fieldErrors) setPasswordErrors(error.fieldErrors);
      toast.error('Could not change password', error.message);
    } finally {
      setSavingPassword(false);
    }
  };

  const enableNotifications = async () => {
    setPushBusy(true);
    try {
      if (user?.notificationsEnabled === false) {
        const data = await api.patch('/auth/me', { notificationsEnabled: true });
        updateUser(data.user);
        setProfile((previous) => ({ ...previous, notificationsEnabled: true }));
      }
      await enablePushNotifications();
      setPermission(notificationPermission());
      setPushOn(true);
      toast.success('Notifications enabled', 'This device will receive medicine reminders.');
    } catch (error) {
      setPermission(notificationPermission());
      toast.error('Could not enable notifications', error.message);
    } finally {
      setPushBusy(false);
    }
  };

  const disableNotifications = async () => {
    setPushBusy(true);
    try {
      await disablePushNotifications();
      setPushOn(false);
      toast.info('Notifications disabled', 'This device will no longer receive push reminders.');
    } catch (error) {
      toast.error('Could not disable notifications', error.message);
    } finally {
      setPushBusy(false);
    }
  };

  const testNotification = async () => {
    setTesting(true);
    try {
      const result = await sendTestPushNotification();
      toast.success('Test sent', result.message);
    } catch (error) {
      toast.error('Test failed', error.message);
    } finally {
      setTesting(false);
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Manage your profile, reminders and account security."
      />

      <div className="grid gap-5 lg:grid-cols-2">
        <Card>
          <CardHeader
            icon={UserRound}
            title="Profile"
            description="Your name and the timezone used to schedule reminders."
            action={<Badge tone="brand">Account</Badge>}
          />
          <form onSubmit={saveProfile} className="space-y-4 p-5 sm:p-6" noValidate>
            <Input
              label="Full name"
              icon={UserRound}
              value={profile.name}
              onChange={(event) => updateProfileField('name', event.target.value)}
              error={profileErrors.name}
              maxLength={60}
              required
            />
            <Input label="Email address" icon={Mail} value={user?.email || ''} disabled hint="Email cannot be changed." />
            <Select
              label="Timezone"
              value={profile.timezone}
              onChange={(event) => updateProfileField('timezone', event.target.value)}
              error={profileErrors.timezone}
              hint="Reminders are generated using this timezone."
            >
              {zones.map((zone) => (
                <option key={zone} value={zone}>
                  {zone.replace(/_/g, ' ')}
                </option>
              ))}
            </Select>

            <Toggle
              checked={profile.notificationsEnabled}
              onChange={(value) => updateProfileField('notificationsEnabled', value)}
              label="Allow medicine reminders"
              description="Pause all push notifications without deleting your schedule."
            />

            <Button type="submit" loading={savingProfile}>
              Save profile
            </Button>
          </form>
        </Card>

        <div className="space-y-5">
          <Card>
            <CardHeader
              icon={BellRing}
              title="Browser notifications"
              description="Reminders arrive even when this tab is closed."
              action={
                pushOn ? (
                  <Badge tone="green" dot>
                    On
                  </Badge>
                ) : permission === 'denied' ? (
                  <Badge tone="rose" dot>
                    Blocked
                  </Badge>
                ) : (
                  <Badge tone="slate" dot>
                    Off
                  </Badge>
                )
              }
            />
            <div className="space-y-3.5 p-5 sm:p-6">
              <div className="rounded-xl bg-slate-50/80 p-3.5 text-[12px] leading-relaxed text-slate-500 ring-1 ring-inset ring-slate-100">
                <p className="font-semibold text-slate-700">Permission: {permission}</p>
                <p className="mt-1">
                  {permission === 'denied'
                    ? 'Your browser blocked notifications for this site. Open the site settings (lock icon in the address bar), allow notifications, then reload this page.'
                    : permission === 'unsupported'
                      ? 'This browser does not support notifications. In-app reminders still appear while MediTrack is open.'
                      : 'We will send a notification at each scheduled dose time, plus a warning before medicines expire.'}
                </p>
                {serverPush && !serverPush.enabled ? (
                  <p className="mt-1.5 font-medium text-amber-700">
                    Server push is not configured, so only in-app reminders are available.
                  </p>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-2">
                {pushOn ? (
                  <>
                    <Button variant="outline" onClick={disableNotifications} loading={pushBusy}>
                      <X className="h-4 w-4" /> Disable on this device
                    </Button>
                    <Button variant="secondary" onClick={testNotification} loading={testing}>
                      <Send className="h-4 w-4" /> Send test
                    </Button>
                  </>
                ) : (
                  <Button
                    onClick={enableNotifications}
                    loading={pushBusy}
                    disabled={permission === 'unsupported' || permission === 'denied'}
                    title={permission === 'denied' ? 'Allow notifications for this site in your browser settings first.' : undefined}
                  >
                    <BellRing className="h-4 w-4" />
                    {permission === 'denied' ? 'Notifications blocked' : 'Enable notifications'}
                  </Button>
                )}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader icon={Lock} title="Change password" description="Use at least 8 characters with a letter and a number." />
            <form onSubmit={changePassword} className="space-y-4 p-5 sm:p-6" noValidate>
              <Input
                label="Current password"
                type="password"
                icon={KeyRound}
                autoComplete="current-password"
                value={passwordForm.currentPassword}
                onChange={(event) => setPasswordForm((previous) => ({ ...previous, currentPassword: event.target.value }))}
                error={passwordErrors.currentPassword}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="New password"
                  type="password"
                  icon={Lock}
                  autoComplete="new-password"
                  value={passwordForm.newPassword}
                  onChange={(event) => setPasswordForm((previous) => ({ ...previous, newPassword: event.target.value }))}
                  error={passwordErrors.newPassword}
                />
                <Input
                  label="Confirm new password"
                  type="password"
                  icon={Lock}
                  autoComplete="new-password"
                  value={passwordForm.confirmPassword}
                  onChange={(event) => setPasswordForm((previous) => ({ ...previous, confirmPassword: event.target.value }))}
                  error={passwordErrors.confirmPassword}
                />
              </div>
              <Button type="submit" variant="outline" loading={savingPassword}>
                Update password
              </Button>
            </form>
          </Card>
        </div>
      </div>

      <Card>
        <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-slate-500 ring-1 ring-inset ring-slate-100">
              <Laptop className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[13.5px] font-semibold text-slate-800">This session</p>
              <p className="mt-0.5 text-[12px] leading-relaxed text-slate-500">
                Signed in as {user?.email}. Member since {formatDate(user?.createdAt)}. Sessions expire automatically
                after 7 days.
              </p>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                <Badge tone="green">
                  <ShieldCheck className="h-3 w-3" /> Secure cookie session
                </Badge>
                <Badge tone="brand">
                  <Check className="h-3 w-3" />
                  {user?.timezone}
                </Badge>
              </div>
            </div>
          </div>
          <Button variant="outline" onClick={handleSignOut} loading={signingOut} className="shrink-0">
            <LogOut className="h-4 w-4" /> Sign out
          </Button>
        </div>
      </Card>
    </div>
  );
}
