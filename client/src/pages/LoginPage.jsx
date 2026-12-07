import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import client from '../api/client.js';
import Masthead from '../components/Masthead.jsx';
import Footer from '../components/Footer.jsx';
import { TextField } from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function LoginPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  const update = (name) => (event) => {
    setForm((current) => ({ ...current, [name]: event.target.value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setFormError(null);
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    setFieldErrors({});

    try {
      const res = await client.post('/auth/login', form);
      signIn(res.data);
      const fallback = res.data.user.role === 'admin' ? '/admin' : '/my-nominations';
      navigate(location.state?.from ?? fallback, { replace: true });
    } catch (err) {
      setFormError(err.fieldErrors ? null : err.message);
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <Masthead />
      <main className="page-body">
        <div className="shell">
          <section className="auth-panel" aria-labelledby="login-title">
            <h2 id="login-title" className="auth-panel__title">
              Welcome back
            </h2>
            <p className="auth-panel__hint">
              Sign in to nominate, or to follow the nominations you have submitted.
            </p>

            {formError && <p className="form-error">{formError}</p>}

            <form className="auth-form" onSubmit={onSubmit} noValidate>
              <TextField
                label="Email address"
                type="email"
                name="email"
                autoComplete="email"
                required
                placeholder="asha@example.com"
                value={form.email}
                onChange={update('email')}
                error={fieldErrors.email}
              />
              <TextField
                label="Password"
                type="password"
                name="password"
                autoComplete="current-password"
                required
                placeholder="Your password"
                value={form.password}
                onChange={update('password')}
                error={fieldErrors.password}
              />
              <button className="btn btn--primary" type="submit" data-busy={busy} disabled={busy}>
                {busy ? <span className="spinner" aria-hidden="true" /> : null}
                {busy ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <p className="auth-form__switch" style={{ marginTop: 'var(--space-md)' }}>
              New to the programme? <Link to="/register">Create an account</Link>
            </p>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
