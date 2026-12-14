export type TicketStatus = 'waiting' | 'in_progress' | 'resolved' | 'cancelled';
export type TicketUrgency = 'normal' | 'blocking' | 'quick_question';
export type StudentCallStatus = 'pending' | 'acknowledged' | 'completed';
export type HelpLocationMode = 'teacher_moves' | 'student_moves';

export interface TeacherProfile {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  school?: string;
  createdAt: string;
}

export interface Course {
  id: string;
  teacherId: string;
  teacherName: string;
  title: string;
  code: string; // e.g. "DEV-WEB", "DESIGN-TP"
  room?: string; // e.g. "Salle 204"
  passcode: string;
  active: boolean;
  subjectDomain?: string; // e.g. 'dev' | 'design' | 'video' | '3d' | 'marketing' | 'general'
  tools?: string[]; // e.g. ['Suite Adobe', 'Figma', 'VS Code']
  helpLocationMode?: HelpLocationMode; // 'teacher_moves' (prof goes to student) | 'student_moves' (student comes to teacher desk)
  categories?: string[];
  maxTimePerStudentMinutes?: number; // 0 = off, >0 = max minutes per student before alert
  studentRoster?: string[]; // Optional list of student names in this class
  checkedStudents?: string[]; // List of student names whose work was checked
  createdAt: string;
  updatedAt?: string;
}

export interface Ticket {
  id: string;
  courseId: string; // connects ticket to a specific course
  studentName: string;
  tableNumber?: string;
  category: string;
  description: string;
  screenshotUrl?: string;
  status: TicketStatus;
  urgency?: TicketUrgency;
  createdAt: string;
  startedAt?: string; // Timestamp when teacher clicked "Attend / En cours"
  updatedAt?: string;
  resolvedAt?: string;
  resolvedBy?: string;
  studentUid?: string;
}

export interface StudentCall {
  id: string;
  courseId: string;
  studentName: string;
  message: string;
  location?: string;
  status: StudentCallStatus;
  createdAt: string;
  updatedAt?: string;
}

export interface SubjectDomainPreset {
  id: string;
  labelFr: string;
  labelEn: string;
  icon: string;
  defaultTools: string[];
  defaultTopicsFr: string[];
  defaultTopicsEn: string[];
}

export interface ToolPreset {
  id: string;
  name: string;
  domainIds: string[];
  suggestedTopicsFr: string[];
  suggestedTopicsEn: string[];
}

