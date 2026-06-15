// src/pages/SettingsPage.jsx

import { useEffect, useState } from 'react';
import { CalendarDays, Clock3 } from 'lucide-react';
import { getSettings, updateSettings } from '../api/settingsApi';
import { useToast } from '../components/ui/toastContext';

const weekDays = [
  { day: 'monday', label: 'Hétfő' },
  { day: 'tuesday', label: 'Kedd' },
  { day: 'wednesday', label: 'Szerda' },
  { day: 'thursday', label: 'Csütörtök' },
  { day: 'friday', label: 'Péntek' },
  { day: 'saturday', label: 'Szombat' },
  { day: 'sunday', label: 'Vasárnap' },
];

function createDefaultWorkDays() {
  return weekDays.map(({ day }, index) => ({
    day,
    isRestDay: index > 4,
    start: index > 4 ? '' : '08:00',
    end: index > 4 ? '' : '16:00',
  }));
}

function normalizeWorkDays(value) {
  if (!Array.isArray(value)) return createDefaultWorkDays();

  return createDefaultWorkDays().map((fallback) => {
    const saved = value.find((item) => item?.day === fallback.day);
    if (!saved) return fallback;

    return {
      day: fallback.day,
      isRestDay: saved.isRestDay === true,
      start: saved.start || fallback.start || '08:00',
      end: saved.end || fallback.end || '16:00',
    };
  });
}

const initialForm = {
  orgName: '',
  companyForm: '',
  taxNumber: '',
  companyAddress: '',
  companyGoals: '',
  notifyEmail: false,
  notifyPush: false,
  notifyWorkdayOnly: false,
  workDays: createDefaultWorkDays(),
  defaultLang: 'hu',
  themeMode: 'light',
  timeZone: 'Europe/Budapest',
};

