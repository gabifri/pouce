import React, { createContext, useContext, useState, useEffect } from 'react';

export type Language = 'fr' | 'en';

export interface Translations {
  [key: string]: string;
}

const translations: Record<Language, Translations> = {
  fr: {
    // Nav & General
    'nav.brand': 'Pouce',
    'nav.tag': 'File d\'attente TP',
    'nav.login': 'Connexion Prof',
    'nav.signup': 'Créer mon espace',
    'nav.dashboard': 'Tableau de bord',
    'nav.studentPortal': 'Espace Étudiant',
    'nav.teacherPortal': 'Espace Enseignant',
    'nav.logout': 'Se déconnecter',
    'nav.lock': 'Verrouiller',

    // Landing
    'landing.heroTag': 'LE POUCE LEVÉ POUR VOS SÉANCES DE TP',
    'landing.heroTitle': 'Fini le bras levé en l\'air pendant 20 minutes.',
    'landing.heroSubtitle': 'Pouce permet à chaque enseignant de projeter une file d\'attente au tableau, de recevoir les captures d\'écran des bugs avec Ctrl+V, et d\'aider les élèves dans l\'ordre strict d\'arrivée.',
    'landing.ctaTeacher': 'Créer mon espace prof gratuit',
    'landing.joinPlaceholder': 'Code cours élève (ex: REACT-TP)...',
    'landing.joinBtn': 'Rejoindre',
    'landing.whyTitle': 'Pourquoi passer à Pouce ?',
    'landing.whySubtitle': 'Conçu pour résoudre la friction réelle des salles de cours et laboratoires d\'informatique.',
    'landing.oldWayTitle': 'Le TP traditionnel (Calvaire)',
    'landing.old1': 'Mains levées interminables : L\'élève attend avec le bras levé sans savoir quand le prof va arriver.',
    'landing.old2': 'Ordre arbitraire & frustration : Le prof aide le premier qui crie ou celui qui est le plus proche de son bureau.',
    'landing.old3': 'Découverte du bug sur place : Le prof doit se pencher sur un écran illisible pour chercher une virgule manquante.',
    'landing.old4': 'Zéro visibilité : Impossible de savoir si 70% de la promo galère sur la même question.',
    'landing.newWayTitle': 'Avec Pouce (Autonomie & Fluidité)',
    'landing.new1': 'Ordre d\'arrivée strict (FIFO) : Le temps d\'attente et le rang s\'affichent en direct sur le smartphone de l\'élève.',
    'landing.new2': 'Capture d\'écran avec Ctrl+V : Le prof lit le message d\'erreur et le code avant même de se lever.',
    'landing.new3': 'Pouce baissé en un clic : Déblocage autonome encouragé et valorisé.',
    'landing.new4': 'Analytiques pédagogiques : Un graphique montre les sujets les plus demandés pour organiser un récapitulatif collectif.',
    'landing.feat1Title': 'Affichage Vidéoprojecteur',
    'landing.feat1Desc': 'Projetez au tableau un QR Code géant scannable depuis le fond de la salle et la liste des prochains élèves en direct.',
    'landing.feat2Title': 'Screenshots & Coller Ctrl+V',
    'landing.feat2Desc': 'Les élèves peuvent capturer leur écran d\'erreur et la coller directement avec Ctrl+V dans le formulaire sans l\'enregistrer sur le disque.',
    'landing.feat3Title': 'Tableau de bord Enseignant',
    'landing.feat3Desc': 'Gérez autant de cours que vous voulez, personnalisez les catégories de problèmes et exportez les rapports de TP au format CSV.',
    'landing.ctaBannerTitle': 'Prêt à lever le pouce dans vos prochains TP ?',
    'landing.ctaBannerDesc': 'Rejoignez les enseignants qui utilisent Pouce pour guider leurs étudiants en toute sérénité.',
    'landing.ctaBannerBtn': 'Créer mon compte enseignant gratuitement',
    'landing.footerTag': 'Plateforme de file d\'attente pédagogique intelligente',

    // Student
    'student.joinTitle': 'Rejoindre votre TP',
    'student.joinSubtitle': 'Entrez le code de session donné par votre enseignant au tableau.',
    'student.joinPlaceholder': 'Ex: REACT-TP, DEV-101...',
    'student.joinBtn': 'Rejoindre',
    'student.codeNotFound': 'Aucun cours actif trouvé avec ce code. Vérifiez l\'orthographe au tableau.',
    'student.qrTip': '💡 Astuce : si votre prof projette un QR Code, scannez-le directement avec votre smartphone pour être connecté sans rien taper !',
    'student.backHome': '← Retour à l\'accueil',
    'student.helpTitle': 'Demander de l\'aide en TP',
    'student.helpSubtitle': 'Remplis le formulaire pour être inscrit au tableau. L\'enseignant passe dans l\'ordre strict d\'arrivée.',
    'student.queueClosed': 'La file d\'attente est fermée',
    'student.queueClosedDesc': 'L\'enseignant a temporairement mis la file de ce cours en pause. Réessayez dans quelques instants ou suivez les instructions au tableau.',
    'student.nameLabel': 'Ton prénom / nom',
    'student.namePlaceholder': 'Ex: Lucas, Sarah M.',
    'student.tableLabel': 'Emplacement / Table / Poste',
    'student.tablePlaceholder': 'Ex: Table 3, Rangée B, Poste 14',
    'student.topicLabel': 'Sujet du blocage',
    'student.descLabel': 'Description du problème',
    'student.descPlaceholder': 'Explique ce que tu essaies de faire et où ça bloque... Indique les messages d\'erreurs ou le comportement inattendu.',
    'student.urgencyLabel': 'Niveau d\'urgence',
    'student.urgencyQuick': 'Question rapide',
    'student.urgencyQuickDesc': '~2 min max',
    'student.urgencyNormal': 'Normal',
    'student.urgencyNormalDesc': 'Besoin d\'aide',
    'student.urgencyBlocking': 'Bloquant',
    'student.urgencyBlockingDesc': 'Totalement bloqué',
    'student.screenshotLabel': 'Capture d\'écran de l\'erreur (facultatif)',
    'student.screenshotPaste': 'Ctrl+V supporté',
    'student.screenshotAttached': 'Capture jointe avec succès',
    'student.screenshotReady': 'Prête pour l\'enseignant',
    'student.screenshotDrop': 'Clique pour importer ou fais Ctrl+V pour coller directement',
    'student.screenshotLimits': 'PNG, JPG, WebP jusqu\'à 5 Mo',
    'student.submit': 'Lever le pouce',
    'student.submitting': 'Envoi du pouce au tableau...',
    'student.ticketRegistered': 'POUCE LEVÉ AU TABLEAU',
    'student.teacherArriving': 'L\'enseignant arrive à votre table !',
    'student.teacherArrivingDesc': 'C\'est votre tour. Préparez votre écran, votre code et votre question.',
    'student.inLineNext': 'Tu es le prochain !',
    'student.inLineRank': 'Tu es {rank}ème dans la file',
    'student.estWait': 'Temps estimé avant passage :',
    'student.estWaitNext': 'Moins de 2 min',
    'student.estWaitMins': '~{mins} minutes',
    'student.location': 'Emplacement',
    'student.viewScreenshot': 'Voir la capture d\'écran envoyée',
    'student.selfResolvedBtn': 'Pouce baissé : J\'ai réussi tout seul ! 🎉',
    'student.askAnother': 'Poser une autre question',
    'student.bravoTitle': 'Bravo pour l\'autonomie !',
    'student.bravoDesc': 'Trouver la solution par soi-même est la compétence clé d\'un étudiant. Ta demande a été automatiquement retirée du tableau.',
    'student.queueAtBoard': 'File actuelle au tableau',
    'student.waitingCount': '{count} en attente',
    'student.inProgressWith': 'En cours d\'aide :',
    'student.noWaiting': 'Personne n\'est en attente pour le moment !',

    // Teacher Dashboard
    'teacher.dashTitle': 'TABLEAU DE BORD',
    'teacher.welcome': 'Ravi de vous retrouver, {name} !',
    'teacher.welcomeDesc': 'Gérez vos séances de TP, lancez la projection au tableau et suivez les blocages de vos étudiants.',
    'teacher.newCourse': 'Nouveau cours / TP',
    'teacher.coursesCreated': 'Cours créés',
    'teacher.waiting': 'En attente',
    'teacher.resolved': 'Résolus',
    'teacher.yourCourses': 'Vos cours & séances de TP',
    'teacher.coursesCount': '{count} cours configurés',
    'teacher.noCoursesTitle': 'Vous n\'avez pas encore de cours configuré',
    'teacher.noCoursesDesc': 'Créez votre premier cours (ex: "TP Web", "Algorithmique Python") pour générer un QR Code et ouvrir la file d\'attente à vos élèves.',
    'teacher.createFirst': 'Créer mon premier cours',
    'teacher.queueOpen': 'File ouverte',
    'teacher.queueClosed': 'File fermée',
    'teacher.manageQueue': 'Gérer la file',
    'teacher.project': 'Projeter',
    'teacher.copyLink': 'Copier lien élève',
    'teacher.linkCopied': 'Lien copié !',
    'teacher.confirmDeleteCourse': 'Êtes-vous sûr de vouloir supprimer ce cours et toutes ses données associées ?',

    // Teacher Lockscreen
    'teacherLock.title': 'Espace Enseignant',
    'teacherLock.label': 'Code d\'accès enseignant',
    'teacherLock.defaultHint': '',
    'teacherLock.placeholder': 'Code secret...',
    'teacherLock.error': 'Code incorrect.',
    'teacherLock.unlockBtn': 'Déverrouiller le cours',
    'teacherLock.orGoogle': 'Ou connexion Google',
    'teacherLock.googleBtn': 'Se connecter avec Google',
    'teacherLock.googleLoading': 'Connexion en cours...',
    'teacherLock.backDashboard': '← Tableau de bord',
    'teacherLock.studentPage': 'Page élève',

    // Teacher Console Top
    'teacherConsole.subtitle': 'Console d\'intervention en direct',
    'teacherConsole.queueTab': 'File d\'attente',
    'teacherConsole.projectTab': 'Projeter au tableau',
    'teacherConsole.analyticsTab': 'Analytiques',
    'teacherConsole.settingsTab': 'Paramètres',
    'teacherConsole.studentLink': 'Page Élève',
    'teacherConsole.soundOn': 'Alertes sonores activées',
    'teacherConsole.soundOff': 'Alertes sonores coupées',
    'teacherConsole.fullscreen': 'Plein écran',
    'teacherConsole.lock': 'Verrouiller la console',
    'teacherConsole.backCourses': '← Retour au tableau de bord enseignant',
    'teacherConsole.courseManagement': 'Gestion du cours {title}',

    // Projector
    'projector.tag': 'AFFICHAGE VIDÉOPROJECTEUR TABLEAU',
    'projector.subtitle': 'Scannez le QR Code pour rejoindre la file d\'attente d\'assistance.',
    'projector.clock': 'Heure du cours',
    'projector.scanTitle': 'SCANNEZ AVEC VOTRE SMARTPHONE',
    'projector.scanBadge': 'PAGE ÉLÈVE',
    'projector.step1': 'Scannez le QR Code avec votre téléphone pour ouvrir la page élève.',
    'projector.step2': 'Renseignez votre prénom, table et blocage (screenshot facultatif).',
    'projector.step3': 'Votre tour arrive au tableau ci-contre ! L\'enseignant passe dans l\'ordre.',
    'projector.copyDirect': 'Copier le lien élève',
    'projector.testPage': 'Tester la page élève',
    'projector.nowWith': 'ACTUELLEMENT AVEC L\'ENSEIGNANT',
    'projector.inProgress': 'En cours',
    'projector.available': 'L\'enseignant est disponible pour le prochain élève de la file',
    'projector.orderTitle': 'Ordre de passage au tableau',
    'projector.strictFifo': 'Ordre chronologique strict',
    'projector.noStudents': 'Aucun élève en attente',
    'projector.noStudentsDesc': 'Scannez le QR Code pour vous inscrire dès que vous bloquez sur un exercice !',

    // Teacher View & Queue
    'queue.title': 'File d\'attente',
    'queue.activeTab': 'File active',
    'queue.resolvedTab': 'Historique résolus',
    'queue.searchPlaceholder': 'Rechercher élève, table...',
    'queue.allTopics': 'Tous les sujets',
    'queue.allUrgencies': 'Toutes urgences',
    'queue.clearResolved': 'Vider l\'historique',
    'queue.emptyActive': 'Aucun élève en attente !',
    'queue.emptyActiveDesc': 'Tous les élèves progressent de manière autonome.',
    'queue.emptyResolved': 'Aucun ticket résolu dans l\'historique',
    'queue.attend': 'Aller voir',
    'queue.attending': 'En cours',
    'queue.resolve': 'Résolu',
    'queue.reopen': 'Rouvrir',
    'queue.delete': 'Supprimer',
    'queue.deleteConfirm': 'Supprimer définitivement cette demande de la file ?',
    'queue.timeReq': 'Demande à {time}',
    'queue.waitingTime': '(Attente: {mins} min)',
    'queue.resolvedTime': 'Résolu à {time}',
    'queue.maxWait': 'Attente max',
    'queue.currentlyWith': 'Actuellement avec',
    'queue.quickBadge': 'Question rapide',
    'queue.blockingBadge': 'Bloquant',
    'queue.hasScreenshot': 'Capture d\'écran',

    // Analytics
    'analytics.tag': 'ANALYSE DU COURS & STATISTIQUES',
    'analytics.title': 'Tableau de bord d\'autonomie',
    'analytics.desc': 'Visualisez les difficultés récurrentes de la promo et identifiez les sujets nécessitant un point collectif.',
    'analytics.today': 'Aujourd\'hui',
    'analytics.allTime': 'Tout l\'historique',
    'analytics.export': 'Export CSV',
    'analytics.totalRequests': 'Total Demandes',
    'analytics.totalRequestsDesc': 'Questions posées sur la période',
    'analytics.resRate': 'Taux de résolution',
    'analytics.resRateDesc': '{count} tickets résolus avec succès',
    'analytics.avgWait': 'Temps d\'attente moyen',
    'analytics.avgWaitDesc': 'Avant l\'intervention de l\'enseignant',
    'analytics.topTopic': 'Sujet #1 en difficulté',
    'analytics.topicsTitle': 'Répartition des blocages par sujet',
    'analytics.categoriesCount': '{count} catégories',
    'analytics.pedagogyTitle': 'Conseil pédagogique pour l\'enseignant :',
    'analytics.pedagogyDesc': 'Le sujet {topic} génère le plus de blocages ({percent}% des demandes). Un débriefing collectif de 5 minutes au tableau permettrait de débloquer plusieurs élèves d\'un coup !',
    'analytics.studentsTitle': 'Activité des élèves (Autonomie)',
    'analytics.studentsCount': '{count} élèves actifs',
    'analytics.freqTopic': 'Sujet fréquent :',
    'analytics.requestsCount': '{count} demande{s}',
    'analytics.resolvedCount': '{count} résolu{s}',
    'analytics.noData': 'Aucune donnée pour cette période.',

    // Settings
    'settings.title': 'Paramètres du cours : {title}',
    'settings.codeLabel': 'Code de session :',
    'settings.pinLabel': 'Changer le code secret enseignant de ce cours',
    'settings.pinPlaceholder': 'Nouveau code PIN...',
    'settings.save': 'Enregistrer',
    'settings.pinSuccess': '✓ Code d\'accès mis à jour avec succès !',
    'settings.resetTitle': 'Vider la file d\'attente de ce cours',
    'settings.resetDesc': 'Supprime les tickets enregistrés dans ce cours pour commencer une nouvelle séance.',
    'settings.resetBtn': 'Réinitialiser la file de ce cours',
    'settings.resetConfirm': 'Êtes-vous sûr de vouloir vider toutes les demandes de ce cours ?',

    // Auth Modal
    'authModal.signupTitle': 'Créer un espace enseignant',
    'authModal.loginTitle': 'Connexion Enseignant',
    'authModal.signupSubtitle': 'Rejoignez Pouce et organisez vos séances de TP sans stress',
    'authModal.loginSubtitle': 'Accédez à vos cours et à vos files d’attente actives',
    'authModal.tabSignup': 'Inscription',
    'authModal.tabLogin': 'Connexion',
    'authModal.google': 'Continuer avec Google',
    'authModal.orForm': 'Ou par formulaire',
    'authModal.firstName': 'Prénom',
    'authModal.lastName': 'Nom',
    'authModal.school': 'Établissement / École / Université',
    'authModal.schoolPlaceholder': 'Ex: IUT, Université, École d\'ingénieurs, Lycée...',
    'authModal.email': 'Email professionnel ou personnel',
    'authModal.password': 'Mot de passe',
    'authModal.submitSignup': 'Valider mon inscription',
    'authModal.submitLogin': 'Me connecter',

    // Create Course Modal
    'courseModal.title': 'Ajouter un cours / TP',
    'courseModal.subtitle': 'Créez un nouvel espace pour vos séances de TP',
    'courseModal.nameLabel': 'Nom du cours / Sujet',
    'courseModal.namePlaceholder': 'Ex: Dév Web React - L3, Algorithmique Python, TP Réseaux...',
    'courseModal.codeLabel': 'Code court de session',
    'courseModal.codePlaceholder': 'Ex: REACT-TP, DEV-101',
    'courseModal.codeHint': 'Les élèves rejoignent la file avec ce code',
    'courseModal.roomLabel': 'Salle / Laboratoire',
    'courseModal.roomPlaceholder': 'Ex: Salle 204, Lab B',
    'courseModal.pinLabel': 'Code PIN enseignant pour ce cours',
    'courseModal.topicsLabel': 'Sujets / Catégories de questions pour ce cours',
    'courseModal.topicPlaceholder': 'Ajouter une catégorie (ex: Git, Flexbox, Base de données)...',
    'courseModal.addTopic': '+ Ajouter',
    'courseModal.timerLabel': 'Temps max par étudiant (minuteur prof)',
    'courseModal.timerOff': 'Désactivé',
    'courseModal.rosterLabel': 'Liste d\'élèves de la classe (optionnel — 1 par ligne ou séparés par virgule)',
    'courseModal.rosterPlaceholder': 'Ex:\nLucas Martin\nSarah Bernard\nMehdi K.\nEmma Dubois',
    'courseModal.rosterHint': 'Permet d\'appeler les élèves pour contrôler leur travail et leur envoyer une notification en direct.',
    'courseModal.submit': 'Créer et activer le cours',
    'courseModal.submitting': 'Création en cours...',

    // Teacher Timer
    'timer.modeLabel': 'Temps max / élève :',
    'timer.off': 'Off',
    'timer.activeWith': 'Temps passé avec {name}',
    'timer.limit': 'Limite : {mins} min',
    'timer.exceededTitle': '⏰ Temps max dépassé avec {name} !',
    'timer.exceededDesc': 'Vous avez dépassé la limite de {mins} min fixée par étudiant. Pensez à conclure ou passer au suivant.',
    'timer.add2Min': '+2 min',
    'timer.resolveNow': 'Marquer résolu ✓',
    'timer.dismiss': 'Ignorer l\'alerte',

    // Student Roster & Work Control Calls
    'teacherConsole.rosterTab': 'Élèves & Contrôle',
    'roster.title': 'Liste de classe & Contrôle du travail',
    'roster.subtitle': 'Appelez n\'importe quel élève pour contrôler son avancement. Il reçoit instantanément une notification sonore et visuelle sur son téléphone ou son PC.',
    'roster.addPlaceholder': 'Ajouter un ou plusieurs élèves (séparés par virgule ou retour à la ligne)...',
    'roster.addBtn': '+ Ajouter à la classe',
    'roster.bulkToggle': 'Importer / modifier la liste complète',
    'roster.saveBulk': 'Enregistrer la liste',
    'roster.randomPick': '🎲 Tirer au sort un élève non contrôlé',
    'roster.callMessageLabel': 'Message de notification envoyé à l\'élève :',
    'roster.defaultCallMsg': 'Contrôle du TP : prépare ton code / écran ou viens au bureau !',
    'roster.locationDesk': 'Au bureau du prof',
    'roster.locationSeat': 'À ton poste / table',
    'roster.callBtn': '🔔 Appeler pour contrôle',
    'roster.callingBadge': 'Appel en cours...',
    'roster.ackBadge': '👀 Vu ! L\'élève arrive',
    'roster.checkedBadge': 'Contrôlé ✓',
    'roster.notCheckedBadge': 'À contrôler',
    'roster.markChecked': 'Valider le contrôle ✓',
    'roster.unmarkChecked': 'Remettre à contrôler',
    'roster.cancelCall': 'Annuler l\'appel',
    'roster.emptyTitle': 'Aucun élève dans la liste de cette classe',
    'roster.emptyDesc': 'Ajoutez votre liste d\'élèves ci-dessus (c\'est optionnel) ou appelez directement un élève ayant levé le pouce.',
    'roster.statsTotal': '{count} élèves dans la classe',
    'roster.statsChecked': '{checked}/{total} contrôlés',
    'roster.resetChecks': 'Réinitialiser les contrôles',
    'roster.quickCallFromQueue': 'Appeler contrôle',

    // Student Call Notification (Student side & Projector)
    'call.studentAlertBadge': 'APPEL ENSEIGNANT EN DIRECT',
    'call.studentAlertTitle': '🔔 Le prof t\'appelle pour contrôler ton travail !',
    'call.studentAlertLocation': 'Rendez-vous : {location}',
    'call.studentAckBtn': '👍 Vu ! J\'arrive / Je suis prêt',
    'call.studentAckDone': '✓ Le prof sait que tu as vu l\'appel !',
    'call.projectorBannerTag': 'CONTRÔLE DE TP EN COURS',
    'call.projectorBannerTitle': '🔔 Appel enseignant : {name}',
    'call.selectYourName': 'Ou sélectionne ton nom dans la liste de la classe :',
    'call.enableNotifs': 'Activer les alertes navigateur',
    'call.notifsEnabled': 'Alertes actives 🔔',
  },

  en: {
    // Nav & General
    'nav.brand': 'Pouce',
    'nav.tag': 'Lab Queue Assistant',
    'nav.login': 'Teacher Login',
    'nav.signup': 'Get Started Free',
    'nav.dashboard': 'Dashboard',
    'nav.studentPortal': 'Student Portal',
    'nav.teacherPortal': 'Teacher Portal',
    'nav.logout': 'Sign out',
    'nav.lock': 'Lock',

    // Landing
    'landing.heroTag': 'RAISE A THUMB FOR YOUR LAB SESSIONS',
    'landing.heroTitle': 'No more tired arms raised in the air.',
    'landing.heroSubtitle': 'Pouce allows instructors to project a live queue on the classroom screen, receive error screenshots with Ctrl+V, and assist students in strict arrival order.',
    'landing.ctaTeacher': 'Create free teacher account',
    'landing.joinPlaceholder': 'Student course code (e.g. REACT-TP)...',
    'landing.joinBtn': 'Join',
    'landing.whyTitle': 'Why switch to Pouce?',
    'landing.whySubtitle': 'Designed to solve real friction in computer labs and coding workshops.',
    'landing.oldWayTitle': 'Traditional Lab Work (Frustrating)',
    'landing.old1': 'Never-ending raised hands: Students wait with arms in the air not knowing when help will come.',
    'landing.old2': 'Arbitrary order & frustration: The teacher helps whoever shouts first or sits closest.',
    'landing.old3': 'Debugging on the fly: Instructors bend over tiny laptop screens looking for missing semicolons.',
    'landing.old4': 'Zero visibility: Impossible to know if 70% of the class is stuck on the exact same concept.',
    'landing.newWayTitle': 'With Pouce (Clarity & Flow)',
    'landing.new1': 'Strict FIFO queue: Estimated wait time and position are displayed live on student phones.',
    'landing.new2': 'Direct screenshots with Ctrl+V: Teachers inspect console errors and stack traces before even stepping away from their desk.',
    'landing.new3': 'Thumb down in one click: Self-troubleshooting encouraged and celebrated.',
    'landing.new4': 'Classroom analytics: Charts pinpoint the hardest topics so you can pause for a quick 5-min whiteboard recap.',
    'landing.feat1Title': 'Projector Billboard Mode',
    'landing.feat1Desc': 'Display a giant QR code readable from the back of the room alongside the live waiting list.',
    'landing.feat2Title': 'Screenshots & Instant Ctrl+V Paste',
    'landing.feat2Desc': 'Students can grab their screen error and paste it directly into the form without saving image files.',
    'landing.feat3Title': 'Teacher Dashboard',
    'landing.feat3Desc': 'Manage as many courses as you teach, customize problem categories, and export lab reports to CSV.',
    'landing.ctaBannerTitle': 'Ready to raise a thumb in your next lab?',
    'landing.ctaBannerDesc': 'Join instructors who use Pouce to guide students smoothly and stress-free.',
    'landing.ctaBannerBtn': 'Create your free instructor account',
    'landing.footerTag': 'Smart pedagogical lab queue platform',

    // Student
    'student.joinTitle': 'Join Your Lab Session',
    'student.joinSubtitle': 'Enter the session code displayed on the classroom screen by your teacher.',
    'student.joinPlaceholder': 'e.g. REACT-TP, DEV-101...',
    'student.joinBtn': 'Join',
    'student.codeNotFound': 'No active lab found with this code. Check the spelling on the whiteboard.',
    'student.qrTip': '💡 Tip: If your teacher projects a QR Code, scan it with your phone camera to join instantly without typing!',
    'student.backHome': '← Back to home',
    'student.helpTitle': 'Request Help in Lab',
    'student.helpSubtitle': 'Fill out the form to enter the queue on the projector. Help is delivered in strict arrival order.',
    'student.queueClosed': 'The queue is currently closed',
    'student.queueClosedDesc': 'The instructor has temporarily paused the queue for this session. Please try again shortly or follow the whiteboard instructions.',
    'student.nameLabel': 'Your name / nickname',
    'student.namePlaceholder': 'e.g. Alex, Sarah M.',
    'student.tableLabel': 'Desk / Table / Seat number',
    'student.tablePlaceholder': 'e.g. Table 3, Row B, Desk 14',
    'student.topicLabel': 'Problem topic',
    'student.descLabel': 'Issue description',
    'student.descPlaceholder': 'Explain what you are trying to accomplish and where you are stuck... Paste any error logs or unexpected behavior.',
    'student.urgencyLabel': 'Urgency level',
    'student.urgencyQuick': 'Quick question',
    'student.urgencyQuickDesc': '~2 min max',
    'student.urgencyNormal': 'Normal',
    'student.urgencyNormalDesc': 'Need guidance',
    'student.urgencyBlocking': 'Blocking',
    'student.urgencyBlockingDesc': 'Totally stuck',
    'student.screenshotLabel': 'Error screenshot (optional)',
    'student.screenshotPaste': 'Ctrl+V supported',
    'student.screenshotAttached': 'Screenshot attached',
    'student.screenshotReady': 'Ready for instructor',
    'student.screenshotDrop': 'Click to upload or press Ctrl+V to paste screenshot',
    'student.screenshotLimits': 'PNG, JPG, WebP up to 5 MB',
    'student.submit': 'Raise a thumb',
    'student.submitting': 'Raising your thumb on the screen...',
    'student.ticketRegistered': 'THUMB RAISED ON SCREEN',
    'student.teacherArriving': 'The instructor is heading to your table!',
    'student.teacherArrivingDesc': 'It\'s your turn. Have your code, error, and questions ready.',
    'student.inLineNext': 'You are next!',
    'student.inLineRank': 'You are #{rank} in line',
    'student.estWait': 'Estimated wait time:',
    'student.estWaitNext': 'Under 2 min',
    'student.estWaitMins': '~{mins} minutes',
    'student.location': 'Location',
    'student.viewScreenshot': 'View submitted screenshot',
    'student.selfResolvedBtn': 'Thumb down: I solved it myself! 🎉',
    'student.askAnother': 'Ask another question',
    'student.bravoTitle': 'Great job on solving it yourself!',
    'student.bravoDesc': 'Troubleshooting independently is the #1 superpower of developers. Your ticket has been removed from the queue.',
    'student.queueAtBoard': 'Queue at the board',
    'student.waitingCount': '{count} waiting',
    'student.inProgressWith': 'Currently assisting:',
    'student.noWaiting': 'No students currently in queue!',

    // Teacher Dashboard
    'teacher.dashTitle': 'DASHBOARD',
    'teacher.welcome': 'Welcome back, {name}!',
    'teacher.welcomeDesc': 'Manage your courses, launch projector queues, and track student difficulties.',
    'teacher.newCourse': 'New Course / Lab',
    'teacher.coursesCreated': 'Courses created',
    'teacher.waiting': 'Waiting',
    'teacher.resolved': 'Resolved',
    'teacher.yourCourses': 'Your courses & lab sessions',
    'teacher.coursesCount': '{count} courses configured',
    'teacher.noCoursesTitle': 'You don\'t have any courses configured yet',
    'teacher.noCoursesDesc': 'Create your first course (e.g. "Web Dev Lab", "Python Algorithms") to generate a QR Code and open the queue.',
    'teacher.createFirst': 'Create my first course',
    'teacher.queueOpen': 'Queue open',
    'teacher.queueClosed': 'Queue closed',
    'teacher.manageQueue': 'Manage queue',
    'teacher.project': 'Project',
    'teacher.copyLink': 'Copy student link',
    'teacher.linkCopied': 'Link copied!',
    'teacher.confirmDeleteCourse': 'Are you sure you want to delete this course and all associated data?',

    // Teacher Lockscreen
    'teacherLock.title': 'Teacher Portal',
    'teacherLock.label': 'Teacher Access Code',
    'teacherLock.defaultHint': '',
    'teacherLock.placeholder': 'Secret code...',
    'teacherLock.error': 'Invalid code.',
    'teacherLock.unlockBtn': 'Unlock course console',
    'teacherLock.orGoogle': 'Or sign in with Google',
    'teacherLock.googleBtn': 'Sign in with Google',
    'teacherLock.googleLoading': 'Signing in...',
    'teacherLock.backDashboard': '← Dashboard',
    'teacherLock.studentPage': 'Student page',

    // Teacher Console Top
    'teacherConsole.subtitle': 'Live classroom assistance console',
    'teacherConsole.queueTab': 'Help Queue',
    'teacherConsole.projectTab': 'Project on screen',
    'teacherConsole.analyticsTab': 'Analytics',
    'teacherConsole.settingsTab': 'Settings',
    'teacherConsole.studentLink': 'Student Page',
    'teacherConsole.soundOn': 'Audio alerts enabled',
    'teacherConsole.soundOff': 'Audio alerts muted',
    'teacherConsole.fullscreen': 'Fullscreen',
    'teacherConsole.lock': 'Lock console',
    'teacherConsole.backCourses': '← Back to teacher dashboard',
    'teacherConsole.courseManagement': 'Course management for {title}',

    // Projector
    'projector.tag': 'CLASSROOM PROJECTOR SCREEN',
    'projector.subtitle': 'Scan the QR Code to join the assistance queue.',
    'projector.clock': 'Session Time',
    'projector.scanTitle': 'SCAN WITH YOUR SMARTPHONE',
    'projector.scanBadge': 'STUDENT PAGE',
    'projector.step1': 'Scan the QR Code with your smartphone camera to open the student page.',
    'projector.step2': 'Enter your name, table, and issue description (screenshot optional).',
    'projector.step3': 'Your turn appears on the screen! The instructor comes in exact arrival order.',
    'projector.copyDirect': 'Copy student link',
    'projector.testPage': 'Preview student page',
    'projector.nowWith': 'CURRENTLY WITH INSTRUCTOR',
    'projector.inProgress': 'In progress',
    'projector.available': 'The instructor is available for the next student in line',
    'projector.orderTitle': 'Turn order on board',
    'projector.strictFifo': 'Strict FIFO arrival order',
    'projector.noStudents': 'No students in queue',
    'projector.noStudentsDesc': 'Scan the QR code to register as soon as you hit a roadblock!',

    // Teacher View & Queue
    'queue.title': 'Help Queue',
    'queue.activeTab': 'Active Queue',
    'queue.resolvedTab': 'Resolved History',
    'queue.searchPlaceholder': 'Search student, table...',
    'queue.allTopics': 'All topics',
    'queue.allUrgencies': 'All urgencies',
    'queue.clearResolved': 'Clear history',
    'queue.emptyActive': 'No students waiting!',
    'queue.emptyActiveDesc': 'Everyone is progressing independently.',
    'queue.emptyResolved': 'No resolved tickets in history',
    'queue.attend': 'Attend',
    'queue.attending': 'In progress',
    'queue.resolve': 'Resolved',
    'queue.reopen': 'Reopen',
    'queue.delete': 'Delete',
    'queue.deleteConfirm': 'Permanently delete this request from the queue?',
    'queue.timeReq': 'Requested at {time}',
    'queue.waitingTime': '(Wait: {mins} min)',
    'queue.resolvedTime': 'Resolved at {time}',
    'queue.maxWait': 'Max wait',
    'queue.currentlyWith': 'Currently with',
    'queue.quickBadge': 'Quick question',
    'queue.blockingBadge': 'Blocking',
    'queue.hasScreenshot': 'Screenshot',

    // Analytics
    'analytics.tag': 'LAB SESSION INSIGHTS & ANALYTICS',
    'analytics.title': 'Classroom Autonomy Dashboard',
    'analytics.desc': 'View recurring student challenges and identify concepts that need a group recap.',
    'analytics.today': 'Today',
    'analytics.allTime': 'All Time',
    'analytics.export': 'Export CSV',
    'analytics.totalRequests': 'Total Requests',
    'analytics.totalRequestsDesc': 'Questions submitted in this timeframe',
    'analytics.resRate': 'Resolution Rate',
    'analytics.resRateDesc': '{count} tickets successfully resolved',
    'analytics.avgWait': 'Average Wait Time',
    'analytics.avgWaitDesc': 'Before teacher intervention',
    'analytics.topTopic': '#1 Difficult Topic',
    'analytics.topicsTitle': 'Issues Breakdown by Topic',
    'analytics.categoriesCount': '{count} categories',
    'analytics.pedagogyTitle': 'Pedagogical insight for instructor:',
    'analytics.pedagogyDesc': 'The topic {topic} is causing the most roadblocks ({percent}% of requests). A 5-minute group whiteboard recap will unblock multiple students at once!',
    'analytics.studentsTitle': 'Student Engagement (Autonomy)',
    'analytics.studentsCount': '{count} active students',
    'analytics.freqTopic': 'Frequent topic:',
    'analytics.requestsCount': '{count} request{s}',
    'analytics.resolvedCount': '{count} resolved',
    'analytics.noData': 'No data for this timeframe.',

    // Settings
    'settings.title': 'Course Settings: {title}',
    'settings.codeLabel': 'Session code:',
    'settings.pinLabel': 'Change teacher PIN for this course',
    'settings.pinPlaceholder': 'New PIN code...',
    'settings.save': 'Save',
    'settings.pinSuccess': '✓ Access PIN updated successfully!',
    'settings.resetTitle': 'Clear course queue',
    'settings.resetDesc': 'Deletes all active tickets in this course to start a clean new lab session.',
    'settings.resetBtn': 'Reset course queue',
    'settings.resetConfirm': 'Are you sure you want to clear all tickets for this course?',

    // Auth Modal
    'authModal.signupTitle': 'Create Teacher Space',
    'authModal.loginTitle': 'Teacher Login',
    'authModal.signupSubtitle': 'Join Pouce and organize your lab sessions smoothly',
    'authModal.loginSubtitle': 'Access your courses and active classroom queues',
    'authModal.tabSignup': 'Sign Up',
    'authModal.tabLogin': 'Sign In',
    'authModal.google': 'Continue with Google',
    'authModal.orForm': 'Or with email & password',
    'authModal.firstName': 'First Name',
    'authModal.lastName': 'Last Name',
    'authModal.school': 'Institution / School / University',
    'authModal.schoolPlaceholder': 'e.g. University, High School, Coding Bootcamp...',
    'authModal.email': 'Professional or personal email',
    'authModal.password': 'Password',
    'authModal.submitSignup': 'Create My Account',
    'authModal.submitLogin': 'Sign In',

    // Create Course Modal
    'courseModal.title': 'Add a Course / Lab',
    'courseModal.subtitle': 'Create a new space for your practical sessions',
    'courseModal.nameLabel': 'Course Title / Subject',
    'courseModal.namePlaceholder': 'e.g. Web Dev React - Year 3, Python Algorithms, Network Lab...',
    'courseModal.codeLabel': 'Short Session Code',
    'courseModal.codePlaceholder': 'e.g. REACT-TP, DEV-101',
    'courseModal.codeHint': 'Students will use this code to join the queue',
    'courseModal.roomLabel': 'Room / Computer Lab',
    'courseModal.roomPlaceholder': 'e.g. Room 204, Lab B',
    'courseModal.pinLabel': 'Teacher PIN code for this course',
    'courseModal.topicsLabel': 'Question categories / Topics for this course',
    'courseModal.topicPlaceholder': 'Add a category (e.g. Git, Flexbox, Database)...',
    'courseModal.addTopic': '+ Add',
    'courseModal.timerLabel': 'Max time per student (teacher timer)',
    'courseModal.timerOff': 'Disabled',
    'courseModal.rosterLabel': 'Class student list (optional — 1 per line or comma-separated)',
    'courseModal.rosterPlaceholder': 'e.g.\nLucas Martin\nSarah Bernard\nMehdi K.\nEmma Dubois',
    'courseModal.rosterHint': 'Allows you to call students to check their work and send a live notification to their device.',
    'courseModal.submit': 'Create and activate course',
    'courseModal.submitting': 'Creating course...',

    // Teacher Timer
    'timer.modeLabel': 'Max time / student:',
    'timer.off': 'Off',
    'timer.activeWith': 'Time spent with {name}',
    'timer.limit': 'Limit: {mins} min',
    'timer.exceededTitle': '⏰ Max time exceeded with {name}!',
    'timer.exceededDesc': 'You have exceeded the {mins} min limit set per student. Wrap up or move to the next student.',
    'timer.add2Min': '+2 min',
    'timer.resolveNow': 'Mark resolved ✓',
    'timer.dismiss': 'Dismiss alert',

    // Student Roster & Work Control Calls
    'teacherConsole.rosterTab': 'Students & Check',
    'roster.title': 'Class Roster & Work Check',
    'roster.subtitle': 'Call any student to check their progress. They immediately receive an audio & visual notification on their phone or computer.',
    'roster.addPlaceholder': 'Add one or more students (comma or line-separated)...',
    'roster.addBtn': '+ Add to class',
    'roster.bulkToggle': 'Import / edit full student list',
    'roster.saveBulk': 'Save student list',
    'roster.randomPick': '🎲 Pick a random unchecked student',
    'roster.callMessageLabel': 'Notification message sent to student:',
    'roster.defaultCallMsg': 'Lab work check: prepare your code/screen or come to the teacher desk!',
    'roster.locationDesk': 'At teacher desk',
    'roster.locationSeat': 'At your desk / seat',
    'roster.callBtn': '🔔 Call for work check',
    'roster.callingBadge': 'Calling now...',
    'roster.ackBadge': '👀 Seen! Student is ready',
    'roster.checkedBadge': 'Checked ✓',
    'roster.notCheckedBadge': 'Unchecked',
    'roster.markChecked': 'Confirm check ✓',
    'roster.unmarkChecked': 'Mark unchecked',
    'roster.cancelCall': 'Cancel call',
    'roster.emptyTitle': 'No students in this class roster yet',
    'roster.emptyDesc': 'Add your optional student list above, or call students who submitted tickets.',
    'roster.statsTotal': '{count} students in class',
    'roster.statsChecked': '{checked}/{total} checked',
    'roster.resetChecks': 'Reset all checks',
    'roster.quickCallFromQueue': 'Call for check',

    // Student Call Notification (Student side & Projector)
    'call.studentAlertBadge': 'LIVE TEACHER CALL',
    'call.studentAlertTitle': '🔔 Your teacher is calling you to check your work!',
    'call.studentAlertLocation': 'Location: {location}',
    'call.studentAckBtn': '👍 Got it! On my way / Ready',
    'call.studentAckDone': '✓ Your teacher has been notified that you saw the call!',
    'call.projectorBannerTag': 'LAB WORK CHECK IN PROGRESS',
    'call.projectorBannerTitle': '🔔 Teacher call: {name}',
    'call.selectYourName': 'Or pick your name from the class list:',
    'call.enableNotifs': 'Enable browser notifications',
    'call.notifsEnabled': 'Notifications active 🔔',
  }
};