export const SUBJECT_DOMAINS: SubjectDomainPreset[] = [
  {
    id: 'design',
    labelFr: 'Design Graphique, UI/UX & DA',
    labelEn: 'Graphic Design, UI/UX & Art Direction',
    icon: 'Palette',
    defaultTools: ['Suite Adobe (Ps / Ai / Id)', 'Figma'],
    defaultTopicsFr: [
      'Composition / Mise en page & Grille',
      'Typographie & Hiérarchie visuelle',
      'Couleurs, Contrastes & Direction Artistique',
      'Export, Formats & Prépresse / Rendu',
      'Validation créative / Feedback prof',
      'Problème technique logiciel',
    ],
    defaultTopicsEn: [
      'Composition / Layout & Grid',
      'Typography & Visual Hierarchy',
      'Colors, Contrast & Art Direction',
      'Export, File Formats & Print / Render',
      'Creative Review / Teacher Feedback',
      'Software Technical Issue',
    ],
  },
  {
    id: 'video_motion',
    labelFr: 'Audiovisuel, Montage & Motion Design',
    labelEn: 'Audiovisual, Video Editing & Motion',
    icon: 'Film',
    defaultTools: ['Premiere Pro / DaVinci', 'After Effects'],
    defaultTopicsFr: [
      'Montage, Rythme & Dérushage',
      'Animation, Keyframes & Effets (VFX)',
      'Mixage Audio, Voix & Sound Design',
      'Étalonnage & Colorimétrie',
      'Rendu, Codec & Export Média',
      'Matériel (Caméra / Micro / Lumière)',
    ],
    defaultTopicsEn: [
      'Editing, Pacing & Cutting',
      'Animation, Keyframes & VFX',
      'Audio Mixing, Voice & Sound Design',
      'Color Grading & Correction',
      'Rendering, Codecs & Media Export',
      'Hardware (Camera / Mic / Lighting)',
    ],
  },
  {
    id: '3d_game',
    labelFr: '3D, Modélisation & Jeu Vidéo',
    labelEn: '3D Modeling, Animation & Game Engines',
    icon: 'Box',
    defaultTools: ['Blender / Cinema 4D', 'Unreal / Unity'],
    defaultTopicsFr: [
      'Modélisation, Topologie & Maillage',
      'Textures, UV Mapping & Shaders',
      'Éclairage, Caméra & Rendu 3D',
      'Rigging, Physique & Animation',
      'Import / Export Assets & Scène',
      'Crash ou bug logiciel',
    ],
    defaultTopicsEn: [
      'Modeling, Topology & Mesh',
      'Texturing, UV Mapping & Shaders',
      'Lighting, Camera & 3D Rendering',
      'Rigging, Physics & Animation',
      'Asset Import / Export & Scene',
      'Software Crash or Bug',
    ],
  },
  {
    id: 'dev',
    labelFr: 'Développement Web, Code & Tech',
    labelEn: 'Web Development, Coding & Tech',
    icon: 'Code2',
    defaultTools: ['VS Code & Git', 'React / JS / TS', 'HTML & CSS'],
    defaultTopicsFr: [
      'Erreur console / Bug bloquant',
      'Logique, Algorithme & Données',
      'Intégration UI / HTML & CSS',
      'Git, Terminal & Environnement',
      'API, Base de données & Réseau',
      'Validation d\'étape / Architecture',
    ],
    defaultTopicsEn: [
      'Console Error / Blocking Bug',
      'Logic, Algorithm & Data',
      'UI Layout / HTML & CSS',
      'Git, Terminal & Setup',
      'API, Database & Network',
      'Milestone Check / Architecture',
    ],
  },
  {
    id: 'marketing_com',
    labelFr: 'Communication, Marketing & Gestion Projet',
    labelEn: 'Communication, Marketing & Project Management',
    icon: 'Megaphone',
    defaultTools: ['Notion / Miro', 'Canva / Slides'],
    defaultTopicsFr: [
      'Stratégie, Cible & Positionnement',
      'Rédaction, Storytelling & Copywriting',
      'Support de présentation / Pitch',
      'Analyse de données / Budget / Planning',
      'Validation d\'étape avec l\'enseignant',
      'Autre question sur la consigne',
    ],
    defaultTopicsEn: [
      'Strategy, Target & Positioning',
      'Copywriting & Storytelling',
      'Pitch Deck & Presentation',
      'Data Analysis / Budget / Roadmap',
      'Milestone Review with Teacher',
      'Question about Instructions',
    ],
  },
  {
    id: 'general',
    labelFr: 'Atelier Général / Pluridisciplinaire',
    labelEn: 'General Workshop / Multidisciplinary',
    icon: 'Sparkles',
    defaultTools: [],
    defaultTopicsFr: [
      'Compréhension de la consigne / Sujet',
      'Blocage technique sur un outil',
      'Demande d\'avis / Validation d\'étape',
      'Organisation & Méthodologie',
      'Problème de fichier ou d\'export',
      'Autre question',
    ],
    defaultTopicsEn: [
      'Understanding Instructions / Brief',
      'Technical Tool Issue',
      'Feedback / Milestone Validation',
      'Organization & Methodology',
      'File or Export Issue',
      'Other Question',
    ],
  },
];

