# 👍 Pouce — La file d'attente intelligente pour les TP & ateliers

**Pouce** est une application web temps réel conçue pour fluidifier la gestion des séances de travaux pratiques (TP), ateliers créatifs et cours en autonomie — du design graphique à la 3D, en passant par la vidéo, le motion design, le marketing ou le développement web.

Fini les bras levés pendant 15 minutes ou les oublis dans l'ordre de passage : les élèves scannent un QR code, déposent leur demande (avec capture d'écran si besoin), suivent leur place en direct, et l'enseignant pilote toute sa salle depuis une console claire et réactive.

---

## ✨ Fonctionnalités principales

### 🎓 Côté Élève
- **Accès instantané sans compte** via QR Code projeté au tableau ou code de cours.
- **Sélecteur de nom dynamique** : recherche rapide dans la liste de la classe avec étiquettes colorées et ajout en un clic si le nom n'y figure pas encore.
- **Sujets adaptés au cours** : catégories générées automatiquement selon la discipline et les outils utilisés (Suite Adobe, Figma, Premiere Pro, Blender, VS Code, etc.).
- **Capture d'écran en 1 geste** : glisser-déposer ou simple `Ctrl+V` / `Cmd+V` depuis le presse-papiers.
- **Suivi en temps réel** : position exacte dans la file, estimation d'attente, indication du mode de passage (*le prof vient à ta table* ou *viens au bureau du prof*), et bouton **« J'ai trouvé tout seul ! »** pour libérer sa place.
- **Alertes de contrôle de TP** : notification sonore, visuelle et système sur ordinateur/téléphone lorsque l'enseignant appelle l'élève pour vérifier son avancement.

### 👨‍🏫 Côté Enseignant
- **Multi-cours & tableau de bord** : créez et gérez plusieurs classes/TP indépendamment, chacun avec son code d'accès privé, sa salle et ses réglages.
- **Domaine & logiciels personnalisables** : choisissez la discipline (*Design & DA*, *Vidéo & Motion*, *3D & Jeu Vidéo*, *Développement Web*, *Marketing & Com*, *Général*) et les logiciels utilisés pour obtenir automatiquement des sujets de blocage pertinents (modifiables à tout moment).
- **Mode de déplacement configurable** : basculez en 1 clic entre *« Le prof se déplace à la table »* et *« L'élève vient au bureau »*.
- **Minuteur « Temps max par élève »** : définissez une durée limite (3, 5, 7, 10 ou 15 min) avec barre de progression, bouton `+2 min` et alerte sonore/visuelle en cas de dépassement.
- **Liste d'élèves & Contrôle de travail** : importez ou éditez la liste de la classe (renommage à la volée, modération/suppression), appelez un élève précis ou par tirage au sort, et suivez l'avancement des élèves contrôlés.
- **Mode Projecteur / Tableau** : vue grand format avec horloge en direct, QR code géant, élève en cours d'aide, appels de contrôle et ordre de passage FIFO.
- **Analytiques de séance** : visualisation des blocages les plus fréquents et des statistiques du cours.
- **Bilingue FR / EN** : détection automatique de la langue et bouton de changement de langue intégré.

---

## 🛠️ Stack technique

- **Frontend** : [React 19](https://react.dev/) + [TypeScript](https://www.typescriptlang.org/) + [Vite](https://vite.dev/)
- **Styling & Animations** : [Tailwind CSS v4](https://tailwindcss.com/) + [Motion](https://motion.dev/) + [Lucide Icons](https://lucide.dev/)
- **Base de données & Auth temps réel** : [Firebase](https://firebase.google.com/) (Cloud Firestore + Firebase Authentication Google)
- **QR Code** : `qrcode.react`

---

## 🚀 Installation & développement local

### Prérequis
- Node.js 18+ (ou Bun)
- Un projet Firebase avec **Cloud Firestore** et **Authentication (Google)** activés

### 1. Cloner le dépôt et installer les dépendances
```bash
git clone https://github.com/<votre-utilisateur>/<nom-du-repo>.git
cd <nom-du-repo>
npm install
```

### 2. Configurer Firebase
Renseignez vos identifiants Firebase dans `firebase-applet-config.json` (à la racine du projet) :
```json
{
  "projectId": "VOTRE_PROJECT_ID",
  "appId": "VOTRE_APP_ID",
  "apiKey": "VOTRE_API_KEY",
  "authDomain": "VOTRE_AUTH_DOMAIN",
  "firestoreDatabaseId": "(default)",
  "storageBucket": "VOTRE_STORAGE_BUCKET",
  "messagingSenderId": "VOTRE_MESSAGING_SENDER_ID"
}
```
Déployez ensuite les règles de sécurité présentes dans `firestore.rules` sur votre projet Firebase, et ajoutez votre domaine de production dans **Firebase Console → Authentication → Settings → Authorized domains**.

### 3. Lancer le serveur de développement
```bash
npm run dev
```
L'application est accessible sur `http://localhost:3000`.

---

## 📦 Build & déploiement (hébergement statique / Alwaysdata)

Pour générer le bundle de production dans le dossier `dist/` :
```bash
npm run build
```

Déposez simplement le contenu du dossier `dist/` sur votre hébergeur statique (Alwaysdata, Netlify, Vercel, Cloudflare Pages, etc.).  
*(Pour les routes SPA côté client, redirigez les chemins vers `index.html` si vous utilisez des sous-routes.)*

---

## 📁 Structure du projet

```text
├── public/
│   └── favicon.svg              # Favicon vectoriel Pouce
├── src/
│   ├── components/
│   │   ├── LandingPage.tsx      # Page d'accueil & accès rapide
│   │   ├── StudentPage.tsx      # Portail élève, file en direct & appels
│   │   ├── TeacherDashboard.tsx # Liste des cours & création de TP
│   │   ├── TeacherPage.tsx      # Console cours (File, Classe, Projecteur, Stats, Réglages)
│   │   ├── TeacherView.tsx      # Gestion de la file & minuteur temps max
│   │   ├── ClassRosterView.tsx  # Liste d'élèves, appels & édition/modération
│   │   ├── ProjectorView.tsx    # Affichage plein écran pour vidéoprojecteur
│   │   ├── AnalyticsView.tsx    # Statistiques de la séance
│   │   └── CreateCourseModal.tsx# Création de cours (domaines, outils, mode de passage)
│   ├── lib/
│   │   ├── firebase.ts          # Connexion Firestore & Auth
│   │   ├── i18n.tsx             # Traductions FR / EN
│   │   ├── imageUtils.ts        # Compression des captures d'écran
│   │   └── sound.ts             # Alertes sonores & notifications navigateur
│   └── types.ts                 # Types TypeScript & presets domaines/outils
├── firestore.rules              # Règles de sécurité Firestore
└── package.json
```

---

## 👨‍💻 Crédits

Développé par **16:9 Prod** + **GabiFri Aka Léo TORRAS**.
