import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import client from '../api/client.js';
import Masthead from '../components/Masthead.jsx';
import Footer from '../components/Footer.jsx';
import { TextField } from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';

export default function RegisterPage() {
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({ name: '', email: '', password: '', confirmPassword: '' });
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
      const res = await client.post('/auth/register', form);
      signIn(res.data);
      navigate('/my-nominations', { replace: true });
    } catch (err) {
      setFormError(err.fieldErrors ? null : err.message);
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      setBusy(false);
    }
  };

  return (
    <div className="page">
      <Masthead />
      <main className="page-body page-body--auth">
        <div className="shell">
          <div className="auth-split">
            <aside className="auth-poster" aria-hidden="true">
              <p className="eyebrow">
                <span className="eyebrow__dot" />
                The 2026 honours
              </p>
              <h2 className="auth-poster__title">
                Take a <em>seat.</em>
              </h2>
              <p className="auth-poster__body">
                An account is a chair at the table. Bring the names that deserve
                to be in the room.
              </p>
              <div className="auth-poster__marks">
                <span>
                  <b>01</b> Nominate in up to two categories
                </span>
                <span>
                  <b>02</b> Follow each submission's status
                </span>
                <span>
                  <b>03</b> Every entry read by the committee
                </span>
              </div>
            </aside>

            <section className="auth-panel" aria-labelledby="register-title">
              <p className="eyebrow">
                <span className="eyebrow__dot" aria-hidden="true" />
                New member
              </p>
              <h1 id="register-title" className="auth-panel__title">
                Create your account
              </h1>
              <p className="auth-panel__hint">
                An account lets you nominate in up to two award categories and follow each
                submission's status.
              </p>

              {formError && <p className="form-error">{formError}</p>}

              <form className="auth-form" onSubmit={onSubmit} noValidate>
                <TextField
                  label="Full name"
                  name="name"
                  autoComplete="name"
                  required
                  placeholder="Your name"
                  value={form.name}
                  onChange={update('name')}
                  error={fieldErrors.name}
                />
                <TextField
                  label="Email address"
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={update('email')}
                  error={fieldErrors.email}
                />
                <TextField
                  label="Password"
                  type="password"
                  name="password"
                  autoComplete="new-password"
                  required
                  hint="At least 8 characters, with a letter and a number."
                  value={form.password}
                  onChange={update('password')}
                  error={fieldErrors.password}
                />
                <TextField
                  label="Confirm password"
                  type="password"
                  name="confirmPassword"
                  autoComplete="new-password"
                  required
                  value={form.confirmPassword}
                  onChange={update('confirmPassword')}
                  error={fieldErrors.confirmPassword}
                />
                <button className="btn btn--primary" type="submit" data-busy={busy} disabled={busy}>
                  {busy ? <span className="spinner" aria-hidden="true" /> : null}
                  {busy ? 'Creating account…' : 'Create account'}
                </button>
              </form>

              <p className="auth-form__switch" style={{ marginTop: 'var(--space-md)' }}>
                Already registered? <Link to="/login">Sign in</Link>
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