export const TOOL_PRESETS: ToolPreset[] = [
  {
    id: 'adobe_cc',
    name: 'Suite Adobe (Ps / Ai / Id)',
    domainIds: ['design', 'marketing_com', 'general'],
    suggestedTopicsFr: [
      'Calques, Masques & Détourage (Photoshop)',
      'Vectoriel, Plume & Tracés (Illustrator)',
      'Mise en page, Gabarits & Styles (InDesign)',
      'Export PDF / Pantone / CMJN',
    ],
    suggestedTopicsEn: [
      'Layers, Masks & Cutouts (Photoshop)',
      'Vectors, Pen Tool & Paths (Illustrator)',
      'Layout, Master Pages & Styles (InDesign)',
      'PDF Export / CMYK / Print Setup',
    ],
  },
  {
    id: 'figma',
    name: 'Figma',
    domainIds: ['design', 'dev', 'marketing_com', 'general'],
    suggestedTopicsFr: [
      'Auto-Layout & Contraintes (Figma)',
      'Composants, Variants & Design System',
      'Prototypage & Interactions Figma',
    ],
    suggestedTopicsEn: [
      'Auto-Layout & Constraints (Figma)',
      'Components, Variants & Design System',
      'Figma Prototyping & Interactions',
    ],
  },
  {
    id: 'premiere_davinci',
    name: 'Premiere Pro / DaVinci',
    domainIds: ['video_motion', 'design', 'general'],
    suggestedTopicsFr: [
      'Timeline, Proxies & Médias hors-ligne',
      'Transitions, Cuts & Synchronisation Son',
      'Lumetri / Étalonnage DaVinci',
    ],
    suggestedTopicsEn: [
      'Timeline, Proxies & Offline Media',
      'Transitions, Cuts & Audio Sync',
      'Lumetri / DaVinci Color Grading',
    ],
  },
  {
    id: 'after_effects',
    name: 'After Effects',
    domainIds: ['video_motion', 'design', '3d_game'],
    suggestedTopicsFr: [
      'Keyframes, Courbes de vitesse (Graph Editor)',
      'Précompositions, Masques & Rotoscopie',
      'Expressions & Plugins After Effects',
    ],
    suggestedTopicsEn: [
      'Keyframes & Speed Graph Editor',
      'Precomps, Masks & Rotoscoping',
      'After Effects Expressions & Plugins',
    ],
  },
  {
    id: 'blender_c4d',
    name: 'Blender / Cinema 4D',
    domainIds: ['3d_game', 'video_motion', 'design'],
    suggestedTopicsFr: [
      ' Modificateurs, Subdivision & Booléens 3D',
      'Nodes de Shader & Matériaux PBR',
      'Moteur de rendu (Cycles / Eevee / Redshift)',
    ],
    suggestedTopicsEn: [
      '3D Modifiers, Subdivision & Booleans',
      'Shader Nodes & PBR Materials',
      'Render Engine (Cycles / Eevee / Redshift)',
    ],
  },
  {
    id: 'unreal_unity',
    name: 'Unreal / Unity',
    domainIds: ['3d_game', 'dev'],
    suggestedTopicsFr: [
      'Blueprints / Scripts C# & Collisions',
      'Lighting, Post-Process & Caméra temps réel',
    ],
    suggestedTopicsEn: [
      'Blueprints / C# Scripts & Collisions',
      'Real-time Lighting, Post-Process & Camera',
    ],
  },
  {
    id: 'vscode_git',
    name: 'VS Code & Git',
    domainIds: ['dev', '3d_game', 'general'],
    suggestedTopicsFr: [
      'Conflit Git / Push / Pull / Branches',
      'Configuration Terminal / Dépendances npm',
    ],
    suggestedTopicsEn: [
      'Git Merge Conflict / Push / Branches',
      'Terminal Setup / npm Dependencies',
    ],
  },
  {
    id: 'react_js',
    name: 'React / JS / TS',
    domainIds: ['dev'],
    suggestedTopicsFr: [
      'State, Props & Hooks React',
      'Erreur TypeScript / Asynchrone & API',
    ],
    suggestedTopicsEn: [
      'React State, Props & Hooks',
      'TypeScript Error / Async & API',
    ],
  },
  {
    id: 'html_css',
    name: 'HTML & CSS',
    domainIds: ['dev', 'design'],
    suggestedTopicsFr: [
      'Responsive, Flexbox & CSS Grid',
      'Animations CSS & Positionnement',
    ],
    suggestedTopicsEn: [
      'Responsive, Flexbox & CSS Grid',
      'CSS Animations & Positioning',
    ],
  },
  {
    id: 'notion_miro',
    name: 'Notion / Miro',
    domainIds: ['marketing_com', 'design', 'general'],
    suggestedTopicsFr: [
      'Structuration Base de données Notion',
      'Brainstorming, User Flow & Mapping Miro',
    ],
    suggestedTopicsEn: [
      'Notion Database Structure & Relations',
      'Brainstorming, User Flow & Miro Mapping',
    ],
  },
  {
    id: 'canva_slides',
    name: 'Canva / Slides',
    domainIds: ['marketing_com', 'design', 'general'],
    suggestedTopicsFr: [
      'Mise en forme Pitch Deck & Visuels Réseaux',
    ],
    suggestedTopicsEn: [
      'Pitch Deck Formatting & Social Visuals',
    ],
  },
];

export function buildSuggestedTopics(
  domainId: string,
  selectedToolNames: string[],
  lang: 'fr' | 'en'
): string[] {
  const domain = SUBJECT_DOMAINS.find(d => d.id === domainId) || SUBJECT_DOMAINS[0];
  const baseTopics = lang === 'en' ? domain.defaultTopicsEn : domain.defaultTopicsFr;
  const toolTopics: string[] = [];

  selectedToolNames.forEach(tName => {
    const preset = TOOL_PRESETS.find(tp => tp.name.toLowerCase() === tName.toLowerCase());
    if (preset) {
      const list = lang === 'en' ? preset.suggestedTopicsEn : preset.suggestedTopicsFr;
      toolTopics.push(...list);
    }
  });

  return Array.from(new Set([...toolTopics, ...baseTopics]));
}

export const DEFAULT_TICKET_CATEGORIES = [
  { id: 'design', label: 'Composition / Mise en page & DA', color: '#f472b6', icon: 'Palette' },
  { id: 'tools', label: 'Outil / Logiciel (Adobe, Figma, Code...)', color: '#38bdf8', icon: 'Layers' },
  { id: 'bug', label: 'Blocage technique / Erreur', color: '#ef4444', icon: 'AlertTriangle' },
  { id: 'export', label: 'Rendu / Export / Fichier', color: '#f97316', icon: 'Server' },
  { id: 'feedback', label: 'Validation d\'étape / Avis du prof', color: '#d8f22a', icon: 'Sparkles' },
  { id: 'brief', label: 'Question sur la consigne / Sujet', color: '#a855f7', icon: 'HelpCircle' },
] as const;

export const TICKET_CATEGORIES = DEFAULT_TICKET_CATEGORIES;
