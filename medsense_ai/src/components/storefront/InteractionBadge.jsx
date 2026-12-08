// SRS EUC-04: Inline interaction status feedback for warnings and safe-check confirmations.
import React from 'react';
import { AlertTriangle, CheckCircle2, HelpCircle, ShieldAlert } from 'lucide-react';

const config = {
  low: { className: 'sf-badge-success', icon: CheckCircle2, label: 'Low interaction risk' },
  moderate: { className: 'sf-badge-warning', icon: AlertTriangle, label: 'Review recommended' },
  unknown: { className: 'sf-badge-warning', icon: HelpCircle, label: 'Unknown - pharmacist review required' },
  high: { className: 'sf-badge-danger', icon: ShieldAlert, label: 'Pharmacist review needed' },
};

// `tone` (green/yellow/red/unknown) is the explicit DDI state; `level` is kept for older callers.
const TONE_TO_LEVEL = { green: 'low', yellow: 'moderate', red: 'high', unknown: 'unknown' };

export default function InteractionBadge({ level = 'low', tone, text }) {
  // DDI callers use factual workflow states rather than clinical severity labels.
  const visualLevel = TONE_TO_LEVEL[tone] ||
    (level === 'clear'
      ? 'low'
      : level === 'checking' || level === 'review'
        ? 'moderate'
        : level);
  const entry = config[visualLevel] || config.low;
  const Icon = entry.icon;

  return (
    <span className={entry.className}>
      <Icon size={14} />
      {text || entry.label}
    </span>
  );
}
