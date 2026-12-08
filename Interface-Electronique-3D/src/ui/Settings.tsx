import { useUI } from '../state/store';

export function Settings() {
  const s = useUI();
  const row = (label: string, key: 'labels' | 'physicalColors' | 'showPins' | 'autoRotate' | 'legendOpen', hint?: string) => (
    <label className="check" title={hint}>
      <input type="checkbox" checked={s[key]} onChange={(e) => s.set({ [key]: e.target.checked })} />
      <span>{label}</span>
    </label>
  );
  return (
    <div className="menu" onMouseLeave={() => s.set({ settingsOpen: false })}>
      <div className="section-title" style={{ marginTop: 2 }}>Affichage</div>
      {row('Étiquettes des composants', 'labels')}
      {row('Repères de broches', 'showPins')}
      {row('Couleurs physiques documentées', 'physicalColors', 'Utilise les couleurs réelles quand le schéma ou le standard Grove les donne ; sinon la convention.')}
      {row('Légende des câbles', 'legendOpen')}
      {row('Rotation automatique', 'autoRotate')}
      <div className="section-title">Raccourcis clavier</div>
      <div className="small muted" style={{ lineHeight: 1.7 }}>
        <span className="mono">1</span>–<span className="mono">0</span> modes · <span className="mono">E</span> éclater · <span className="mono">C</span> compacter ·{' '}
        <span className="mono">P</span> présentation · <span className="mono">F</span> plein écran · <span className="mono">R</span> réinitialiser · <span className="mono">Échap</span> désélectionner ·{' '}
        <span className="mono">Espace</span> lecture
      </div>
    </div>
  );
}
