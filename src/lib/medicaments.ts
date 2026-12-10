// Modèles 3D des médicaments, construits dans Blender (design/3d/medicaments_blender.py) :
// public/3d/medicaments/glb (modèles GLB) et public/3d/medicaments/images (rendus Cycles).
// Chaque médicament courant en Mauritanie est rattaché à la forme sous laquelle il est le plus
// souvent vendu, avec une couleur d'emballage. Les autres prennent le modèle par défaut.

export type Modele = 'boite' | 'gelules' | 'sirop' | 'inhalateur' | 'stylo-insuline' | 'sachet' | 'tube'

export type Rendu = {
  modele: Modele
  couleur: string
  /** Ce que montre le modèle, pour les lecteurs d'écran et l'aperçu du formulaire. */
  forme: string
  /** false : aucun mot reconnu, modèle par défaut. */
  reconnu: boolean
}

const FORMES: Record<Modele, string> = {
  boite: 'Boîte de comprimés',
  gelules: 'Gélules',
  sirop: 'Flacon de sirop',
  inhalateur: 'Inhalateur',
  'stylo-insuline': 'Stylo à insuline',
  sachet: 'Sachets de poudre',
  tube: 'Tube de crème',
}

// Couleurs d'emballage fabriquées pour chaque modèle (la première sert par défaut)
const COULEURS: Record<Modele, string[]> = {
  boite: ['vert', 'bleu', 'rouge', 'orange', 'jaune'],
  gelules: ['rouge', 'jaune', 'bleu'],
  sirop: ['orange', 'rouge', 'vert'],
  inhalateur: ['bleu', 'bordeaux'],
  'stylo-insuline': ['orange', 'bleu'],
  sachet: ['orange', 'bleu'],
  tube: ['bleu', 'vert', 'rouge'],
}

type Regle = { mots: string[]; modele: Modele; couleur: string }

// L'ordre compte : la forme écrite par le patient (« sirop », « pommade ») passe avant la molécule.
const REGLES: Regle[] = [
  // Formes
  { mots: ['sirop', 'suspension buvable', 'solution buvable', 'toux'], modele: 'sirop', couleur: 'orange' },
  { mots: ['pommade', 'creme', 'gel ', 'dermique', 'collyre'], modele: 'tube', couleur: 'bleu' },
  { mots: ['sachet', 'sro', 'rehydratation', 'smecta', 'diosmectite', 'poudre'], modele: 'sachet', couleur: 'orange' },
  { mots: ['inhalateur', 'spray', 'aerosol', 'salbutamol', 'ventoline', 'asthme', 'budesonide'], modele: 'inhalateur', couleur: 'bleu' },
  { mots: ['insuline', 'insulin', 'stylo'], modele: 'stylo-insuline', couleur: 'orange' },
  { mots: ['gelule', 'capsule'], modele: 'gelules', couleur: 'rouge' },

  // Antibiotiques en gélules
  { mots: ['amoxicilline', 'amoxicillin', 'augmentin', 'clamoxyl', 'ampicilline', 'cloxacilline', 'doxycycline'], modele: 'gelules', couleur: 'rouge' },
  { mots: ['omeprazole', 'esomeprazole', 'lansoprazole'], modele: 'gelules', couleur: 'jaune' },

  // Comprimés en boîte
  { mots: ['paracetamol', 'doliprane', 'efferalgan', 'panadol', 'dafalgan'], modele: 'boite', couleur: 'bleu' },
  { mots: ['ibuprofene', 'ibuprofen', 'advil', 'diclofenac', 'voltarene', 'aspirine', 'kardegic'], modele: 'boite', couleur: 'orange' },
  { mots: ['artemether', 'lumefantrine', 'coartem', 'artesunate', 'quinine', 'paludisme', 'amodiaquine'], modele: 'boite', couleur: 'rouge' },
  { mots: ['metformine', 'glucophage', 'glibenclamide', 'gliclazide', 'diamicron', 'diabete'], modele: 'boite', couleur: 'vert' },
  { mots: ['amlodipine', 'captopril', 'enalapril', 'losartan', 'hydrochlorothiazide', 'nifedipine', 'tension'], modele: 'boite', couleur: 'bleu' },
  { mots: ['ciprofloxacine', 'metronidazole', 'flagyl', 'cotrimoxazole', 'bactrim', 'azithromycine', 'erythromycine'], modele: 'boite', couleur: 'jaune' },
  { mots: ['fer', 'acide folique', 'vitamine', 'calcium', 'zinc'], modele: 'boite', couleur: 'orange' },
  { mots: ['albendazole', 'mebendazole', 'vermox'], modele: 'boite', couleur: 'jaune' },
  { mots: ['loratadine', 'cetirizine', 'chlorphenamine', 'prednisolone', 'dexamethasone'], modele: 'boite', couleur: 'vert' },
]

function normaliser(t: string): string {
  return ` ${t
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()} `
}

export function renduDe(nom: string): Rendu {
  const n = normaliser(nom)
  for (const r of REGLES) {
    // « fer » ou « gel » doivent être des mots entiers, pas un morceau de « ferme » ou « gelule »
    if (r.mots.some((m) => (m.length <= 4 ? n.includes(` ${m.trim()} `) : n.includes(m)))) {
      return { modele: r.modele, couleur: r.couleur, forme: FORMES[r.modele], reconnu: true }
    }
  }
  return { modele: 'boite', couleur: 'vert', forme: FORMES.boite, reconnu: false }
}

const BASE = '/3d/medicaments'

function nomFichier(r: Rendu): string {
  const couleur = COULEURS[r.modele].includes(r.couleur) ? r.couleur : COULEURS[r.modele][0]
  return `${r.modele}-${couleur}`
}

/** Le modèle 3D (GLB) à afficher en direct. */
export function glbDe(r: Rendu): string {
  return `${BASE}/glb/${nomFichier(r)}.glb`
}

/** Rendu Cycles pré-calculé, fond transparent. `petit` : la vignette des listes. */
export function imageDe(r: Rendu, petit = false): string {
  return `${BASE}/images/${nomFichier(r)}${petit ? '-petit' : ''}.webp`
}
