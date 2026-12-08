// Read-only DDI context for the pharmacist prescription review. It shows what the governed DDI service said about the
// products the customer selected. It never reports "safe": a missing check or a service failure is shown as such.
import React from 'react'
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react'

import { getDdiPresentation } from '../../services/storefrontDdiService'

const TONES = {
  red: { color: '#991b1b', background: '#fff1f0', Icon: ShieldAlert },
  yellow: { color: '#92400e', background: '#fffbeb', Icon: AlertTriangle },
  green: { color: '#065f46', background: 'var(--rx-approved-bg)', Icon: CheckCircle2 },
  unknown: { color: '#475569', background: '#f1f5f9', Icon: HelpCircle },
}

function uncheckedOf(context) {
  const unchecked = context?.coverage?.unchecked
  return Array.isArray(unchecked) ? unchecked : []
}

// True unless the check was run, covered EVERY prescription medicine and found nothing: in every other state the
// pharmacist must review the interactions manually (and acknowledges it before approving).
export function needsManualReview(context, approvedCount = 0) {
  const clearAndComplete =
    context?.state === 'CHECKED' &&
    context.coverage?.complete === true &&
    context.status === 'CLEAR_WITH_LIMITATIONS'

  if (!clearAndComplete) return true

  // A repeated ingredient is never "clear" (mirrors the server rule).
  if (Array.isArray(context.duplicate_therapy) && context.duplicate_therapy.length > 0) return true

  // Same rule as the server (prescriptionDdiContext.needsManualReview): approving more medicines than the check
  // covered is never "complete".
  return Number(approvedCount) > Number(context.coverage?.checked_count ?? 0)
}

// Duplicate-ingredient findings are independent of pairwise interactions: they are shown whatever the interaction
// result is, and never as safe. Only what the API states is displayed: the service sends product titles (SAME_SALT,
// SAME_PRODUCT_SELECTED_TWICE) or the AI service's own sentence naming the ingredient (AI_DUPLICATE_INGREDIENT, shown
// verbatim). No ingredient name is ever derived here, and an unrecognised finding is still surfaced.
export function describeDuplicateTherapy(context) {
  const findings = context?.state === 'CHECKED' && Array.isArray(context.duplicate_therapy) ? context.duplicate_therapy : []
  if (findings.length === 0) return null

  const items = findings.map((finding) => {
    const products = Array.isArray(finding?.products) ? finding.products.filter((x) => typeof x === 'string' && x) : []
    if (finding?.reason === 'AI_DUPLICATE_INGREDIENT') return products.join(' ') || 'Duplicate active ingredient reported (no detail supplied).'
    if (finding?.reason === 'SAME_SALT') return products.length ? `${products.join(' + ')}: recorded as the same ingredient.` : 'Products recorded as the same ingredient (names not supplied).'
    if (finding?.reason === 'SAME_PRODUCT_SELECTED_TWICE') return products.length ? `${products.join(', ')}: the same product is on two lines.` : 'The same product is on two lines.'
    return products.length ? `${products.join(' + ')}: possible duplicate (reason not recognised).` : 'A possible duplicate was reported (details unavailable).'
  })

  return {
    tone: 'yellow',
    title: 'Possible duplicate therapy - manual review required',
    detail: 'The interaction check does not assess duplicate therapy. This warning stands whatever the interaction result is.',
    items,
  }
}

export function describeDdiContext(context) {
  if (!context || context.state === 'NOT_CHECKED') {
    return {
      tone: 'unknown',
      title: 'Not checked',
      detail: 'No catalogue product was selected by the customer, so no interaction check was run for any medicine. Check them manually.',
    }
  }

  if (context.state !== 'CHECKED') {
    return {
      tone: 'unknown',
      title: 'Interaction check unavailable',
      detail: 'The interaction service could not be reached for this prescription. Do not treat this as clear; check manually.',
    }
  }

  const presentation = getDdiPresentation({ status: context.status, highest_severity: context.highest_severity })
  const unchecked = uncheckedOf(context)
  const duplicates = Array.isArray(context.duplicate_therapy) ? context.duplicate_therapy : []
  const coverage = context.coverage
  const coverageText = coverage
    ? `Checked ${coverage.checked_count} of ${coverage.total_medicines} medicine(s): ${context.checked_products.join(', ')}.`
    : `Checked: ${context.checked_products.join(', ')}.`

  if (unchecked.length > 0 && presentation.tone === 'green') {
    // A clear answer about part of the prescription says nothing about the rest.
    return {
      tone: 'unknown',
      title: 'Partial check - manual review required',
      detail: `${coverageText} Not checked: ${unchecked.join(', ')}. No conclusion about the whole prescription can be drawn.`,
    }
  }

  if (duplicates.length > 0 && presentation.tone === 'green') {
    // Same ingredient more than once is duplicate therapy: never shown as a plain green result.
    const text = duplicates
      .map((d) => (d.reason === 'AI_DUPLICATE_INGREDIENT'
        ? d.products.join(' ')
        : `${d.products.join(' + ')} (${d.reason === 'SAME_SALT' ? 'same ingredient' : 'same product on two lines'})`))
      .join('; ')
    return {
      tone: 'yellow',
      title: 'Possible duplicate therapy - manual review required',
      detail: `${coverageText} Repeated: ${text}. The interaction check does not assess duplicate therapy.`,
      duplicateShown: true,
    }
  }

  return {
    tone: presentation.tone,
    title: presentation.text,
    detail: `${presentation.detail} ${coverageText}${unchecked.length ? ` Not checked: ${unchecked.join(', ')}.` : ''}`,
  }
}


