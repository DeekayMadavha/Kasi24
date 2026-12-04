import { Link } from 'react-router-dom';
import { kindLabel } from '../../services/listingService';

export const formatRand = (amount) =>
  amount == null ? 'Not stated' : `R${Number(amount).toLocaleString('en-ZA', { maximumFractionDigits: 0 })}`;

export default function ListingCard({ listing }) {
  const photo = listing.images?.[0];
  const verified = listing.provider?.verification_status === 'approved';
  const amenities = (listing.amenities ?? []).slice(0, 3);
  const to = `/listings/${listing.id}`;

  return (
    <article className="stay-card">
      <Link to={to} className="stay-card__media" tabIndex={-1} aria-hidden="true">
        {photo ? (
          <img src={photo.url} alt="" loading="lazy" />
        ) : (
          <span className="stay-card__empty">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M3 11.5 12 4l9 7.5V20h-6v-5H9v5H3v-8.5Z" /></svg>
            No photo yet
          </span>
        )}
        <span className="stay-card__kind">{kindLabel(listing.kind)}</span>
        {verified && <span className="stay-card__verified">&#10003; Verified</span>}
      </Link>
      <div className="stay-card__body">
        <p className="stay-card__price">{formatRand(listing.monthly_rent_zar)} <span>per month</span></p>
        <h3 className="stay-card__title"><Link to={to}>{listing.title}</Link></h3>
        <p className="stay-card__meta">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11Z" /><circle cx="12" cy="10" r="2.5" /></svg>
          {listing.area?.name ?? 'Area not stated'}
          {listing.max_occupants ? <span> &middot; up to {listing.max_occupants} {listing.max_occupants === 1 ? 'person' : 'people'}</span> : null}
        </p>
        {amenities.length > 0 && (
          <ul className="stay-card__chips" aria-label="Included">
            {amenities.map((a) => <li key={a.code}>{a.label}</li>)}
          </ul>
        )}
      </div>
    </article>
  );
}
