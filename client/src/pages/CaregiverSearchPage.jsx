import { useSearchParams } from 'react-router-dom';
import { caregiversApi } from '../api/endpoints';
import { useApi } from '../hooks/useApi';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import Alert from '../components/Alert';
import CaregiverCard from '../components/CaregiverCard';
import FormField from '../components/FormField';
import Loading from '../components/Loading';
import { SERVICES, SERVICE_LABELS } from '../utils/format';

/**
 * Filters live in the URL (?city=Toronto&service=transportation) so results can be
 * bookmarked or shared, and the browser Back button works as expected.
 */
export default function CaregiverSearchPage() {
  useDocumentTitle('Find a caregiver');
  const [params, setParams] = useSearchParams();
  const filters = Object.fromEntries(params);
  const query = params.toString();
  const { data, loading, error } = useApi(() => caregiversApi.search(filters), [query]);

  function handleSubmit(e) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const next = {};
    for (const [k, v] of form.entries()) if (v) next[k] = v;
    setParams(next);
  }

  return (
    <>
      <h1>Find a caregiver</h1>
      <form
        className="card form"
        onSubmit={handleSubmit}
        aria-label="Search filters"
        style={{ marginBottom: '2rem' }}
      >
        <div className="form-row">
          <FormField
            label="City"
            name="city"
            defaultValue={filters.city || ''}
            hint="e.g. Mississauga"
          />
          <FormField
            as="select"
            label="Service"
            name="service"
            defaultValue={filters.service || ''}
          >
            <option value="">Any service</option>
            {SERVICES.map((s) => (
              <option key={s} value={s}>
                {SERVICE_LABELS[s]}
              </option>
            ))}
          </FormField>
          <FormField
            label="Min $/hour"
            name="minRate"
            type="number"
            min="0"
            defaultValue={filters.minRate || ''}
          />
          <FormField
            label="Max $/hour"
            name="maxRate"
            type="number"
            min="0"
            defaultValue={filters.maxRate || ''}
          />
          <FormField
            as="select"
            label="Sort by"
            name="sort"
            defaultValue={filters.sort || 'rating'}
          >
            <option value="rating">Highest rated</option>
            <option value="price_asc">Price: low to high</option>
            <option value="price_desc">Price: high to low</option>
          </FormField>
        </div>
        <div className="row">
          <button type="submit" className="btn btn--primary">
            Search
          </button>
          <button type="button" className="btn btn--secondary" onClick={() => setParams({})}>
            Clear filters
          </button>
        </div>
      </form>

      {/* aria-live announces the number of results after each search */}
      <div aria-live="polite">
        {loading ? (
          <Loading label="Searching caregivers…" />
        ) : error ? (
          <Alert type="error">{error.message}</Alert>
        ) : (
          <>
            <p>
              <strong>{data.total}</strong> caregiver{data.total === 1 ? '' : 's'} found.
            </p>
            {data.caregivers.length ? (
              <div className="grid">
                {data.caregivers.map((c) => (
                  <CaregiverCard key={c._id} caregiver={c} />
                ))}
              </div>
            ) : (
              <p className="empty">No caregivers match these filters. Try removing some filters.</p>
            )}
          </>
        )}
      </div>
    </>
  );
}
