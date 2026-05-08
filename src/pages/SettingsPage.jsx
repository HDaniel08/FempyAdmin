// src/pages/SettingsPage.jsx

import { useEffect, useState } from 'react';
import { getSettings, updateSettings } from '../api/settingsApi';
import { useToast } from '../components/ui/toastContext';

const initialForm = {
  orgName: '',
  companyForm: '',
  taxNumber: '',
  companyAddress: '',
  companyGoals: '',
  notifyEmail: false,
  notifyPush: false,
  notifyWorkdayOnly: false,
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
      showToast('Nem sikerült menteni a beállításokat.', 'success');
      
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
