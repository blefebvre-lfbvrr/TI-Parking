import { useMemo, useState } from 'react';
import { Search, Eye, EyeOff, Focus, ChevronDown, ChevronRight, ChevronLeft, TriangleAlert, Filter, FileText, RotateCcw } from 'lucide-react';
import { useUI } from '../state/store';
import { COMPONENTS, SUBSYSTEMS } from '../data/components';
import { CONNECTIONS, FAMILY_LABEL, SIGNAL_COLORS, familyOf } from '../data/connections';
import { ANOMALIES } from '../data/anomalies';
import { SOURCE_DOCS } from '../data/sources';
import type { Family } from '../data/types';
import { StatusBadge } from './common';

const FAMILY_COLOR: Record<Family, string> = {
  alimentation: SIGNAL_COLORS.alim,
  masse: '#4b5563',
  communication: SIGNAL_COLORS.tx,
  capteur: SIGNAL_COLORS.capteur,
  commande: SIGNAL_COLORS.commande,
};

export function LeftPanel() {
  const open = useUI((s) => s.leftOpen);
  const set = useUI((s) => s.set);
  const search = useUI((s) => s.search);
  const hidden = useUI((s) => s.hidden);
  const selection = useUI((s) => s.selection);
  const isolated = useUI((s) => s.isolated);
  const families = useUI((s) => s.families);
  const onlyToVerify = useUI((s) => s.onlyToVerify);
  const select = useUI((s) => s.select);
  const toggleHidden = useUI((s) => s.toggleHidden);
  const focus = useUI((s) => s.focus);
  const [closed, setClosed] = useState<Record<string, boolean>>({});

  const q = search.trim().toLowerCase();
  const filtered = useMemo(
    () =>
      COMPONENTS.filter(
        (c) =>
          !q ||
          c.name.toLowerCase().includes(q) ||
          c.reference.toLowerCase().includes(q) ||
          c.pins.some((p) => p.label.toLowerCase() === q || p.id.toLowerCase() === q),
      ),
    [q],
  );
  const connHits = useMemo(
    () =>
      q.length >= 2
        ? CONNECTIONS.filter((c) => c.func.toLowerCase().includes(q) || c.id.includes(q) || c.to.p.toLowerCase() === q || c.from.p.toLowerCase() === q).slice(0, 8)
        : [],
    [q],
  );
  const counts = useMemo(() => {
    const m: Record<Family, number> = { alimentation: 0, masse: 0, communication: 0, capteur: 0, commande: 0 };
    for (const c of CONNECTIONS) if (c.cable !== 'insertion') m[familyOf(c)]++;
    return m;
  }, []);

  return (
    <aside className={`panel left ${open ? '' : 'collapsed'}`}>
      <button className="collapse-tab" title={open ? 'Replier' : 'Déplier'} onClick={() => set({ leftOpen: !open })}>
        {open ? <ChevronLeft size={14} /> : <ChevronRight size={14} />}
      </button>
      <div className="panel-head">
        <span>Composants</span>
        <button className="btn small ghost" title="Tout réafficher" onClick={() => set({ hidden: [], isolated: null })}>
          <RotateCcw size={13} /> Tout afficher
        </button>
      </div>
      <div className="panel-body">
        <div className="search">
          <Search size={15} color="#8b9ab3" />
          <input placeholder="Rechercher un composant, une broche (D53, A0…)" value={search} onChange={(e) => set({ search: e.target.value })} />
        </div>
        {isolated && (
          <div className="callout info" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Composant isolé</span>
            <button className="btn small" onClick={() => set({ isolated: null })}>
              Quitter
            </button>
          </div>
        )}
        <div className="section">
          {SUBSYSTEMS.map((sub) => {
            const items = filtered.filter((c) => c.subsystem === sub);
            if (!items.length) return null;
            const isClosed = closed[sub];
            const allHidden = items.every((c) => hidden.includes(c.id));
            return (
              <div className="tree-group" key={sub}>
                <div className="tree-group-head" onClick={() => setClosed({ ...closed, [sub]: !isClosed })}>
                  {isClosed ? <ChevronRight size={13} /> : <ChevronDown size={13} />}
                  <span style={{ flex: 1 }}>{sub}</span>
                  <button
                    className="mini-btn"
                    title={allHidden ? 'Afficher le sous-ensemble' : 'Masquer le sous-ensemble'}
                    onClick={(e) => {
                      e.stopPropagation();
                      const ids = items.map((c) => c.id);
                      set({ hidden: allHidden ? hidden.filter((h) => !ids.includes(h)) : [...new Set([...hidden, ...ids])] });
                    }}
                  >
                    {allHidden ? <EyeOff size={13} /> : <Eye size={13} />}
                  </button>
                </div>
                {!isClosed &&
                  items.map((c) => {
                    const isHidden = hidden.includes(c.id);
                    const sel = selection?.type === 'component' && selection.id === c.id;
                    return (
                      <div
                        key={c.id}
                        className={`tree-item ${sel ? 'selected' : ''} ${isHidden ? 'hidden-item' : ''}`}
                        onClick={() => {
                          select({ type: 'component', id: c.id });
                          focus(c.id);
                        }}
                      >
                        <span className="dot" style={{ background: c.referenceStatus === 'a_verifier' ? '#fbbf24' : c.referenceStatus === 'deduit' ? '#60a5fa' : '#34d399' }} title="Statut de la référence" />
                        <span className="name">{c.name}</span>
                        <span className="mini">
                          <button
                            className="mini-btn"
                            title="Isoler"
                            onClick={(e) => {
                              e.stopPropagation();
                              set({ isolated: isolated === c.id ? null : c.id, selection: { type: 'component', id: c.id } });
                              focus(c.id);
                            }}
                          >
                            <Focus size={13} />
                          </button>
                          <button
                            className="mini-btn"
                            title={isHidden ? 'Afficher' : 'Masquer'}
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleHidden(c.id);
                            }}
                          >
                            {isHidden ? <EyeOff size={13} /> : <Eye size={13} />}
                          </button>
                        </span>
                      </div>
                    );
                  })}
              </div>
            );
          })}
          {connHits.length > 0 && (
            <>
              <div className="section-title">Branchements trouvés</div>
              {connHits.map((c) => (
                <div key={c.id} className="tree-item" onClick={() => select({ type: 'connection', id: c.id })}>
                  <span className="swatch" style={{ background: SIGNAL_COLORS[c.signal] }} />
                  <span className="name">{c.func}</span>
                </div>
              ))}
            </>
          )}
        </div>

        <div className="section-title">
          <Filter size={12} /> Filtres des câbles
        </div>
        {(Object.keys(FAMILY_LABEL) as Family[]).map((f) => (
          <label className="check" key={f}>
            <input type="checkbox" checked={families[f]} onChange={(e) => set({ families: { ...families, [f]: e.target.checked } })} />
            <span className="swatch" style={{ background: FAMILY_COLOR[f] }} />
            <span style={{ flex: 1 }}>{FAMILY_LABEL[f]}</span>
            <span className="muted small">{counts[f]}</span>
          </label>
        ))}
        <label className="check">
          <input type="checkbox" checked={onlyToVerify} onChange={(e) => set({ onlyToVerify: e.target.checked })} />
          <StatusBadge status="a_verifier" short />
          <span style={{ flex: 1 }}>Connexions non confirmées seulement</span>
        </label>
        <div className="btn-row" style={{ marginTop: 6 }}>
          <button className="btn small" onClick={() => set({ families: { alimentation: true, masse: true, communication: true, capteur: true, commande: true }, onlyToVerify: false })}>
            Tout cocher
          </button>
          <button className="btn small" onClick={() => set({ families: { alimentation: false, masse: false, communication: false, capteur: false, commande: false } })}>
            Tout décocher
          </button>
        </div>

        <div className="section-title">
          <TriangleAlert size={12} /> Points de vigilance ({ANOMALIES.length})
        </div>
        {ANOMALIES.map((a) => (
          <div
            key={a.id}
            className={`tree-item ${selection?.type === 'anomaly' && selection.id === a.id ? 'selected' : ''}`}
            style={{ paddingLeft: 6 }}
            onClick={() => select({ type: 'anomaly', id: a.id })}
          >
            <span className="dot" style={{ background: a.level === 'danger' ? '#f87171' : a.level === 'attention' ? '#fbbf24' : '#60a5fa' }} />
            <span className="name" title={a.title}>
              {a.title}
            </span>
          </div>
        ))}

        <div className="section-title">
          <FileText size={12} /> Documents analysés
        </div>
        {SOURCE_DOCS.map((d) => (
          <div key={d.id} className="card" style={{ padding: '8px 10px' }}>
            <div style={{ fontWeight: 600, fontSize: 12 }}>{d.title}</div>
            <div className="muted small" style={{ marginTop: 3 }}>
              {d.trust}
            </div>
            {d.image && (
              <a className="small" style={{ color: '#7dd3fc' }} href={d.image} target="_blank" rel="noreferrer">
                Ouvrir l’image
              </a>
            )}
          </div>
        ))}
      </div>
    </aside>
  );
}
