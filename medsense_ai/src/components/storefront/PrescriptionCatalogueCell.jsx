// Catalogue column of the prescription review: shows what the AI service returned for one line, lets the customer
// choose an offered product or search the live catalogue, and never pre-selects or confirms anything.
import React, { useState } from 'react';

import { Search, X } from 'lucide-react';

import {
  reviewStateLabel,
  selectionFromOffer,
  selectionFromSearchResult,
} from '../../utils/prescriptionReview';

const STRENGTH_TEXT = {
  MATCHED: 'strength matches',
  NOT_DECLARED: 'strength not stated in catalogue',
};

function offerLabel(offer) {
  return (
    offer.genericName ||
    offer.title ||
    `Product ${offer.productId}`
  );
}

function sourceText(offer) {
  if (offer.source === 'catalogue_match') {
    return 'Catalogue match';
  }
  return offer.kind === 'FUZZY'
    ? 'Similar name'
    : 'Name match';
}

export default function PrescriptionCatalogueCell({
  row,
  disabled = false,
  onSelect,
  onClear,
  searchProducts,
}) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState('');

  const selected = row.selectedProduct || null;
  const offers = Array.isArray(row.offers) ? row.offers : [];
  const canSearch =
    !disabled &&
    row.action !== 'rejected' &&
    typeof searchProducts === 'function';

  const runSearch = async () => {
    const text = query.trim();
    if (text.length < 2) {
      setSearchError('Type at least 2 letters.');
      setResults([]);
      return;
    }
    setSearching(true);
    setSearchError('');
    try {
      const found = await searchProducts(text);
      setResults(
        (Array.isArray(found) ? found : [])
          .map(selectionFromSearchResult)
          .filter(Boolean)
          .slice(0, 6)
      );
      if (!Array.isArray(found) || found.length === 0) {
        setSearchError('No catalogue product matches that search.');
      }
    } catch {
      setSearchError('Catalogue search is unavailable. Try again.');
      setResults([]);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div style={{ display: 'grid', gap: '0.45rem' }}>
      <span
        className="sf-muted"
        style={{ fontSize: '0.8rem' }}
        data-testid="review-state"
      >
        {reviewStateLabel(row)}
      </span>

      {selected && (
        <div
          className="sf-badge-success"
          data-testid="selected-product"
          style={{ display: 'flex', gap: '0.4rem', alignItems: 'center' }}
        >
          <span>
            Chosen: {selected.genericName || selected.title}
            {selected.requiresRx ? ' (Rx)' : ''}
          </span>
          {!disabled && (
            <button
              aria-label="Remove chosen product"
              className="sf-button-secondary"
              onClick={() => onClear(row.key)}
              type="button"
            >
              <X size={12} />
            </button>
          )}
        </div>
      )}

      {offers.length > 0 && (
        <fieldset
          disabled={disabled || row.action === 'rejected'}
          style={{ border: 0, margin: 0, padding: 0 }}
        >
          <legend className="sf-muted" style={{ fontSize: '0.8rem' }}>
            Suggested products (not confirmed)
          </legend>
          {offers.map((offer) => (
            <label
              key={`${offer.source}-${offer.productId}`}
              style={{
                display: 'flex',
                gap: '0.4rem',
                alignItems: 'flex-start',
                marginTop: '0.25rem',
              }}
            >
              <input
                checked={selected?.productId === offer.productId}
                name={`offer-${row.key}`}
                onChange={() => onSelect(row.key, selectionFromOffer(offer))}
                type="radio"
              />
              <span>
                <strong>{offerLabel(offer)}</strong>
                {offer.requiresRx ? ' (prescription only)' : ''}
                <span
                  className="sf-muted"
                  style={{ display: 'block', fontSize: '0.78rem' }}
                >
                  {sourceText(offer)}
                  {offer.strengthEvidence && STRENGTH_TEXT[offer.strengthEvidence]
                    ? ` - ${STRENGTH_TEXT[offer.strengthEvidence]}`
                    : ''}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
      )}

      {canSearch && (
        <div style={{ display: 'grid', gap: '0.3rem' }}>
          <div style={{ display: 'flex', gap: '0.3rem' }}>
            <input
              aria-label="Search catalogue"
              className="sf-input"
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  runSearch();
                }
              }}
              placeholder="Search catalogue"
              value={query}
            />
            <button
              aria-label="Search"
              className="sf-button-secondary"
              disabled={searching}
              onClick={runSearch}
              type="button"
            >
              <Search size={14} />
            </button>
          </div>

          {searchError && (
            <span className="sf-muted" role="status" style={{ fontSize: '0.8rem' }}>
              {searchError}
            </span>
          )}

          {results.map((result) => (
            <button
              className="sf-button-secondary"
              key={result.productId}
              onClick={() => {
                onSelect(row.key, result);
                setResults([]);
                setQuery('');
              }}
              style={{ textAlign: 'left' }}
              type="button"
            >
              {result.title || result.genericName}{result.title && result.genericName ? ` (${result.genericName})` : ""}
              {result.requiresRx ? ' (prescription only)' : ''}
              {result.inStock === false ? ' - out of stock' : ''}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
