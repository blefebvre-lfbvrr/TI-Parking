// Fiches techniques du panneau de droite : composant, branchement, broche, anomalie.
// Toutes les informations viennent de la source de données centralisée (src/data).
import { ArrowRight, ArrowLeftRight, Crosshair, Focus, Box, Cable as CableIcon, EyeOff, TriangleAlert, ImageOff } from 'lucide-react';
import { useUI } from '../state/store';
import { COMPONENT_MAP, CATEGORY_LABEL } from '../data/components';
import { CONNECTION_MAP, CONNECTIONS, SIGNAL_LABEL, familyOf, FAMILY_LABEL } from '../data/connections';
import { ANOMALIES } from '../data/anomalies';
import { connectionsOfComponent, connectionsOfPin, endpointLabel, neighbours, pinDef, USED_PINS } from '../lib/graph';
import { cableColor } from '../scene/Cables';
import type { ConnectionDef, Endpoint } from '../data/types';
import { StatusBadge, SignalChip } from './common';

const CABLE_LABEL: Record<string, string> = {
  dupont: 'Fil Dupont',
  grove: 'Câble Grove 4 fils',
  servo: 'Câble 3 fils du servomoteur',
  nappe: 'Nappe du clavier',
  fil: 'Fils du module',
  usb: 'Câble USB',
  insertion: 'Insertion directe dans la breadboard',
};
const DIR_LABEL: Record<ConnectionDef['direction'], string> = {
  aller: 'De la source vers la destination',
  retour: 'De la destination vers la source',
  bidirectionnel: 'Bidirectionnel',
  sans: 'Sans objet (alimentation ou masse)',
};

function EndpointBox({ e }: { e: Endpoint }) {
  const select = useUI((s) => s.select);
  const comp = COMPONENT_MAP.get(e.c);
  const pin = pinDef(e.c, e.p);
  return (
    <div className="endpoint" onClick={() => select({ type: 'pin', c: e.c, p: e.p })} style={{ cursor: 'pointer' }} title="Afficher la fiche de la broche">
      <div className="c">{comp?.name ?? e.c}</div>
      <div className="p">
        {pin?.label ?? e.p}
        {e.c === 'shield' && pin?.routesTo ? <span className="muted"> → Mega {pin.routesTo}</span> : null}
      </div>
    </div>
  );
}

