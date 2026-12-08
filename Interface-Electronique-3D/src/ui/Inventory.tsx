// Inventaire technique : un catalogue des composants, généré depuis components.ts.
import { Download, Box, Package } from 'lucide-react';
import { useState } from 'react';
import { useUI } from '../state/store';
import { COMPONENTS, CATEGORY_LABEL } from '../data/components';
import { USED_PINS, connectionsOfComponent } from '../lib/graph';
import { StatusBadge } from './common';
import type { ComponentDef } from '../data/types';

function Thumb({ c }: { c: ComponentDef }) {
  const [err, setErr] = useState(false);
  return (
    <div className="inv-thumb">
      {err ? <Package size={36} color="#3b4a63" /> : <img src={`thumbs/${c.id}.png`} alt={c.name} loading="lazy" onError={() => setErr(true)} />}
      {c.quantityNote && <span className="qty">{c.quantityNote}</span>}
    </div>
  );
}

function csvCell(v: string | number) {
  const s = String(v).replace(/"/g, '""');
  return `"${s}"`;
}

export function exportCsv() {
  const head = ['Identifiant', 'Nom', 'Référence', 'Statut de la référence', 'Catégorie', 'Sous-ensemble', 'Alimentation', 'Niveau logique', 'Broches utilisées', 'Branchements', 'À vérifier'];
  const rows = COMPONENTS.map((c) => [
    c.id,
    c.name,
    c.reference,
    c.referenceStatus,
    CATEGORY_LABEL[c.category],
    c.subsystem,
    c.supply,
    c.logic,
    [...(USED_PINS.get(c.id) ?? [])].join(' '),
    connectionsOfComponent(c.id).filter((k) => k.cable !== 'insertion').length,
    c.toVerify.join(' | '),
  ]);
  const csv = '﻿' + [head, ...rows].map((r) => r.map(csvCell).join(';')).join('\r\n');
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
  a.download = 'inventaire_parking_G1.csv';
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

export function Inventory() {
  const selection = useUI((s) => s.selection);
  const select = useUI((s) => s.select);
  const set = useUI((s) => s.set);
  const cats = [...new Set(COMPONENTS.map((c) => c.category))];
  return (
    <div className="inventory">
      <div className="inv-head">
        <h2>Inventaire technique · {COMPONENTS.length} éléments</h2>
        <button className="btn small" onClick={exportCsv}>
          <Download size={13} /> Exporter en CSV
        </button>
      </div>
      <div>
        {cats.map((cat) => (
          <div key={cat}>
            <div className="section-title">{CATEGORY_LABEL[cat]}</div>
            <div className="inv-grid">
              {COMPONENTS.filter((c) => c.category === cat).map((c) => {
                const used = USED_PINS.get(c.id)?.size ?? 0;
                const total = c.pins.filter((p) => !p.decorative).length;
                return (
                  <div key={c.id} className={`inv-card ${selection?.type === 'component' && selection.id === c.id ? 'selected' : ''}`} onClick={() => select({ type: 'component', id: c.id })}>
                    <Thumb c={c} />
                    <div className="inv-body">
                    <div className="inv-name">{c.name}</div>
                    <div className="inv-ref">{c.reference}</div>
                    <div className="inv-foot" style={{ alignItems: 'center' }}>
                      <StatusBadge status={c.referenceStatus} short />
                      <span className="muted small" style={{ flex: 1 }}>
                        {used}/{total} broches
                      </span>
                      <button
                        className="mini-btn"
                        title="Inspecter en 3D"
                        onClick={(e) => {
                          e.stopPropagation();
                          set({ inspect: c.id });
                        }}
                      >
                        <Box size={14} />
                      </button>
                    </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
        <p className="muted small" style={{ marginTop: 16 }}>
          Vignettes rendues à partir des modèles 3D de l’interface (aucune photographie réelle fournie). Les références « à vérifier » sont des hypothèses annoncées comme telles.
        </p>
      </div>
    </div>
  );
}