interface I18nContextType {
  lang: Language;
  setLang: (lang: Language) => void;
  toggleLang: () => void;
  t: (key: string, params?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextType | null>(null);

// Detect initial language: localStorage > browser navigator > 'en' if not french
const detectInitialLanguage = (): Language => {
  if (typeof window === 'undefined') return 'fr';
  const saved = (localStorage.getItem('pouce_lang') || localStorage.getItem('tpissue_lang')) as Language;
  if (saved === 'fr' || saved === 'en') return saved;

  const browserLang = (navigator.language || (navigator as any).userLanguage || '').toLowerCase();
  return browserLang.startsWith('fr') ? 'fr' : 'en';
};

export const I18nProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [lang, setLangState] = useState<Language>(detectInitialLanguage);

  const setLang = (newLang: Language) => {
    setLangState(newLang);
    localStorage.setItem('pouce_lang', newLang);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = newLang;
    }
  };

  const toggleLang = () => {
    const nextLang = lang === 'fr' ? 'en' : 'fr';
    setLang(nextLang);
  };

  const t = (key: string, params?: Record<string, string | number>): string => {
    let text = translations[lang]?.[key] || translations['fr']?.[key] || key;
    if (params) {
      Object.entries(params).forEach(([paramKey, val]) => {
        text = text.replace(new RegExp(`\\{${paramKey}\\}`, 'g'), String(val));
      });
    }
    return text;
  };

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  return (
    <I18nContext.Provider value={{ lang, setLang, toggleLang, t }}>
      {children}
    </I18nContext.Provider>
  );
};

export const useTranslation = () => {
  const ctx = useContext(I18nContext);
  if (!ctx) {
    throw new Error('useTranslation must be used within an I18nProvider');
  }
  return ctx;
};

// Language Switcher Button Component
export const LanguageSwitcher: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { lang, toggleLang } = useTranslation();

  return (
    <button
      onClick={toggleLang}
      type="button"
      className={`px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono font-bold transition flex items-center gap-1.5 text-zinc-300 hover:text-white cursor-pointer ${className}`}
      title={lang === 'fr' ? 'Switch to English' : 'Passer en Français'}
    >
      <span className="text-sm">{lang === 'fr' ? '🇫🇷' : '🇬🇧'}</span>
      <span>{lang.toUpperCase()}</span>
    </button>
  );
};
