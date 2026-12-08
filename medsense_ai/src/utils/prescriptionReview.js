// Pure helpers for the customer prescription review (no React, no network).
// Everything here is DISPLAY/payload shaping: the AI result is evidence, the customer decides, and the backend
// re-validates every product selection against the active catalogue (it never trusts anything but the numeric id).

const MAX_OFFERS = 6;

function list(value) {
  return Array.isArray(value) ? value : [];
}

function offerFromProduct(product, extra) {
  return {
    productId: Number(product?.product_id),
    title: product?.product_title || null,
    genericName: product?.product_generic_name || null,
    salt: product?.product_salt || null,
    requiresRx: product?.product_requires_rx === true,
    ...extra,
  };
}

/**
 * Catalogue options the AI service returned for one OCR candidate.
 * Source `catalogue_match` = authoritative matcher result (UNIQUE/AMBIGUOUS candidates);
 * source `ai_suggestion` = non-authoritative suggestion layer (exact or fuzzy).
 * Nothing is ever pre-selected.
 */
export function candidateOffers(candidateId, aiResult) {
  const offers = [];
  let status = null;
  let note = null;

  if (!candidateId) {
    return { status, note, offers };
  }

  const match = list(aiResult?.product_matches).find(
    (entry) => entry?.candidate_id === candidateId
  )?.product_match;

  if (match) {
    status = match.status || null;
    for (const product of list(match.products)) {
      offers.push(
        offerFromProduct(product, {
          source: 'catalogue_match',
          strengthEvidence: product?.strength_evidence_status || null,
          similarity: null,
          kind: match.status || null,
        })
      );
    }
  }

  const suggestion = list(aiResult?.product_suggestions).find(
    (entry) => entry?.prescription_candidate_id === candidateId
  );

  if (suggestion) {
    note = suggestion.message || null;
    for (const product of list(suggestion.suggestions)) {
      if (offers.some((offer) => offer.productId === Number(product?.product_id))) {
        continue;
      }
      offers.push(
        offerFromProduct(product, {
          source: 'ai_suggestion',
          strengthEvidence: product?.strength_evidence_status || null,
          similarity:
            typeof product?.similarity_score === 'number'
              ? product.similarity_score
              : null,
          kind: product?.suggestion_kind || suggestion.status || null,
        })
      );
    }
  }

  return {
    status,
    note,
    offers: offers
      .filter((offer) => Number.isSafeInteger(offer.productId) && offer.productId > 0)
      .slice(0, MAX_OFFERS),
  };
}

/** Storefront product ids look like "prod-123"; the backend authority is the numeric id. */
export function numericProductId(value) {
  if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) {
    return value;
  }
  const match = /^(?:prod-)?([0-9]{1,15})$/.exec(String(value ?? '').trim());
  if (!match) {
    return null;
  }
  const parsed = Number(match[1]);
  return Number.isSafeInteger(parsed) && parsed > 0 ? parsed : null;
}

/** A selection object from an AI offer. */
export function selectionFromOffer(offer) {
  return {
    productId: offer.productId,
    title: offer.title,
    genericName: offer.genericName,
    requiresRx: offer.requiresRx === true,
    origin: offer.source === 'catalogue_match' ? 'ai_match' : 'ai_suggestion',
    inStock: null,
  };
}

/** A selection object from a storefront catalogue search result; null when it has no usable id. */
export function selectionFromSearchResult(result) {
  const productId = numericProductId(result?.id);
  if (productId === null) {
    return null;
  }
  return {
    productId,
    title: result?.name || null,
    genericName: result?.genericName || null,
    requiresRx: result?.requiresPrescription === true,
    origin: 'catalogue_search',
    inStock: typeof result?.inStock === 'boolean' ? result.inStock : null,
  };
}

/** Short customer-facing state for one row; never claims the medicine is confirmed or safe. */
export function reviewStateLabel(row) {
  if (row.action === 'rejected') {
    return 'Line rejected';
  }
  if (row.selectedProduct) {
    return 'Product chosen - pharmacist will verify';
  }
  const status = row.offerStatus;
  if (row.offers?.length > 1 && status === 'AMBIGUOUS_CANDIDATES') {
    return 'Several products match - choose one or search';
  }
  if (row.offers?.length > 0) {
    return 'Possible product found - please confirm or search';
  }
  return 'No catalogue product found automatically - search the catalogue or leave it for the pharmacist';
}

/** The exact confirmation payload; selected_product_id is the only product channel and is never sent for rejected lines. */
export function buildConfirmationPayload(rows) {
  return rows.map((row) => {
    const rejected = row.action === 'rejected';
    const entry = {
      candidate_id: row.candidate_id,
      action: row.action,
      name: rejected
        ? String(row.name || row.originalName || '').trim()
        : String(row.name || '').trim(),
      strength: String(row.strength || '').trim() || null,
    };
    if (!rejected && row.selectedProduct?.productId) {
      entry.selected_product_id = row.selectedProduct.productId;
    }
    return entry;
  });
}
