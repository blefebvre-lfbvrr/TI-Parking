// Documents analysés. Chaque fiche, branchement et anomalie y fait référence.
export const SRC = {
  mega: 'Parking_Mega.ino (version 4, 08/12/2026)',
  node: 'Parking_NodeMCU.ino (08/12/2026)',
  schema: 'Schéma de câblage de la Mega (image 2)',
  plan: 'Vue de dessus cotée (image 3)',
  eclate: 'Vue éclatée de la maquette (image 4)',
  analyse: 'MAQUETTE_3D/01_analyse/ANALYSE_ET_PLAN.md',
  claude: 'CLAUDE.md (10/11/2026, antérieur au code v4)',
  photo: 'Photo d’ambiance (image 1, illustration non contractuelle)',
  datasheet: 'Valeurs typiques constructeur (non mesurées)',
} as const;

export const SOURCE_DOCS = [
  {
    id: 'mega',
    title: SRC.mega,
    file: 'references_materiel/Parking_Mega.ino',
    trust: 'Référence principale pour les broches et le fonctionnement.',
  },
  {
    id: 'node',
    title: SRC.node,
    file: 'references_materiel/Parking_NodeMCU.ino',
    trust: 'Référence pour la réception série et le serveur web.',
  },
  {
    id: 'schema',
    title: SRC.schema,
    file: 'references_materiel/photos/2_schema_cablage_mega.webp',
    image: 'photos/2_schema_cablage_mega.png',
    trust: 'Concorde broche par broche avec le code v4. Aucune cote.',
  },
  {
    id: 'plan',
    title: SRC.plan,
    file: 'references_materiel/photos/3_vue_dessus_cotes.png',
    image: 'photos/3_vue_dessus_cotes.png',
    trust: 'Implantation sur la maquette, alimentation USB (texte).',
  },
  {
    id: 'eclate',
    title: SRC.eclate,
    file: 'references_materiel/photos/4_vue_eclatee.png',
    image: 'photos/4_vue_eclatee.png',
    trust: 'Contenu du local technique (Mega + shield, breadboard, NodeMCU).',
  },
  {
    id: 'photo',
    title: SRC.photo,
    file: 'references_materiel/photos/1_photo_maquette.jpg',
    trust:
      'Image d’ambiance : elle montre une Arduino UNO, 8 places et un HC-SR04. Elle ne correspond pas au matériel du code v4 et n’est pas utilisée comme preuve.',
  },
  {
    id: 'claude',
    title: SRC.claude,
    file: 'CLAUDE.md',
    trust:
      'Antérieur au code v4 (2 Mega, HC-12, HC-SR04, 1 capteur par place) : remplacé par le code v4 et le schéma.',
  },
];