// Session 6E: graded severity, ungraded evidence and NOT CHECKED rows are worded differently for the pharmacist.
function severityText(pair) {
  if (['Minor', 'Moderate', 'Major', 'Severe', 'Critical'].includes(pair.severity)) return `${pair.severity} interaction`;
  if (pair.severity_basis === 'NOT_GRADED' || pair.severity === 'Unknown') return 'interaction found, severity not graded by the source';
  if (typeof pair.coverage === 'string' && pair.coverage.startsWith('NOT_CHECKED')) return 'NOT CHECKED - no evidence and no model coverage';
  if (pair.coverage === 'MODEL_UNSUPPORTED_NO_KNOWN_RECORD') return 'NOT CHECKED - outside the model, no known record';
  if (pair.workflow_action === 'FLAG_MODEL_SIGNAL') return 'model signal only, no clinical severity';
  return pair.severity || 'severity not available';
}

export function DdiBanner({ tone: toneName, title, detail }) {
  const tone = TONES[toneName] || TONES.unknown

  return (
    <div role="status" data-tone={toneName} style={{ display: 'flex', gap: '0.75rem', padding: '0.9rem', borderRadius: 12, background: tone.background, color: tone.color }}>
      <tone.Icon size={20} style={{ flexShrink: 0 }} />
      <div>
        <p style={{ fontWeight: 600, fontSize: '0.875rem', margin: 0 }}>{title}</p>
        <p style={{ fontSize: '0.78rem', margin: '0.2rem 0 0' }}>{detail}</p>
      </div>
    </div>
  )
}

export default function PrescriptionDdiContext({ context, acknowledged = false, onAcknowledge, approvedCount = 0 }) {
  const view = describeDdiContext(context)
  const pairs = context?.state === 'CHECKED' ? context.pairs : []
  const duplicate = describeDuplicateTherapy(context)

  return (
    <div
      data-testid="ddi-context"
      data-tone={view.tone}
      style={{ background: 'white', border: '1px solid var(--dash-border)', borderRadius: 'var(--dash-radius)', boxShadow: 'var(--dash-shadow)' }}
    >
      <div style={{ padding: '1rem 1.25rem', borderBottom: '1px solid var(--dash-border)' }}>
        <h3 style={{ fontFamily: 'var(--font-display)', fontWeight: 600, fontSize: '0.95rem', color: 'var(--navy)', margin: 0 }}>
          Interaction Analysis
        </h3>
      </div>

      <div style={{ padding: '0.75rem 1.25rem', display: 'grid', gap: '0.6rem' }}>
        <DdiBanner {...view} />

        {duplicate && !view.duplicateShown && (
          <div data-testid="ddi-duplicate-warning">
            <DdiBanner {...duplicate} />
          </div>
        )}
        {duplicate && (
          <ul data-testid="ddi-duplicate-items" style={{ margin: 0, paddingLeft: '1.1rem', fontSize: '0.8rem', color: '#92400e' }}>
            {duplicate.items.map((item, index) => <li key={index}>{item}</li>)}
          </ul>
        )}

        {pairs.map((pair, index) => (
          <div key={`${pair.a}-${pair.b}-${index}`} style={{ fontSize: '0.8rem', color: 'var(--navy)' }}>
            <strong>{pair.a}</strong> + <strong>{pair.b}</strong>
            {pair.ingredient_a && pair.ingredient_b && <> ({pair.ingredient_a} + {pair.ingredient_b})</>}
            : {severityText(pair)} ({pair.workflow_action.replace(/_/g, ' ').toLowerCase()})
            {pair.evidence_sources?.length > 0 && (
              <div data-testid="ddi-pair-source" style={{ color: 'var(--text-muted, #64748b)' }}>
                Source: {pair.evidence_sources.join(', ')}{pair.evidence_verification === 'PENDING_VERIFICATION' ? ' (pending verification)' : ''}
              </div>
            )}
            {pair.evidence?.length > 0 && (
              <div data-testid="ddi-pair-evidence" style={{ color: 'var(--text-muted, #64748b)' }}>{pair.evidence[0]}</div>
            )}
            {(pair.applicability_notes || []).map((note) => (
              <div data-testid="ddi-pair-applicability" key={note} style={{ color: '#92400e' }}>{note}</div>
            ))}
          </div>
        ))}

        {needsManualReview(context, approvedCount) && onAcknowledge && (
          <label style={{ display: 'flex', gap: '0.5rem', alignItems: 'flex-start', fontSize: '0.8rem', color: 'var(--navy)' }}>
            <input
              checked={acknowledged}
              data-testid="ddi-acknowledge"
              onChange={(event) => onAcknowledge(event.target.checked)}
              type="checkbox"
            />
            <span>I have reviewed these medicines for interactions myself (required before approving).</span>
          </label>
        )}

        <p className="sf-muted" style={{ fontSize: '0.72rem', margin: 0 }}>
          Decision support only. The pharmacist decides; no medicine is approved automatically.
        </p>
      </div>
    </div>
  )
}
