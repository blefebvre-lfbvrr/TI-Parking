// Génère les documents Markdown de docs/ à partir de la source de données (src/data).
// Lancer : npm run docs
import { writeFileSync, mkdirSync } from 'node:fs';
import { COMPONENTS, CATEGORY_LABEL } from '../src/data/components';
import { CONNECTIONS, SIGNAL_LABEL, STATUS_LABEL, FAMILY_LABEL, familyOf } from '../src/data/connections';
import { ANOMALIES } from '../src/data/anomalies';
import { GUIDE } from '../src/data/guide';
import { endpointLabel, USED_PINS, connectionsOfComponent } from '../src/lib/graph';

const out = new URL('../docs/', import.meta.url);
mkdirSync(out, { recursive: true });
const esc = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' ');
const date = new Date().toLocaleDateString('fr-FR');
const head = (t: string) => `# ${t}\n\n_Généré automatiquement depuis \`src/data/\` le ${date} (\`npm run docs\`). Ne pas modifier à la main._\n\n`;

// ---- cartographie
let md = head('Cartographie des branchements');
md += 'Statuts : **confirmé** = le schéma de câblage et le code v4 concordent ; **déduit** = une seule source ou une déduction technique ; **à vérifier** = hypothèse ou information manquante. Aucun branchement n’a été contrôlé sur le matériel réel.\n\n';
const fams = [...new Set(CONNECTIONS.map(familyOf))];
for (const f of fams) {
  md += `## ${FAMILY_LABEL[f]}\n\n| Id | Depuis | Vers | Signal | Tension | Fonction | Statut | Sources |\n|---|---|---|---|---|---|---|---|\n`;
  for (const c of CONNECTIONS.filter((x) => familyOf(x) === f))
    md += `| \`${c.id}\` | ${esc(endpointLabel(c.from))} | ${esc(endpointLabel(c.to))} | ${SIGNAL_LABEL[c.signal]} | ${esc(c.voltage ?? '—')} | ${esc(c.func)}${c.caution ? ` ⚠ ${esc(c.caution)}` : ''} | ${STATUS_LABEL[c.status]} | ${esc(c.sources.join(' ; '))} |\n`;
  md += '\n';
}
md += '## Broches de la Mega utilisées\n\n';
md += [...(USED_PINS.get('mega') ?? [])].join(', ') + '\n';
writeFileSync(new URL('CARTOGRAPHIE_BRANCHEMENTS.md', out), md);

// ---- inventaire
md = head('Inventaire des composants');
md += '| Composant | Référence | Statut réf. | Catégorie | Alimentation | Logique | Broches utilisées | Câbles |\n|---|---|---|---|---|---|---|---|\n';
for (const c of COMPONENTS)
  md += `| ${esc(c.name)} | ${esc(c.reference)} | ${STATUS_LABEL[c.referenceStatus]} | ${CATEGORY_LABEL[c.category]} | ${esc(c.supply)} | ${esc(c.logic)} | ${USED_PINS.get(c.id)?.size ?? 0} / ${c.pins.filter((p) => !p.decorative).length} | ${connectionsOfComponent(c.id).filter((k) => k.cable !== 'insertion').length} |\n`;
md += '\nVignettes : `public/thumbs/`. Modèles 3D : `models/*.glb` (unités : mm).\n';
writeFileSync(new URL('INVENTAIRE.md', out), md);

// ---- à vérifier
md = head('Points à vérifier');
md += '## Branchements non confirmés\n\n';
for (const c of CONNECTIONS.filter((x) => x.status !== 'confirme'))
  md += `- **${STATUS_LABEL[c.status]}** · \`${c.id}\` ${endpointLabel(c.from)} → ${endpointLabel(c.to)} : ${c.func}.${c.note ? ' ' + c.note : ''}${c.caution ? ' ⚠ ' + c.caution : ''}\n`;
md += '\n## Par composant\n\n';
for (const c of COMPONENTS.filter((x) => x.toVerify.length)) {
  md += `### ${c.name}\n\n`;
  for (const t of c.toVerify) md += `- ${t}\n`;
  md += '\n';
}
md += '## Étapes exclues du guide de câblage\n\n';
for (const g of GUIDE.filter((x) => x.excluded)) md += `- ${g.title} : ${g.text}\n`;
writeFileSync(new URL('POINTS_A_VERIFIER.md', out), md);

// ---- anomalies
md = head('Anomalies et points de vigilance');
const LVL = { danger: '🔴 Danger matériel', attention: '🟠 Attention', info: '🔵 Information' };
for (const a of ANOMALIES) {
  md += `## ${a.title}\n\n**Niveau :** ${LVL[a.level]}\n\n${a.detail}\n\n**Recommandation :** ${a.recommendation}\n\n**Éléments concernés :** ${a.related.map((r) => '`' + r + '`').join(', ')}\n\n**Sources :** ${a.sources.join(' ; ')}\n\n`;
}
writeFileSync(new URL('ANOMALIES.md', out), md);
console.log('docs générées');
