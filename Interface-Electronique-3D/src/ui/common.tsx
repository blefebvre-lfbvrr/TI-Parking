import { CheckCircle2, CircleHelp, Info } from 'lucide-react';
import type { Status } from '../data/types';
import { STATUS_LABEL, SIGNAL_COLORS, SIGNAL_LABEL } from '../data/connections';
import type { SignalType } from '../data/types';

export function StatusBadge({ status, short }: { status: Status; short?: boolean }) {
  const Icon = status === 'confirme' ? CheckCircle2 : status === 'deduit' ? Info : CircleHelp;
  const txt = short ? (status === 'confirme' ? 'Confirmé' : status === 'deduit' ? 'Déduit' : 'À vérifier') : STATUS_LABEL[status];
  return (
    <span className={`status ${status}`} title={STATUS_LABEL[status]}>
      <Icon size={11} /> {txt}
    </span>
  );
}

export function SignalChip({ signal }: { signal: SignalType }) {
  return (
    <span className="chip">
      <span className="swatch" style={{ background: SIGNAL_COLORS[signal], width: 12 }} />
      {SIGNAL_LABEL[signal]}
    </span>
  );
}
