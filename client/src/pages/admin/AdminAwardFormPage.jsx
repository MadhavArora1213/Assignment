import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import client from '../../api/client.js';
import { TextField, SelectField, TextareaField } from '../../components/Field.jsx';
import { useToast } from '../../context/ToastContext.jsx';

const AGE_GROUPS = ['8-17', '18-24', '25-40', '41+'];

const EMPTY_FORM = {
  title: '',
  description: '',
  eligibilityCriteria: '',
  ageGroups: ['8-17', '18-24', '25-40', '41+'],
  isActive: true,
};

/** Create + edit share one form component; `mode` picks the flow. */
export default function AdminAwardFormPage({ mode }) {
  const { id } = useParams();
  const toast = useToast();
  const navigate = useNavigate();

  const isEdit = mode === 'edit';
  const [form, setForm] = useState(EMPTY_FORM);
  const [loading, setLoading] = useState(isEdit);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    let cancelled = false;
    client
      .get(`/admin/awards/${id}`)
      .then((res) => {
        if (cancelled) return;
        const { title, description, eligibilityCriteria, ageGroups, isActive } = res.data;
        setForm({ title, description, eligibilityCriteria, ageGroups, isActive });
      })
      .catch((err) => {
        if (!cancelled) toast.error(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, isEdit]);

  const update = (name) => (event) => {
    const value = event.target.value;
    setForm((current) => ({ ...current, [name]: value }));
    setFieldErrors((current) => ({ ...current, [name]: undefined }));
    setFormError(null);
  };

  const toggleAgeGroup = (group) => {
    setForm((current) => ({
      ...current,
      ageGroups: current.ageGroups.includes(group)
        ? current.ageGroups.filter((g) => g !== group)
        : [...current.ageGroups, group],
    }));
    setFieldErrors((current) => ({ ...current, ageGroups: undefined }));
  };

  const onSubmit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setFormError(null);
    setFieldErrors({});

    if (form.ageGroups.length === 0) {
      setFieldErrors({ ageGroups: 'Select at least one age group.' });
      setBusy(false);
      return;
    }

    try {
      if (isEdit) {
        await client.patch(`/admin/awards/${id}`, form);
        toast.success('Category updated.');
      } else {
        await client.post('/admin/awards', form);
        toast.success('Category created.');
      }
      navigate('/admin/awards', { replace: true });
    } catch (err) {
      if (err.fieldErrors) setFieldErrors(err.fieldErrors);
      else setFormError(err.message);
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div aria-busy="true" aria-label="Loading category" style={{ display: 'grid', gap: 'var(--space-sm)' }}>
        <div className="skeleton" style={{ height: '2rem', width: '40%' }} />
        <div className="skeleton" style={{ height: '6rem' }} />
      </div>
    );
  }

  return (
    <section aria-labelledby="award-form-title">
      <div className="admin-head">
        <h2 id="award-form-title" className="admin-head__title">
          {isEdit ? 'Edit category' : 'Create a category'}
        </h2>
        <div className="admin-head__actions">
          <Link to="/admin/awards" className="btn btn--quiet">
            ← Back to categories
          </Link>
        </div>
      </div>

      <form className="nominate-form" style={{ maxWidth: '40rem' }} onSubmit={onSubmit} noValidate>
        {formError && <p className="form-error">{formError}</p>}

        <TextField
          label="Category title"
          name="title"
          required
          placeholder="e.g. Community Champion"
          value={form.title}
          onChange={update('title')}
          error={fieldErrors.title}
        />

        <TextareaField
          label="Description"
          name="description"
          required
          rows={4}
          hint="What the honour recognises. Shown on the public catalogue card."
          value={form.description}
          onChange={update('description')}
          error={fieldErrors.description}
        />

        <TextareaField
          label="Eligibility criteria"
          name="eligibilityCriteria"
          required
          rows={4}
          hint="Who may be nominated, and what evidence is expected."
          value={form.eligibilityCriteria}
          onChange={update('eligibilityCriteria')}
          error={fieldErrors.eligibilityCriteria}
        />

        <fieldset className="field" style={{ border: 0, padding: 0, margin: 0 }}>
          <legend className="field__label" style={{ padding: 0 }}>
            Age groups served
          </legend>
          <div className="check-row">
            {AGE_GROUPS.map((group) => (
              <span className="check" key={group}>
                <input
                  type="checkbox"
                  id={`age-${group}`}
                  checked={form.ageGroups.includes(group)}
                  onChange={() => toggleAgeGroup(group)}
                />
                <label htmlFor={`age-${group}`}>Ages {group.replace('-', '–')}</label>
              </span>
            ))}
          </div>
          <p className={`field__helper ${fieldErrors.ageGroups ? 'field__helper--error' : ''}`}>
            {fieldErrors.ageGroups ?? 'Nominations are only accepted from these groups.'}
          </p>
        </fieldset>

        <label className="switch">
          <input
            type="checkbox"
            checked={form.isActive}
            onChange={(event) => setForm((current) => ({ ...current, isActive: event.target.checked }))}
          />
          Visible on the public catalogue (active)
        </label>

        <div className="form-actions">
          <button className="btn btn--primary" type="submit" data-busy={busy} disabled={busy}>
            {busy ? <span className="spinner" aria-hidden="true" /> : null}
            {busy ? 'Saving…' : isEdit ? 'Save changes' : 'Create category'}
          </button>
          <Link className="btn btn--quiet" to="/admin/awards">
            Cancel
          </Link>
        </div>
      </form>
    </section>
  );
}