function ConnRow({ c, from }: { c: ConnectionDef; from?: string }) {
  const select = useUI((s) => s.select);
  const physical = useUI((s) => s.physicalColors);
  const [a, b] = from && c.to.c === from ? [c.to, c.from] : [c.from, c.to];
  return (
    <div className="conn-row" onClick={() => select({ type: 'connection', id: c.id })}>
      <span className="swatch" style={{ background: cableColor(c, physical) }} />
      <span className="pin">{pinDef(a.c, a.p)?.label ?? a.p}</span>
      <span className="arrow">→</span>
      <span style={{ flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{endpointLabel(b)}</span>
      {c.status !== 'confirme' && <StatusBadge status={c.status} short />}
    </div>
  );
}

function Sources({ list }: { list: string[] }) {
  return (
    <>
      <div className="section-title">Sources</div>
      <ul className="list">
        {list.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </>
  );
}

// ------------------------------------------------------------------ composant
export function ComponentSheet({ id }: { id: string }) {
  const c = COMPONENT_MAP.get(id)!;
  const set = useUI((s) => s.set);
  const focus = useUI((s) => s.focus);
  const select = useUI((s) => s.select);
  const isolated = useUI((s) => s.isolated);
  const onlySel = useUI((s) => s.onlySelectedCables);
  const toggleHidden = useUI((s) => s.toggleHidden);
  const used = USED_PINS.get(id) ?? new Set();
  const realPins = c.pins.filter((p) => !p.decorative);
  const conns = connectionsOfComponent(id).filter((k) => k.cable !== 'insertion' || id === 'breadboard' || id === 'r1' || id === 'r2');
  const anomalies = ANOMALIES.filter((a) => a.related.includes(id) || a.related.some((r) => conns.some((k) => k.id === r)));
  const showAllPins = realPins.length <= 40 || id === 'mega' || id === 'nodemcu';
  return (
    <>
      <div className="sheet-title">{c.name}</div>
      <div className="sheet-ref">
        {c.reference} <StatusBadge status={c.referenceStatus} short />
      </div>
      <div className="chips" style={{ marginTop: 8 }}>
        <span className="chip">{CATEGORY_LABEL[c.category]}</span>
        <span className="chip">{c.subsystem}</span>
        {c.quantityNote && <span className="chip">{c.quantityNote}</span>}
      </div>
      <div className="btn-row" style={{ marginTop: 10 }}>
        <button className="btn small" onClick={() => focus(id)} title="Centrer la caméra">
          <Crosshair size={13} /> Centrer
        </button>
        <button className={`btn small ${isolated === id ? 'primary' : ''}`} onClick={() => set({ isolated: isolated === id ? null : id })}>
          <Focus size={13} /> Isoler
        </button>
        <button className={`btn small ${onlySel ? 'primary' : ''}`} onClick={() => set({ onlySelectedCables: !onlySel })} title="N’afficher que les câbles de ce composant">
          <CableIcon size={13} /> Ses câbles seuls
        </button>
        <button className="btn small" onClick={() => set({ inspect: id })}>
          <Box size={13} /> Inspecter en 3D
        </button>
        <button className="btn small ghost" onClick={() => toggleHidden(id)} title="Masquer ce composant">
          <EyeOff size={13} /> Masquer
        </button>
      </div>

      <div className="photo-box">
        {c.photo ? (
          <img src={c.photo} alt={c.name} />
        ) : (
          <div className="muted small" style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            <ImageOff size={16} /> Aucune photographie réelle de ce composant n’a été fournie. Modèle 3D à dimensions typiques : utiliser « Inspecter en 3D ».
          </div>
        )}
      </div>

      <div className="section-title">Rôle dans le système</div>
      <p className="para">{c.role}</p>

      <div className="section-title">Caractéristiques</div>
      <table className="spec-table">
        <tbody>
          {c.specs.map((s) => (
            <tr key={s.label}>
              <td>{s.label}</td>
              <td>
                {s.value} {s.status && s.status !== 'confirme' ? <StatusBadge status={s.status} short /> : null}
              </td>
            </tr>
          ))}
          <tr>
            <td>Alimentation</td>
            <td>{c.supply}</td>
          </tr>
          <tr>
            <td>Niveau logique</td>
            <td>{c.logic}</td>
          </tr>
          <tr>
            <td>Dimensions (mm)</td>
            <td>
              {c.size[0]} × {c.size[2]} × {c.size[1]} (L × l × h, typiques)
            </td>
          </tr>
        </tbody>
      </table>

      <div className="section-title">Fonctionnement</div>
      <p className="para">{c.explanation}</p>

      {realPins.length > 0 && (
        <>
          <div className="section-title">
            Broches : {used.size} utilisée{used.size > 1 ? 's' : ''} / {realPins.length}
          </div>
          {showAllPins ? (
            <div className="chips">
              {realPins.map((p) => (
                <button
                  key={p.id}
                  className="chip"
                  style={{
                    cursor: 'pointer',
                    borderColor: used.has(p.id) ? '#38bdf8' : undefined,
                    color: used.has(p.id) ? '#e0f2fe' : '#6b7a93',
                    background: used.has(p.id) ? 'rgba(56,189,248,.14)' : undefined,
                  }}
                  title={`${p.label}${p.func ? ' : ' + p.func : ''}${used.has(p.id) ? ' (utilisée)' : ' (libre)'}`}
                  onClick={() => select({ type: 'pin', c: id, p: p.id })}
                >
                  {p.label}
                </button>
              ))}
            </div>
          ) : null}
          <div className="muted small" style={{ marginTop: 6 }}>
            Bleu : broche utilisée · gris : broche disponible.
          </div>
        </>
      )}

      {conns.length > 0 && (
        <>
          <div className="section-title">Branchements ({conns.length})</div>
          {conns.map((k) => (
            <ConnRow key={k.id} c={k} from={id} />
          ))}
        </>
      )}

      <div className="section-title">Composants reliés</div>
      <div className="chips">
        {neighbours(id).map((n) => (
          <button
            key={n}
            className="chip"
            style={{ cursor: 'pointer' }}
            onClick={() => {
              select({ type: 'component', id: n });
              focus(n);
            }}
          >
            {COMPONENT_MAP.get(n)?.short ?? n}
          </button>
        ))}
      </div>

      <div className="section-title">Informations confirmées</div>
      {c.confirmed.length ? (
        <ul className="list ok">
          {c.confirmed.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      ) : (
        <p className="muted small">Aucune information confirmée par deux sources.</p>
      )}
      <div className="section-title">À vérifier</div>
      {c.toVerify.length ? (
        <ul className="list warn">
          {c.toVerify.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      ) : (
        <p className="muted small">Rien de signalé.</p>
      )}
      {anomalies.length > 0 && (
        <>
          <div className="section-title">
            <TriangleAlert size={12} /> Points de vigilance
          </div>
          {anomalies.map((a) => (
            <div key={a.id} className={`callout ${a.level === 'danger' ? 'danger' : a.level === 'attention' ? 'warn' : 'info'}`} style={{ cursor: 'pointer' }} onClick={() => select({ type: 'anomaly', id: a.id })}>
              {a.title}
            </div>
          ))}
        </>
      )}
      <Sources list={c.sources} />
    </>
  );
}

// ------------------------------------------------------------------ branchement
export function ConnectionSheet({ id }: { id: string }) {
  const c = CONNECTION_MAP.get(id)!;
  const physical = useUI((s) => s.physicalColors);
  const select = useUI((s) => s.select);
  const anomalies = ANOMALIES.filter((a) => a.related.includes(id));
  const DirIcon = c.direction === 'bidirectionnel' ? ArrowLeftRight : ArrowRight;
  return (
    <>
      <div className="sheet-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <span className="swatch" style={{ background: cableColor(c, physical), width: 18, height: 8 }} />
        Branchement
      </div>
      <div className="sheet-ref">{c.func}</div>
      <div className="chips" style={{ marginTop: 8 }}>
        <SignalChip signal={c.signal} />
        <span className="chip">{FAMILY_LABEL[familyOf(c)]}</span>
        <StatusBadge status={c.status} />
      </div>
      <div className="flow">
        <EndpointBox e={c.from} />
        <div className="mid">
          <DirIcon size={16} style={{ transform: c.direction === 'retour' ? 'scaleX(-1)' : undefined }} />
        </div>
        <EndpointBox e={c.to} />
      </div>
      <table className="spec-table">
        <tbody>
          <tr>
            <td>Type de signal</td>
            <td>{SIGNAL_LABEL[c.signal]}</td>
          </tr>
          <tr>
            <td>Tension</td>
            <td>{c.voltage ?? 'Non précisée'}</td>
          </tr>
          <tr>
            <td>Sens</td>
            <td>{DIR_LABEL[c.direction]}</td>
          </tr>
          <tr>
            <td>Support</td>
            <td>{CABLE_LABEL[c.cable]}</td>
          </tr>
          <tr>
            <td>Couleur du fil</td>
            <td>
              {c.physicalColor ? (
                <>
                  {c.physicalColor.name} <span className="muted small">({c.physicalColor.source})</span>
                </>
              ) : (
                <span className="muted">Non documentée : couleur conventionnelle affichée</span>
              )}
            </td>
          </tr>
          <tr>
            <td>Statut</td>
            <td>
              <StatusBadge status={c.status} />
            </td>
          </tr>
        </tbody>
      </table>
      {c.note && (
        <>
          <div className="section-title">Remarque</div>
          <p className="para">{c.note}</p>
        </>
      )}
      {c.caution && <div className="callout danger">{c.caution}</div>}
      {anomalies.map((a) => (
        <div key={a.id} className={`callout ${a.level === 'danger' ? 'danger' : a.level === 'attention' ? 'warn' : 'info'}`} style={{ cursor: 'pointer' }} onClick={() => select({ type: 'anomaly', id: a.id })}>
          <TriangleAlert size={12} /> {a.title}
        </div>
      ))}
      <Sources list={c.sources} />
      <p className="muted small" style={{ marginTop: 10 }}>
        Aucun branchement n’est présenté comme contrôlé sur le matériel réel : « confirmé » signifie que le schéma et le code concordent.
      </p>
    </>
  );
}

// ------------------------------------------------------------------ broche
export function PinSheet({ c: cid, p: pid }: { c: string; p: string }) {
  const comp = COMPONENT_MAP.get(cid)!;
  const pin = pinDef(cid, pid);
  const select = useUI((s) => s.select);
  if (!pin) return <p className="muted">Broche inconnue.</p>;
  const conns = connectionsOfPin(cid, pid);
  const used = conns.length > 0;
  const others = new Set<string>();
  for (const k of conns) {
    for (const e of [k.from, k.to]) if (!(e.c === cid && e.p === pid)) others.add(endpointLabel(e));
  }
  const routedFrom =
    cid === 'mega'
      ? COMPONENT_MAP.get('shield')!.pins.filter((sp) => sp.routesTo === pid && !sp.id.startsWith('T_') && USED_PINS.get('shield')?.has(sp.id))
      : [];
  return (
    <>
      <div className="sheet-title">
        Broche {pin.label} <span className="muted" style={{ fontWeight: 400 }}>· {comp.short}</span>
      </div>
      <div className="chips" style={{ marginTop: 8 }}>
        <span className="chip" style={{ borderColor: used ? '#38bdf8' : undefined }}>
          {used ? 'Utilisée' : 'Non utilisée'}
        </span>
        {pin.group && <span className="chip">{pin.group}</span>}
      </div>
      <table className="spec-table" style={{ marginTop: 10 }}>
        <tbody>
          <tr>
            <td>Composant</td>
            <td>
              <a style={{ color: '#7dd3fc', cursor: 'pointer' }} onClick={() => select({ type: 'component', id: cid })}>
                {comp.name}
              </a>
            </td>
          </tr>
          <tr>
            <td>Fonction</td>
            <td>{pin.func ?? '—'}</td>
          </tr>
          {pin.routesTo && (
            <tr>
              <td>Reliée à</td>
              <td>Broche {pin.routesTo} de la Mega (par le shield)</td>
            </tr>
          )}
          {pin.net && (
            <tr>
              <td>Piste interne</td>
              <td>{pin.net === 'railGND' ? 'Rail de masse (−)' : `Colonne ${pin.net.replace('col', '')} (trous a à e reliés)`}</td>
            </tr>
          )}
          <tr>
            <td>Niveau logique</td>
            <td>{comp.logic}</td>
          </tr>
          <tr>
            <td>Signal</td>
            <td>{conns.length ? [...new Set(conns.map((k) => SIGNAL_LABEL[k.signal]))].join(', ') : '—'}</td>
          </tr>
          <tr>
            <td>Relié à</td>
            <td>{others.size ? [...others].join(' ; ') : 'Rien (broche libre)'}</td>
          </tr>
        </tbody>
      </table>
      {routedFrom.length > 0 && (
        <p className="muted small">
          Accessible par le shield via : {routedFrom.map((s) => s.label).join(', ')}.
        </p>
      )}
      {conns.length > 0 && (
        <>
          <div className="section-title">Câbles</div>
          {conns.map((k) => (
            <ConnRow key={k.id} c={k} />
          ))}
        </>
      )}
    </>
  );
}

// ------------------------------------------------------------------ anomalie
export function AnomalySheet({ id }: { id: string }) {
  const a = ANOMALIES.find((x) => x.id === id)!;
  const select = useUI((s) => s.select);
  const focus = useUI((s) => s.focus);
  const LEVEL = { danger: 'Danger matériel', attention: 'Attention', info: 'Information' };
  return (
    <>
      <span className={`lvl ${a.level}`}>{LEVEL[a.level]}</span>
      <div className="sheet-title" style={{ marginTop: 8 }}>
        {a.title}
      </div>
      <p className="para">{a.detail}</p>
      <div className={`callout ${a.level === 'danger' ? 'danger' : a.level === 'attention' ? 'warn' : 'info'}`}>
        <b>Recommandation : </b>
        {a.recommendation}
      </div>
      <div className="section-title">Éléments concernés</div>
      {a.related.map((r) => {
        const comp = COMPONENT_MAP.get(r);
        const conn = CONNECTION_MAP.get(r);
        if (conn) return <ConnRow key={r} c={conn} />;
        if (comp)
          return (
            <div
              key={r}
              className="conn-row"
              onClick={() => {
                select({ type: 'component', id: r });
                focus(r);
              }}
            >
              <span className="swatch" style={{ background: '#64748b' }} />
              <span style={{ flex: 1 }}>{comp.name}</span>
            </div>
          );
        return null;
      })}
      <Sources list={a.sources} />
    </>
  );
}

export const TOTAL_CONNECTIONS = CONNECTIONS.filter((c) => c.cable !== 'insertion').length;