export default function SettingsPage() {
  const [form, setForm] = useState(initialForm);
  const [tenant, setTenant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const { showToast } = useToast();
  useEffect(() => {
    loadSettings();
  }, []);

  async function loadSettings() {
    try {
      const data = await getSettings();
      setTenant(data.tenant);

      setForm({
        ...initialForm,
        ...(data.settings || {}),
        workDays: normalizeWorkDays(data.settings?.workDays),
      });
    } catch (err) {
      console.error(err);
      setError('Nem sikerült betölteni a beállításokat.');
    } finally {
      setLoading(false);
    }
  }

  function updateField(key, value) {
    setForm((prev) => ({
      ...prev,
      [key]: value,
    }));
  }

  function updateWorkDay(day, patch) {
    setForm((prev) => ({
      ...prev,
      workDays: prev.workDays.map((item) =>
        item.day === day ? { ...item, ...patch } : item,
      ),
    }));
  }

  function toggleRestDay(day, isRestDay) {
    updateWorkDay(day, {
      isRestDay,
      ...(isRestDay ? {} : { start: '08:00', end: '16:00' }),
    });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    setError('');

    try {
      await updateSettings({
        ...form,
        taxNumber: form.taxNumber || null,
        companyAddress: form.companyAddress || null,
        companyGoals: form.companyGoals || null,
      });

      showToast('Beállítások mentve.', 'success');
      await loadSettings();
    } catch (err) {
      console.error(err);
      showToast(
        err?.response?.data?.message || 'Nem sikerült menteni a beállításokat.',
        'error',
      );
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <div className="page-state">Beállítások betöltése...</div>;
  }

  return (
    <section className="page-stack">
      <div className="page-header">
        <div>
          <h1>Beállítások</h1>
          <p>
            Globális vállalati szintű beállítások
            {tenant?.slug ? ` · ${tenant.slug}` : ''}
          </p>
        </div>
      </div>

      {error && <div className="form-error">{error}</div>}
      {message && <div className="form-success">{message}</div>}

      <form className="settings-card" onSubmit={handleSubmit}>
        <div className="settings-section">
          <h2>Cégadatok</h2>

          <div className="form-grid two">
            <label>
              Szervezet neve
              <input
                value={form.orgName}
                onChange={(e) => updateField('orgName', e.target.value)}
                required
              />
            </label>

            <label>
              Cégforma
              <input
                value={form.companyForm}
                onChange={(e) => updateField('companyForm', e.target.value)}
                placeholder="Kft, Zrt, Bt..."
              />
            </label>
          </div>

          <div className="form-grid two">
            <label>
              Adószám
              <input
                value={form.taxNumber ?? ''}
                onChange={(e) => updateField('taxNumber', e.target.value)}
              />
            </label>

            <label>
              Cím
              <input
                value={form.companyAddress ?? ''}
                onChange={(e) => updateField('companyAddress', e.target.value)}
              />
            </label>
          </div>

          <label>
            Vállalati célok
            <textarea
              value={form.companyGoals ?? ''}
              onChange={(e) => updateField('companyGoals', e.target.value)}
              rows={4}
            />
          </label>
        </div>

        <div className="settings-section">
          <div className="settings-section-heading">
            <div>
              <span className="settings-section-icon">
                <CalendarDays size={18} />
              </span>
              <div>
                <h2>Heti munkarend</h2>
                <p>
                  Állítsd be a munkanapokat és a szokásos munkaidőt.
                </p>
              </div>
            </div>
          </div>

          <div className="work-schedule-card">
            <div className="work-schedule-header" aria-hidden="true">
              <span>Nap</span>
              <span>Kezdés</span>
              <span>Végzés</span>
              <span>Pihenőnap</span>
            </div>

            <div className="work-schedule-body">
              {weekDays.map(({ day, label }) => {
                const item = form.workDays.find((row) => row.day === day);
                const isRestDay = item?.isRestDay === true;

                return (
                  <div
                    className={`work-schedule-row ${
                      isRestDay ? 'is-rest-day' : ''
                    }`}
                    key={day}
                  >
                    <div className="work-day-name">
                      <span>{label}</span>
                      <small>{isRestDay ? 'Pihenőnap' : 'Munkanap'}</small>
                    </div>

                    <label className="work-time-field">
                      <span>Kezdés</span>
                      <Clock3 size={16} />
                      <input
                        type="time"
                        value={item?.start || ''}
                        disabled={isRestDay}
                        required={!isRestDay}
                        onChange={(event) =>
                          updateWorkDay(day, { start: event.target.value })
                        }
                      />
                    </label>

                    <label className="work-time-field">
                      <span>Végzés</span>
                      <Clock3 size={16} />
                      <input
                        type="time"
                        value={item?.end || ''}
                        disabled={isRestDay}
                        required={!isRestDay}
                        onChange={(event) =>
                          updateWorkDay(day, { end: event.target.value })
                        }
                      />
                    </label>

                    <label className="rest-day-switch">
                      <span>Pihenőnap</span>
                      <input
                        type="checkbox"
                        checked={isRestDay}
                        onChange={(event) =>
                          toggleRestDay(day, event.target.checked)
                        }
                      />
                      <i aria-hidden="true" />
                    </label>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="settings-section">
          <h2>Rendszerbeállítások</h2>

          <div className="form-grid three">
            <label>
              Alapértelmezett nyelv
              <select
                value={form.defaultLang}
                onChange={(e) => updateField('defaultLang', e.target.value)}
                disabled
              >
                <option value="hu">Magyar</option>
                <option value="en">English</option>
              </select>
            </label>

            <label>
              Téma
              <select
                value={form.themeMode}
                onChange={(e) => updateField('themeMode', e.target.value)}
                   disabled
              >
                <option value="light">Világos</option>
                <option value="dark">Sötét</option>
              </select>
            </label>

            <label>
              Időzóna
              <select
                value={form.timeZone}
                onChange={(e) => updateField('timeZone', e.target.value)}
                   disabled
              >
                <option value="Europe/Budapest">Europe/Budapest</option>
                <option value="Europe/Vienna">Europe/Vienna</option>
                <option value="Europe/Berlin">Europe/Berlin</option>
              </select>
            </label>
          </div>
        </div>

        <div className="settings-section">
          <h2>Értesítések</h2>

          <div className="toggle-grid">
            <Toggle
              label="Email értesítések"
              checked={form.notifyEmail}
              onChange={(value) => updateField('notifyEmail', value)}
            />

            <Toggle
              label="Push értesítések"
              checked={form.notifyPush}
              onChange={(value) => updateField('notifyPush', value)}
            />

            <Toggle
              label="Csak munkanapokon"
              checked={form.notifyWorkdayOnly}
              onChange={(value) => updateField('notifyWorkdayOnly', value)}
            />
          </div>
        </div>

        <div className="settings-actions">
          <button type="submit" className="primary-button" disabled={saving}>
            {saving ? 'Mentés...' : 'Beállítások mentése'}
          </button>
        </div>
      </form>
    </section>
  );
}

function Toggle({ label, checked, onChange }) {
  return (
    <label className="toggle-row">
      <span>{label}</span>

      <input
        type="checkbox"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}
