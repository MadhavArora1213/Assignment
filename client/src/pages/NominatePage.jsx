import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import client from '../api/client.js';
import Masthead from '../components/Masthead.jsx';
import Footer from '../components/Footer.jsx';
import { TextField, SelectField, TextareaField } from '../components/Field.jsx';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';

const AGE_GROUPS = [
  { value: '8-17', label: 'Ages 8–17' },
  { value: '18-24', label: 'Ages 18–24' },
  { value: '25-40', label: 'Ages 25–40' },
  { value: '41+', label: 'Ages 41+' },
];

const EMPTY_FORM = {
  awardId: '',
  nominationType: 'self',
  nomineeName: '',
  ageGroup: '',
  mobile: '',
  email: '',
  socialUrl: '',
  bio: '',
  guardianName: '',
  guardianRelation: '',
  guardianMobile: '',
  guardianEmail: '',
};

export default function NominatePage() {
  const { user } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const preselectedAward = searchParams.get('award') ?? '';

  const [awards, setAwards] = useState([]);
  const [usage, setUsage] = useState({ remaining: 2, categories: [] });
  const [form, setForm] = useState({ ...EMPTY_FORM, awardId: preselectedAward });
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [submitted, setSubmitted] = useState(null);

  useEffect(() => {
    let cancelled = false;

    const loadAwards = client
      .get('/awards', { params: { limit: 50 } })
      .then((res) => {
        if (!cancelled) setAwards(res.data);
      })
      .catch((err) => toast.error(err.message));

    const loadUsage = client
      .get('/nominations/me')
      .then((res) => {
        if (!cancelled) setUsage(res.meta.usage);
      })
      .catch(() => {}); // no nominations yet is not an error state worth a toast

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const update = (name) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setFormError(null);
  };

  const isMinor = form.ageGroup === '8-17';
  const quotaFull = usage.remaining <= 0;

  const onSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    setFieldErrors({});

    const payload = {
      awardId: form.awardId,
      nominationType: form.nominationType,
      nomineeName: form.nominationType === 'self' ? user.name : form.nomineeName,
      ageGroup: form.ageGroup,
      mobile: form.mobile,
      email: form.email,
      bio: form.bio,
      ...(form.socialUrl ? { socialUrl: form.socialUrl } : {}),
      ...(isMinor
        ? {
            guardian: {
              name: form.guardianName,
              relation: form.guardianRelation,
              mobile: form.guardianMobile,
              ...(form.guardianEmail ? { email: form.guardianEmail } : {}),
            },
          }
        : {}),
    };

    try {
      const res = await client.post('/nominations', payload);
      setSubmitted(res.data);
      setUsage((current) => ({ ...current, remaining: current.remaining - 1 }));
    } catch (err) {
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      else setFormError(err.message);
      if (err.code === 'NOMINATION_LIMIT_REACHED') {
        setUsage((current) => ({ ...current, remaining: 0 }));
      }
      setBusy(false);
    }
  };

  const awardOptions = [
    { value: '', label: 'Choose a category…' },
    ...awards.map((award) => ({ value: award._id, label: award.title })),
  ];

  return (
    <div className="page">
      <Masthead />
      <main className="page-body">
        <div className="shell">
          {submitted ? (
            <section className="submitted-note" aria-labelledby="submitted-title">
              <h2 id="submitted-title">Nomination received.</h2>
              <p>
                Your entry for <strong>{submitted.award?.title}</strong> is with the programme
                committee.
              </p>
              <p className="submitted-note__id">{submitted.nominationId}</p>
              <p className="submitted-note__hint">
                Keep this Nomination ID — it tracks your submission in “My nominations”.
              </p>
              <div className="form-actions" style={{ justifyContent: 'center', width: '100%' }}>
                <Link className="btn btn--primary" to="/my-nominations">
                  View my nominations
                </Link>
                {usage.remaining > 0 && (
                  <button
                    type="button"
                    className="btn"
                    onClick={() => {
                      setSubmitted(null);
                      setForm({ ...EMPTY_FORM });
                      setBusy(false);
                    }}
                  >
                    Nominate again
                  </button>
                )}
              </div>
            </section>
          ) : (
            <>
              <div className="inventory-head">
                <div>
                  <p className="eyebrow">Nomination form</p>
                  <h1 className="inventory-head__title">Nominate for an honour</h1>
                  <p className="inventory-head__sub">
                    For yourself, or for someone whose work deserves the room's attention.
                  </p>
                </div>
              </div>

              <div className="nominate-layout">
                <form className="nominate-form" onSubmit={onSubmit} noValidate>
                  {formError && <p className="form-error">{formError}</p>}

                  <SelectField
                    label="Award category"
                    name="awardId"
                    required
                    hint="One nomination per category, two categories per account."
                    options={awardOptions}
                    value={form.awardId}
                    onChange={update('awardId')}
                    error={fieldErrors.awardId}
                    disabled={quotaFull}
                  />

                  <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
                    <legend className="field__label" style={{ padding: 0 }}>
                      Who are you nominating?
                    </legend>
                    <div className="radio-row">
                      <span className="radio">
                        <input
                          type="radio"
                          id="type-self"
                          name="nominationType"
                          value="self"
                          checked={form.nominationType === 'self'}
                          onChange={update('nominationType')}
                        />
                        <label htmlFor="type-self">Myself</label>
                      </span>
                      <span className="radio">
                        <input
                          type="radio"
                          id="type-someone"
                          name="nominationType"
                          value="someone"
                          checked={form.nominationType === 'someone'}
                          onChange={update('nominationType')}
                        />
                        <label htmlFor="type-someone">Someone else</label>
                      </span>
                    </div>
                    <p className="field__helper">
                      {form.nominationType === 'self'
                        ? 'The nominee name will be taken from your account.'
                        : 'Enter the nominee’s details below.'}
                    </p>
                  </fieldset>

                  {form.nominationType === 'someone' && (
                    <TextField
                      label="Nominee name"
                      name="nomineeName"
                      required
                      placeholder="Their full name"
                      value={form.nomineeName}
                      onChange={update('nomineeName')}
                      error={fieldErrors.nomineeName}
                    />
                  )}

                  <div className="form-grid-2">
                    <SelectField
                      label="Age group"
                      name="ageGroup"
                      required
                      options={AGE_GROUPS}
                      value={form.ageGroup}
                      onChange={update('ageGroup')}
                      error={fieldErrors.ageGroup}
                    />
                    <TextField
                      label="Mobile number"
                      name="mobile"
                      type="tel"
                      required
                      placeholder="+91 98765 43210"
                      value={form.mobile}
                      onChange={update('mobile')}
                      error={fieldErrors.mobile}
                    />
                  </div>

                  <div className="form-grid-2">
                    <TextField
                      label="Email address"
                      name="email"
                      type="email"
                      required
                      placeholder="nominee@example.com"
                      value={form.email}
                      onChange={update('email')}
                      error={fieldErrors.email}
                    />
                    <TextField
                      label="Social media profile"
                      name="socialUrl"
                      type="url"
                      hint="Optional — a profile or published work."
                      placeholder="https://instagram.com/…"
                      value={form.socialUrl}
                      onChange={update('socialUrl')}
                      error={fieldErrors.socialUrl}
                    />
                  </div>

                  <TextareaField
                    label="Introduction"
                    name="bio"
                    required
                    hint="20–1500 characters. Tell the committee what the work is and why it matters."
                    placeholder="What has the nominee built, taught, or changed…"
                    value={form.bio}
                    onChange={update('bio')}
                    error={fieldErrors.bio}
                  />

                  {isMinor && (
                    <div className="guardian-block">
                      <h3 className="form-section-title">Parent / legal guardian</h3>
                      <p className="guardian-block__note">
                        Required for nominees aged 8–17. The committee verifies consent before
                        review.
                      </p>
                      <div className="form-grid-2">
                        <TextField
                          label="Guardian name"
                          name="guardianName"
                          required
                          value={form.guardianName}
                          onChange={update('guardianName')}
                          error={fieldErrors['guardian.name']}
                        />
                        <TextField
                          label="Relation to nominee"
                          name="guardianRelation"
                          required
                          placeholder="parent, guardian, …"
                          value={form.guardianRelation}
                          onChange={update('guardianRelation')}
                          error={fieldErrors['guardian.relation']}
                        />
                      </div>
                      <div className="form-grid-2" style={{ marginTop: 'var(--space-md)' }}>
                        <TextField
                          label="Guardian mobile"
                          name="guardianMobile"
                          type="tel"
                          required
                          value={form.guardianMobile}
                          onChange={update('guardianMobile')}
                          error={fieldErrors['guardian.mobile']}
                        />
                        <TextField
                          label="Guardian email"
                          name="guardianEmail"
                          type="email"
                          value={form.guardianEmail}
                          onChange={update('guardianEmail')}
                          error={fieldErrors['guardian.email']}
                        />
                      </div>
                    </div>
                  )}

                  <div className="form-actions">
                    <button
                      className="btn btn--primary"
                      type="submit"
                      data-busy={busy}
                      disabled={busy || quotaFull || !form.awardId}
                    >
                      {busy ? <span className="spinner" aria-hidden="true" /> : null}
                      {busy ? 'Submitting…' : 'Submit nomination'}
                    </button>
                    <Link className="btn btn--quiet" to="/">
                      Cancel
                    </Link>
                  </div>
                </form>

                {/* Quota rail — makes the two-category rule visible up front */}
                <aside className="quota-card" aria-labelledby="quota-title">
                  <h3 id="quota-title" className="quota-card__title">
                    Your nomination allowance
                  </h3>
                  <p className="quota-card__remaining tnum">
                    {usage.remaining} of 2 categories left
                  </p>
                  {usage.categories.length > 0 && (
                    <p className="quota-card__used">
                      Already nominated in:{' '}
                      {usage.categories.map((c) => c.title).join(' · ')}
                    </p>
                  )}
                  <div className="quota-card__rules">
                    <p>One nomination per award category.</p>
                    <p>At most two distinct categories per account.</p>
                    <p>Guardian details required for ages 8–17.</p>
                  </div>
                </aside>
              </div>
            </>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}
