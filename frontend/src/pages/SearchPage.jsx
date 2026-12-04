import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import ListingCard, { formatRand } from '../components/listings/ListingCard';
import {
  LISTING_KINDS,
  areaIdsWithChildren,
  findAreaByName,
  getAreas,
  kindLabel,
  searchListings,
} from '../services/listingService';

// Accommodation page. Filters live in the URL (?q=&area=&kind=&maxRent=&sort=) so results can be shared
// and the landing page can link here.
const RENT_OPTIONS = [1000, 1500, 2000, 2500, 3500, 5000];

export default function SearchPage() {
  const [params, setParams] = useSearchParams();
  const areaName = params.get('area') ?? '';
  const kind = params.get('kind') ?? '';
  const maxRent = params.get('maxRent') ?? '';
  const q = params.get('q') ?? '';
  const sort = params.get('sort') ?? 'newest';

  const [areas, setAreas] = useState([]);
  const [listings, setListings] = useState([]);
  const [status, setStatus] = useState('loading'); // loading | ready | error
  const [errorMessage, setErrorMessage] = useState('');
  const [areasReady, setAreasReady] = useState(false);
  const [qInput, setQInput] = useState(q);

  useEffect(() => {
    getAreas()
      .then(setAreas)
      .catch(() => setAreas([]))
      .finally(() => setAreasReady(true));
  }, []);

  useEffect(() => { setQInput(q); }, [q]);

  const selectedArea = useMemo(() => findAreaByName(areas, areaName), [areas, areaName]);
  const unknownArea = Boolean(areaName) && areas.length > 0 && !selectedArea;

  useEffect(() => {
    // Wait for areas so a typed area name can be resolved before the first query (avoids searching twice).
    if (!areasReady) return undefined;
    let cancelled = false;
    setStatus('loading');
    searchListings({
      areaIds: selectedArea ? areaIdsWithChildren(areas, selectedArea.id) : undefined,
      kind: kind || undefined,
      maxRent: maxRent ? Number(maxRent) : undefined,
      q: q || undefined,
      sort,
    })
      .then((rows) => {
        if (cancelled) return;
        setListings(rows);
        setStatus('ready');
      })
      .catch((err) => {
        if (cancelled) return;
        setErrorMessage(err.message);
        setStatus('error');
      });
    return () => { cancelled = true; };
  }, [areasReady, areas, selectedArea, kind, maxRent, q, sort]);

  function updateParam(key, value) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: true });
  }

  // Typing in the keyword box updates the URL shortly after the person stops typing.
  useEffect(() => {
    if (qInput.trim() === q) return undefined;
    const t = setTimeout(() => updateParam('q', qInput.trim()), 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [qInput]);

  const activeFilters = [
    q && { key: 'q', label: `“${q}”` },
    areaName && selectedArea && { key: 'area', label: selectedArea.name },
    kind && { key: 'kind', label: kindLabel(kind) },
    maxRent && { key: 'maxRent', label: `Up to ${formatRand(maxRent)}` },
  ].filter(Boolean);

  const clearAll = () => setParams(new URLSearchParams(), { replace: true });
  const heading = selectedArea ? `Stays in ${selectedArea.name}` : 'Find a place to stay';

  return (
    <div className="stays">
      <header className="stays__head">
        <div className="wrap">
          <p className="stays__crumb">Accommodation</p>
          <h1>{heading}</h1>
          <p className="stays__sub">Rooms, shacks and backyard rooms from local providers. Send an enquiry to connect directly.</p>

          <form className="stays__search" role="search" onSubmit={(e) => { e.preventDefault(); updateParam('q', qInput.trim()); }} aria-label="Filter stays">
            <label className="stays__q">
              <span>Search</span>
              <input type="search" value={qInput} onChange={(e) => setQInput(e.target.value)} placeholder="Backyard room, own entrance, near the taxi rank..." />
            </label>
            <label>
              <span>Area</span>
              <select value={selectedArea ? selectedArea.name : ''} onChange={(e) => updateParam('area', e.target.value)}>
                <option value="">All areas</option>
                {areas.map((a) => <option key={a.id} value={a.name}>{a.name}</option>)}
              </select>
            </label>
            <label>
              <span>Max rent (per month)</span>
              <select value={maxRent} onChange={(e) => updateParam('maxRent', e.target.value)}>
                <option value="">Any price</option>
                {RENT_OPTIONS.map((r) => <option key={r} value={r}>Up to {formatRand(r)}</option>)}
                {maxRent && !RENT_OPTIONS.includes(Number(maxRent)) && <option value={maxRent}>Up to {formatRand(maxRent)}</option>}
              </select>
            </label>
            <button type="submit" className="btn btn--primary">Search</button>
          </form>

          <div className="stays__types" role="group" aria-label="Type of stay">
            <button type="button" className={`pill${kind ? '' : ' pill--on'}`} aria-pressed={!kind} onClick={() => updateParam('kind', '')}>All types</button>
            {LISTING_KINDS.map((k) => (
              <button key={k.value} type="button" className={`pill${kind === k.value ? ' pill--on' : ''}`} aria-pressed={kind === k.value} onClick={() => updateParam('kind', kind === k.value ? '' : k.value)}>
                {k.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="wrap stays__results">
        <div className="stays__bar">
          <div>
            <p className="stays__count" role="status">
              {status === 'loading' && 'Loading stays...'}
              {status === 'ready' && `${listings.length} ${listings.length === 1 ? 'stay' : 'stays'} found`}
              {status === 'error' && 'Something went wrong'}
            </p>
            {activeFilters.length > 0 && (
              <ul className="stays__active" aria-label="Active filters">
                {activeFilters.map((f) => (
                  <li key={f.key}>
                    {f.label}
                    <button type="button" aria-label={`Remove filter ${f.label}`} onClick={() => updateParam(f.key, '')}>&times;</button>
                  </li>
                ))}
                <li className="stays__clear"><button type="button" onClick={clearAll}>Clear all</button></li>
              </ul>
            )}
          </div>
          <label className="stays__sort">
            <span>Sort by</span>
            <select value={sort} onChange={(e) => updateParam('sort', e.target.value === 'newest' ? '' : e.target.value)}>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: low to high</option>
              <option value="price_desc">Price: high to low</option>
            </select>
          </label>
        </div>

        {unknownArea && <p className="stays__note">We don&apos;t list &ldquo;{areaName}&rdquo; yet, so here are stays from all areas.</p>}

        {status === 'loading' && (
          <div className="stay-grid" aria-hidden="true">
            {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} className="stay-skeleton" />)}
          </div>
        )}
        {status === 'error' && <p role="alert" className="form__error">Could not load stays: {errorMessage}</p>}
        {status === 'ready' && listings.length === 0 && (
          <div className="stays__empty">
            <h2>No stays match your search yet</h2>
            <p>{activeFilters.length > 0 ? 'Try another area, a higher rent or fewer filters.' : 'New stays are being reviewed and will appear here soon.'}</p>
            {activeFilters.length > 0 && <button type="button" className="btn btn--primary" onClick={clearAll}>Clear all filters</button>}
          </div>
        )}
        {status === 'ready' && listings.length > 0 && (
          <div className="stay-grid">
            {listings.map((l) => <ListingCard key={l.id} listing={l} />)}
          </div>
        )}
      </div>
    </div>
  );
}
