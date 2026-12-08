// Read-only evidence for the pharmacist prescription review: the extracted OCR text and, per medicine, the OCR line,
// what the AI service offered (with its source) and what the customer chose. It decides nothing and edits nothing.
import React from 'react'

const SOURCE_TEXT = {
  catalogue_match: 'catalogue match',
  ai_suggestion: 'AI name suggestion',
}

export function buildEvidenceMap(medicines) {
  const evidence = {}
  ;(Array.isArray(medicines) ? medicines : []).forEach((medicine, index) => {
    const id = medicine?.id || `medicine-${index + 1}`
    evidence[id] = {
      source: medicine?.source || null,
      ocrText: medicine?.ocrText || null,
      ocrName: medicine?.ocrName || null,
      ocrStrength: medicine?.ocrStrength || null,
      instructionText: medicine?.instructionText || null,
      instructionAssociation: medicine?.instructionAssociation || null,
      instructionFields: medicine?.instructionFields || null,
      selectedProduct: medicine?.selectedProduct || null,
      aiOffers: Array.isArray(medicine?.aiOffers) ? medicine.aiOffers : [],
    }
  })
  return evidence
}

export function RawOcrBlock({ text }) {
  return (
    <div data-testid="raw-ocr" style={{ fontSize: '0.74rem', color: 'var(--gray-600)' }}>
      <strong>Extracted text (OCR, unverified)</strong>
      <pre
        style={{
          whiteSpace: 'pre-wrap',
          margin: '0.25rem 0 0',
          padding: '0.5rem 0.6rem',
          borderRadius: 8,
          background: 'var(--dash-bg)',
          fontFamily: 'inherit',
          maxHeight: 130,
          overflowY: 'auto',
        }}
      >
        {text || 'No OCR text was stored for this prescription.'}
      </pre>
    </div>
  )
}

export function MedicineEvidence({ evidence }) {
  if (!evidence) {
    return null
  }
  const { ocrText, selectedProduct, aiOffers, source, instructionText, instructionAssociation, instructionFields } = evidence
  if (!ocrText && !selectedProduct && aiOffers.length === 0 && !instructionText) {
    return null
  }
  const line = { fontSize: '0.66rem', color: 'var(--gray-400)', fontWeight: 300, marginTop: 2 }
  return (
    <div data-testid="medicine-evidence">
      {ocrText && <p style={line}>OCR line: {ocrText}</p>}
      {instructionText && (
        <p style={line} data-testid="instruction-evidence">
          Instruction text on the prescription (OCR, {instructionAssociation === 'SAME_LINE' ? 'same line' : 'line below the medicine'}, NOT confirmed): {instructionText}
          {instructionFields && [
            instructionFields.dose && `dose "${instructionFields.dose}"`,
            instructionFields.frequency && `frequency "${instructionFields.frequency}"`,
            instructionFields.duration && `duration "${instructionFields.duration}"`,
            instructionFields.route && `route "${instructionFields.route}"`,
          ].filter(Boolean).length > 0 && (
            <> (stated: {[
              instructionFields.dose && `dose "${instructionFields.dose}"`,
              instructionFields.frequency && `frequency "${instructionFields.frequency}"`,
              instructionFields.duration && `duration "${instructionFields.duration}"`,
              instructionFields.route && `route "${instructionFields.route}"`,
            ].filter(Boolean).join(', ')})</>
          )}
          . Confirm the instructions with the original image.
        </p>
      )}
      {selectedProduct ? (
        <p style={line} data-testid="customer-choice">
          Customer chose: {selectedProduct.generic_name || selectedProduct.title}
          {selectedProduct.requires_rx ? ' (Rx)' : ''}
          {' - '}
          {selectedProduct.selection_source === 'ai_offered' ? 'from AI offers' : 'from catalogue search'}
          {selectedProduct.name_text_consistent === false ? ' - NAME DOES NOT MATCH TYPED TEXT' : ''}
        </p>
      ) : (
        source !== 'rejected' && <p style={line}>No product chosen by the customer.</p>
      )}
      {aiOffers.map((offer) => (
        <p key={`${offer.source}-${offer.productId}`} style={line}>
          AI offered: {offer.genericName || offer.title || `Product ${offer.productId}`}
          {' ('}
          {SOURCE_TEXT[offer.source] || offer.source}
          {offer.strengthEvidence === 'MATCHED' ? ', strength matches' : ''}
          {offer.strengthEvidence === 'NOT_DECLARED' ? ', strength not stated' : ''}
          {')'}
        </p>
      ))}
    </div>
  )
}
