import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSuperAdmin } from '../context/useSuperAdmin';

export default function SuperAdminLoginPage() {
  const navigate = useNavigate();
  const { login } = useSuperAdmin();
  const [form, setForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      setLoading(true);
      setError('');
      await login(form);
      navigate('/super-admin', { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || err?.message || 'Sikertelen belépés.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand">
          <div className="login-logo">S</div>
          <div>
            <h1>Superadmin</h1>
            <p>Platform szintű Fempy kezelőfelület</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="login-form">
          {error ? <div className="form-error">{error}</div> : null}
          <label>
            Email
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm((prev) => ({ ...prev, email: e.target.value }))}
              required
            />
          </label>
          <label>
            Jelszó
            <input
              type="password"
              value={form.password}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, password: e.target.value }))
              }
              required
            />
          </label>
          <button disabled={loading}>{loading ? 'Belépés...' : 'Belépés'}</button>
        </form>
      </section>
    </main>
  );
}
