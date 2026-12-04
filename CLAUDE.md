# Application IPRHA — consignes pour Claude Code

## Le projet
IPRHA (Institut de Protection des Réalisations Humaines Attestées, SAS à mission, brevet FR2604395) certifie qu'une réalisation a été créée sans IA, en vérifiant le **processus de création**. Ce dépôt est le serveur de production de l'application de l'Institut.

- `design/prototype-valide.html` : **l'interface validée par le Président**, complète (titulaires + Espace professionnel). Référence absolue pour l'apparence, les textes et les parcours. Ne pas la modifier.
- `public/index.html` : l'application servie = copie du prototype dont les données viennent de l'API (fonctions `api`, `loadPro`, `loadClient`, `enter`, `boot`, `uploadFiles`). Aucune donnée de démonstration ni identifiant ne doit y figurer. Écrans branchés : `WIRED` (Espace professionnel) et `WIRED_C` (titulaires) ; les autres sont masqués jusqu'à leur branchement.
- `src/` : serveur Node 20+ / TypeScript / Fastify / Drizzle (PostgreSQL). `routes/dossiers.ts` : analyse, validation, Rapport, Registres ; `services/registres.ts` : lecture et inscription des Registres ; `routes/pro.ts` : Espace professionnel (membres, devis, codes de crédit) ; `routes/titulaire.ts` : espace titulaire ; `routes/certifications.ts` : demandes et ouverture des Certifications (`openDossier`) ; `routes/files.ts` : pièces (Cellar) ; `routes/payments.ts` : Stripe Checkout et webhook ; `routes/verification.ts` : Vérifier, Registres pour tous, Réexamens ; `routes/institut.ts` : Contenus, Bulletins, Réception, Statistiques ; `routes/cercle.ts` : Mon Cercle et Carnets de création.
- `drizzle/` : migrations SQL (`npm run db:generate`), **intégrées au serveur** et appliquées au démarrage par `src/migrate.ts` — ajouter chaque nouvelle migration dans la liste de ce fichier.
- `public/` : fichiers servis, intégrés au paquet par `src/static.ts`.

## Avancement du branchement
1. ✅ Connexion, double authentification SMS, activation ; tableau de bord ; Agents et accréditations (modifier, supprimer, archiver).
2. ✅ Titulaires : inscription, compte et Paramètres, crédits (achat Stripe, codes de crédit), formulaires d'association et de devis, Suivi (avancement, messages, rendez-vous, pièces, signature et règlement du devis). Espace pro : Demandes (devis, assignation, refus), Codes de crédit.
3. ✅ Certifications côté Agents (`routes/dossiers.ts`) : rapport interne (notes contrôlées par le serveur), validation par un grade supérieur, avis, Rapport manuscrit numérisé (Cellar), envoi au titulaire, inscription aux Registres (compte de service en Éditeur), Certifications existantes reliées à un compte, Guide modifiable ; côté titulaire : écran Certifications et Rapport.
4. ✅ Vérifier une Certification (application puis Registres, Rapport public seulement), Registres côté titulaire, Réexamens Aléatoires (`routes/verification.ts` : tirage au sort, Agent distinct de grade au moins égal, observations et signature, attestation).
5. ✅ Bulletins (rédaction, soumission, publication programmée, public, lectures), Réception (invitations, réponses, carton d'accès signé par le serveur, contrôle des entrées), Contenus de l'application (tarifs utilisés par Stripe, prix minimum des devis), Statistiques (calculées par le serveur selon les accès accordés) : `routes/institut.ts`, `services/content.ts`.
6. ✅ Mon Cercle (`routes/cercle.ts`) : Messagerie, Annuaire et vitrines (confidentialité appliquée par le serveur), Carte de Titulaire (code de contact signé), Compte Référence (consultations, offert par la Présidence, abonnement et résiliation Stripe), Conseil (questions, conseils ciblés), Médailles ; Carnets de création (pièces dans Cellar, partage en lecture seule, rattachement à une demande qui fige le carnet).
7. Finitions avant ouverture (2026-10-05) : lots A, C (photo, identifiants oubliés par e-mail, Google avec SMS et CGU, facture de virement, export complet), D (L'Institut, fiche publique /api/public/verify sans compte, Réexamen dans la fiche), B (délais et rappels : services/deadlines.ts), E (Web Push : services/push.ts, clés VAPID dérivées de SESSION_SECRET, sw.js, e-mails des étapes importantes), G (export et sauvegarde), F (anglais et russe : I18N + modèles I18NP). Règle du Président : l'application doit être identique au prototype, sauf paiement en 3/10 fois et préparation par l'IA ; comparaison automatique dans C:Usersmrrociprha-testcompare (compare.mjs, langues.mjs).
8. ✅ (2026-10-06) app.iprha.fr, connexion Google, vraies clés Stripe (paiements, webhook « Application IPRHA » à 5 événements, Compte Référence à 19 €/mois), paiement en plusieurs fois ; vérifiés par le Président : premier vrai paiement, QR code des structures, fonctions sur la Carte de Titulaire.

## Lot H ✅ (branche lot-h, migration 0012) — prototype et application
Rendez-vous et compte rendu de l'Agent :
1. Prise de rendez-vous : le titulaire choisit si le rendez-vous concerne la Réalisation entière ou une étape précise de la Certification.
2. Rendez-vous confirmé : un espace « Compte rendu du rendez-vous » s'ouvre pour l'Agent (vidéos, photos, rapport manuscrit numérisé en photo ou PDF décrivant ses constatations, note écrite facultative).
3. Ces documents s'ajoutent automatiquement au rapport interne, dans l'étape concernée (ou « Pièces générales » pour la Réalisation entière), marqués « Pièce de l'Agent · rendez-vous du [date] » ; l'historique du dossier garde la trace de chaque dépôt.
4. Le titulaire voit seulement « Rendez-vous du [date] · N pièces versées au dossier », jamais le contenu (comme le reste du rapport interne).
5. Seuls l'Agent du dossier, les grades supérieurs habilités et la Présidence peuvent ouvrir ces documents.
6. Ajouter aussi cette fonction au prototype design/prototype-valide.html (demande explicite du Président, pour qu'il reste la référence complète).
Réalisation : `appointments.step` (null = Réalisation entière) et `appointments.report` (note) ; `pieces.appointment_id` marque une pièce de l'Agent. Envoi par `/api/files/presign|confirm` avec `appointmentId` (Agent du dossier, rendez-vous confirmé) ; note : `POST /api/pro/appointments/:id/report` ; accès : `canSeeAgentPieces` (`routes/files.ts`), appliqué à `/api/files/:id`, `/api/pro/state`, `/api/dossiers/:id` ; le titulaire reçoit seulement `appointments[].pieces` (nombre).

## Sécurité (audit du 2026-10-06, branche securite, migration 0013)
- Sessions enregistrées côté serveur (table `sessions`, `sid` dans le cookie) : déconnexion et nouveau mot de passe les ferment ; un nouveau mot de passe (lien oublié) oublie aussi les appareils reconnus.
- Réponses `/api/` en `Cache-Control: no-store` ; la déconnexion désabonne l'appareil des notifications (`pushRebind` à la connexion).
- Pièces : une seule cible enregistrée (celle vérifiée), clé exactement de la forme délivrée par le serveur et jamais réutilisée ; seul le titulaire dépose dans sa Certification ; aucune adresse de stockage renvoyée.
- Vue titulaire (`clientDossier`) partout, même pour un membre titulaire de son propre dossier ; personne n'analyse sa propre Réalisation.
- Limites de débit (`@fastify/rate-limit`) : connexion, mot de passe oublié, vérification publique, code de contact ; IP lue seulement via les relais Clever Cloud (`CC_REVERSE_PROXY_IPS`).
- La Présidence voit tous les rapports internes, y compris ceux de ses propres Certifications. Sur sa propre Certification (ou celle d'une structure dont elle est membre), personne ne valide, ne renvoie, ne dépose d'avis, n'envoie le Rapport ni n'inscrit aux Registres (`notOwn`, erreur `propre_certification`) — **sauf la Présidence** (décision du Président, 2026-10-07 : seule habilitée à valider) : elle modifie le rapport interne en cours, dépose des avis, valide, renvoie et inscrit aux Registres ; chaque décision est inscrite à l'historique « par la Présidence, sur sa propre Certification ». Le Rapport manuscrit reste numérisé et envoyé par l'Agent du dossier ; aucun Agent n'analyse sa propre Réalisation.
- Nom du Président : « NOM Prénoms » partout où s'affiche le nom d'un compte (`presidentName`, `/api/config` → `PRESN`), avec « Le Président » dessous en petit (or `--gold-d`), ajouté par `presTag` ; les mentions du rôle (Bonjour Monsieur le Président, grade V) restent inchangées. Reporté aussi dans le prototype (demande du Président, 2026-10-06) ; titre en au moins 10 px.
- Test : `test-securite.mjs` ; plusieurs navigateurs : `compare/multi-navigateurs.mjs`.

## Lot I ✅ (branche lot-i-accueil) — écran d'accueil, prototype et application
- Au lancement (compte connecté ; visiteurs en option) : emblème, IPRHA (Georgia gras), bande tricolore, « Toucher l'écran pour démarrer » ; l'application se charge dessous.
- Variantes d'origine (`ACC_VARIANTS`) : Jour et Nuit (thème), Noël, Nouvel an, Réceptions annuelles (couronnes dorées + date des Contenus), Pâques (calculé), Fête nationale, Commémorations, Journées de la créativité et de la propriété intellectuelle, Anniversaire de l'Institut ; variantes personnelles en plus.
- Réglages dans Contenus de l'application → « Personnaliser l'écran d'accueil » (`pAccueil`, aperçu en direct) ; enregistrés dans `app_content` clé `accueil` (seulement les écarts : `accDiff`) via `routes/accueil.ts` ; images et musiques dans Cellar (`accueil/…`, presign avec `accueil: true`, jamais une pièce).
- Musique originale synthétisée par le navigateur (`accMusic`, 7 styles), ou fichier choisi ; jamais d'extrait d'une œuvre existante. Démarre au toucher si l'appareil bloque la lecture automatique.
- Immersion (2026-10-06) : musiques graves (Royaume, Sacre, Conquête avec tubas contrebasses ; Veillée, Atelier pour l'application) ; si l'appareil bloque le son, premier toucher = musique sur l'accueil, second = entrée (`deuxTouchers`) ; musique dans l'application (`appMusique`, coupée par appareil dans Paramètres) ; par variante « Accorder le thème de l'application au thème de l'accueil » (`accImmerse`, `ACC_FORCE`, couleurs, effet discret, musique).
- Test : `test-lot-i.mjs` ; captures : `compare/acc-shots.mjs`, `compare/acc-editor.mjs`.

## Lot J ✅ (branche lot-j-videos) — vidéos de présentation, prototype et application
- Sous les boutons de chaque Certification (écran `R.ctype`), lien discret « Découvrir la Certification en vidéo » → fenêtre : présentation par la Vice-Présidente, vidéo animée (« Bientôt disponible » sans vidéo).
- Réglées dans Contenus (`content.videos`, par type : `vp`, `anim`) : lien https (YouTube et Vimeo intégrés) ou fichier (`file:videos/…`, presign avec `video: true`, lecture `/api/videos/fichier` pour les personnes connectées, lien de 3 h).
- Test : `test-lot-j.mjs`.

## Lot K ✅ (branche lot-k-credits) — crédits de l'application
- Lien discret « Crédits de l'application » au bas de Paramètres → fenêtre listant chaque étape de création (`CREDITS`), « Créé par ROCHER Jérémy Estéban » à chacune (formulation choisie par le Président). Ajouter une ligne à `CREDITS` à chaque nouveau lot.

## Lot L ✅ (branche lot-l-structures, migration 0014) — structures (personnes morales), prototype et application
- Paramètres → « Mes structures » : entreprise, association, organisme public, collectivité, autre. SIREN contrôlé (clé de Luhn) puis vérifié dans le registre public de l'État (`services/sirene.ts`, recherche-entreprises.api.gouv.fr, `SIRENE_API_URL` en test) ; dénomination, adresse, forme, NAF repris du registre (jamais saisis) ; un SIREN une seule fois.
- Vérification (choix du Président) : déclarant parmi les dirigeants → vérifiée tout de suite ; sinon justificatif (`structures/<id>/…`) vérifié par la Présidence (Espace pro → « Structures », `pStructures`).
- Membres (choix du Président : les deux) : invitation par e-mail (même sans compte) et demande avec le code de la structure ; rôles administrateur ou membre ; droit d'utiliser les crédits ; au moins un administrateur.
- Espace de la structure (`R.structure`) : carte, membres, Certifications, suivi (administrateurs, vue titulaire seulement), crédits (`structure_credits`, achat Stripe et codes, factures au nom de la structure), vitrine et Annuaire, Compte Référence (offert ou abonnement, consultations), conseils, informations, factures. Mon Cercle commence par le choix entre compte personnel et structures.
- Demandes « Pour le compte de » : Certification détenue par la structure (`dossiers.structure_role = titulaire`, Registres : auteur = la structure) ; Certifications personnelles rattachées (`rattachee`). Crédit restitué à la structure qui l'a fourni.
- Associations sans SIREN (numéro RNA seulement, ou aucun ; demande du Président, 2026-10-06) : nom, adresse et RNA déclarés par la personne (`method = declaration`, migration 0015 : `siren` facultatif, `rna` unique), justificatifs (statuts, récépissé de préfecture ou Journal officiel, procès-verbal), validation par la Présidence.
- Structures ouvertes à tous les comptes (Présidence et membres de l'Institut compris, 2026-10-06) ; un membre d'une structure ne décide jamais sur une Certification de celle-ci (`notOwn`, `openDossier`, devis : erreurs `propre_certification` / `agent_titulaire`).
- Fonction de chaque membre (`structure_members.title`, migration 0016, `/api/structures/:id/title`) affichée sur la Carte de Titulaire (rubrique « Structures ») ; QR code de la carte de structure vers `APP_URL/?s=<id>` (`/api/config` → `appUrl`), ouvert après connexion et même depuis l'Espace professionnel (`strGoPending`).
- Statistiques (onglet des membres) : structures, rendez-vous et comptes rendus, sessions et appareils, écran d'accueil et vidéos (`statsNouveautes`).
- Test : `test-lot-l.mjs` ; parcours : `compare/str-check.mjs` (prototype), `compare/str-app.mjs` (application).

## Connexion (2026-10-06, branche connexion-espace-personnel)
- Comme dans le prototype, chaque connexion ouvre l’espace personnel, y compris pour la Présidence et les Agents ; l’Espace professionnel s’ouvre par son bouton (`goPro`). En rechargeant la page, on reste dans l’espace où l’on était (`enter(x, keep)`). Parcours : `compare/espace-connexion.mjs`.
- Correctif (2026-10-07, branche correctif-espace-personnel) : dans l’espace personnel, un compte de l’Institut charge ses propres données (`loadClient`), jamais celles de l’Espace professionnel (`enter` : `if(pro)`) ; c’était la cause des structures qui semblaient « déliées ». Parcours : `compare/espace-donnees.mjs`.

## Paiement en plusieurs fois (2026-10-06, branche paiement-plusieurs-fois, migration 0017)
- Choix du Président : devis de Fondement et crédits Spéciaux seulement (ni Argile, ni Améthyste) ; « En une fois » = carte bancaire seulement (`CARD_ONLY`).
- En 3 fois : Alma par Stripe Checkout (`payment_method_types: ["alma"]`, de 50 € à 5 000 €, erreur `alma_montant`) ; l’Institut reçoit tout, Alma prend le risque ; facture « Carte bancaire · 3 fois ».
- En 10 fois : échéancier de l’Institut (tables `echeanciers` et `echeances`), abonnement Stripe mensuel (métadonnée `planId` seulement, jamais confondu avec le Compte Référence), arrêté après la 10e échéance ; 1re échéance = facture du montant total « Carte bancaire · 10 fois », crédits ajoutés ou devis réglé ; échéance refusée (`invoice.payment_failed`) → `impaye`, titulaire et Présidence prévenus ; abonnement arrêté avant la fin (`customer.subscription.deleted`) → `annule` ; Rapport retenu tant qu’une échéance est impayée (`echeances_impayees`).
- Webhook : rien n’est accordé avant l’encaissement (`payment_status`, `checkout.session.async_payment_succeeded`). Événements Stripe : checkout.session.completed, checkout.session.async_payment_succeeded, invoice.paid, invoice.payment_failed, customer.subscription.deleted.
- Tests : `test-stripe.mjs` (35), `test-agents.mjs` (Rapport retenu) ; écrans : `compare/plusieurs-fois-check.mjs`.

## Lot Accueil 2 (2026-10-07, branche accueil-themes-effets) — prototype et application
- « Accorder » donne un **thème complet** (`ACC_THEMES`, jetons `ACC_TOK` : fond, cartes, textes, boutons, lignes) par date ; variantes personnelles : `accDerive` ; « Simple teinte » reste possible (`accordStyle`), et ne rien lier aussi. Emblème de l'application dans le style de l'accueil (`--acc-emb`, `accEmbFilter`), bande tricolore de la date (accueil, Espace pro), message du jour sous le nom (`accMsg`) ; **jamais sur la Carte de Titulaire** (demande du Président).
- Nouveaux effets : bulles, pluie d'or, feuilles, étoiles filantes, lumières ; second effet, taille ; rayons derrière l'emblème, aurore, fond qui respire, titre lettre par lettre / montée / éclat, mouvement du téléphone, cadre doré, grain de papier.
- Écrans personnels : « Certification obtenue » (`quand: certification`, 7 jours, parchemin, emblème et couleur de la Certification `ACC_TYPECOL`, mention sans couronnes `medaillonCouronne: aucune`, distinct de la Réception annuelle qui garde son fond unique) ; « Anniversaire de la personne » (`quand: anniversaire`, `prefs.anniversaire` « MM-JJ » dans « Mes informations », jamais l'année). `/api/me` → `lastCert` (hors Certifications anciennes reliées).
- Anniversaire de l'Institut : 29 mai (immatriculé le 29 mai 2026), `{age_ans}`.
- Tests : `test-lot-i.mjs` ; aperçus : `compare/themes-complets.mjs`, `compare/effets-apercu.mjs`, `compare/accueil-perso.mjs`, `compare/accueil-app.mjs`.

## Lot Structures 2 (2026-10-07, branche structures-certifiee-domaine, migration 0018) — prototype et application
- « Structure certifiée IPRHA » seulement si la structure détient une Certification délivrée (`certifiee`) : carte de structure, vitrine, Annuaire ; **jamais sur la Carte de Titulaire**.
- Domaine de messagerie vérifié par un code envoyé à une adresse du domaine (`/api/structures/:id/domain`, `/verify`, DELETE ; messageries grand public refusées `PUBLIC_MAIL` ; 3 codes par heure ; 5 essais ; code à usage unique, empreinte HMAC) ; membres à l'adresse du domaine signalés (`proMail`).
- Annuaire : onglets Titulaires | Structures (`R.sannuaire`) ; recherche, filtres (type, département, certifiées, Compte Référence), tris, pages de 30, côté serveur (`/api/structures/annuaire`) ; Compte Référence en tête ; logo par lien (`/api/structures/:id/logo`).
- Carte en relief (`/api/structures/carte`, une épingle par commune) : MapLibre 5.24 + maplibre-contour (jsDelivr), tuiles d'altitude libres (Mapzen/AWS), couleurs de l'Institut, courbes de niveau dorées (« lignes fines »), relief 3D ; épingles médaillon (dorée avec lauriers pour le Compte Référence). Communes situées par la Base Adresse Nationale (`services/geo.ts`, `ADRESSE_API_URL` en test, centre de la commune seulement), au démarrage pour les structures existantes.
- Carte (2026-10-07, demande du Président) : vue éloignée, une épingle par commune (la toucher zoome dessus) ; à partir du zoom 11,5, chaque structure à son **adresse officielle** (`geo.alat/alon`, `strPinS`, initiales, étoile si certifiée), vitrine au toucher ; filtres de l'Annuaire sur plusieurs lignes. Taille des épingles selon les Certifications (`strScale` : racine carrée du rapport au plus grand, de 0,8 à 1,55) ; chiffre de la commune = ses Certifications.
- Espace pro : Certification existante reliée à une personne **ou à une structure** (`/api/pro/dossiers/link` avec `structureId`).
- Tests : `test-lot-l.mjs` (106) ; écrans : `compare/str2-proto.mjs`, `compare/str2-app.mjs`.

## Lot Présidence (2026-10-07, branche presidence-dossiers, migration 0019) — prototype et application
- « Toutes les Certifications » → « Ajouter une Réalisation à certifier » (`newRealSheet`, `POST /api/pro/dossiers/new`, Présidence seulement) : titulaire existant ou **compte créé** (code d'activation par SMS et e-mail ; Conditions acceptées à l'activation, `set-password` avec `accept`, erreur `conditions`) ; demande `kind: pro` puis `openDossier` avec l'Agent choisi ; `dossiers.filed_by` : la Présidence y dépose les documents reçus (`allowedPrefix`) ; paiement hors application (espèces, chèque, virement, offerte) inscrit à l'historique ; **facture seulement si « Émettre la facture » est cochée** (`stripeRef: pro-<n°>`).
- Rapport interne téléchargé : largeur d'une feuille A4, une seule page aussi longue que le rapport (`@page` calculé à l'ouverture et à l'impression).
- Contrôle de l'écriture des scripts avant chaque mise en ligne : `node C:/Users/mrroc/iprha-test/check-syntaxe.cjs`.
- Tests : `test-presidence.mjs` (24), `test-securite.mjs` ; écrans : `compare/presidence-proto.mjs`, `compare/presidence-app.mjs`.

## Lot Notifications (2026-10-07, branche notifications) — prototype et application
- Paramètres → « Choisir mes notifications » (`R.notifprefs`) : 9 types (`NOTIF_CATS` : certifications, messages, paiements, événements, Bulletins, Réception, structures, conseils, carnets ; type technique → catégorie `CAT_OF`), e-mails des étapes importantes, personnes en sourdine ; enregistrés dans `prefs.notif`, `prefs.emails`, `prefs.muted` ; `notify()` et les envois groupés (`filterWanting` : conseils, Bulletins, événements) les respectent.
- Messagerie : « Mettre en sourdine » une personne (`notify(..., "message", auteur)`) : ses messages arrivent sans notification.
- Jours d'événement (`services/evenements.ts`, toutes les 30 min, dès 9 h à Paris, une fois par an) : Nouvel an, créativité, propriété intellectuelle, Pâques, 14 juillet, 11 Novembre, Noël, anniversaire de l'Institut (si sa variante est active) ; « Notification à tous ce jour-là » (`notifier`) dans l'éditeur de l'écran d'accueil.
- Anniversaire de la personne : vœux et **Compte Référence offert une semaine** (`anniversaireFete` = année) ; date modifiable **une fois par an** (la première saisie ne compte pas ; `anniversaireModifie`, erreur `anniversaire_une_fois_par_an`).
- Rapport interne téléchargé : chaque pièce est un lien `/api/files/:id?ouvrir=1` (ouverte après connexion et contrôle des droits).
- Tests : `test-notifications.mjs` (lancé avec `EVENTS_NOW` et `EVENTS_TICK_MS`, essais locaux seulement) ; écrans : `compare/notifs-check.mjs`.

## Conseils (2026-10-07, branche conseils-correctif) — prototype et application
- Plus de rubrique « Conseils » dans Contenus de l'application (elle masquait les conseils envoyés) : `content.conseils` n'existe plus (ancienne valeur ignorée par `getContent`).
- Écran Conseil (Mon Cercle) et Conseils de la structure : seulement les conseils envoyés depuis « Conseils aux titulaires ».
- Destinataires (`/api/pro/advice`) : `all` (tous les titulaires), `type:…`, `membres` (membres de l'Institut, ni archivés ni suspendus), `tous`, ou un compte (titulaire ou membre) ; jamais l'auteur. Visibilité : `adviceFor` (`routes/cercle.ts`) ; une structure reçoit ceux des types qu'elle détient. Notification touchée depuis l'Espace pro → écran Conseil de l'espace personnel (`advOpen`).
- Structures (2026-10-07, branche conseils-structures) : `structures` (toutes) et `structure:<id>` (une), **réservés au Compte Référence de la structure** (`structRef` ; erreur `structure_sans_reference`) ; liste `adviceStructs` dans `/api/pro/state` ; la notification ouvre les Conseils de la structure (`sconseils`) ; écran Conseils de la structure fermé sans Compte Référence (lien vers `sref`) ; nom de la structure dans l'écran Conseil des membres (`advStr`).
- Destinataire individuel choisi par **recherche** (`advPeople`, `#adq`) : titulaires, membres de l'Institut, structures au Compte Référence — plus de longue liste.
- Tests : `test-cercle.mjs` ; parcours : `compare/conseils-check.mjs`.

## Lot Cabinet de conseil (2026-10-07, branche cabinet-conseil, migration 0020) — prototype et application
- Une structure **vérifiée** mandate l'IPRHA comme cabinet de conseil (usage de l'IA, image qui en découle) : espace de la structure → « Cabinet de conseil IPRHA » (**administrateurs seulement**, budget confidentiel) → « Mandater l'IPRHA » (`R.scabinetnew`) : besoins cochés (`THEMES`), description, objectifs, **budget fixé par la structure** (€ HT, mission ou par mois), échéance, rendez-vous **visio et/ou présentiel**, adresse.
- Tables `mandats` (référence `MC{année}-{3 chiffres}`, statuts nouveau · en_etude · accepte · refuse · termine · annule) et `mandat_rdv` (demande · confirme · refuse · annule · effectue) ; `routes/cabinet.ts`.
- Institut : droit **« cabinet »** (Agents et accréditations) → Espace pro « Cabinet de conseil » (`pCabinet`, filtres, recherche) : conseiller désigné, décision (étapes contrôlées ; refus avec réponse obligatoire), réponse lue par la structure, rendez-vous confirmés (lien de visio ou adresse) ou fixés par l'Institut. Notifications : Présidence et droit « cabinet » (ou le conseiller désigné) ; administrateurs de la structure (lien `scabinet`).
- Pas encore de paiement en ligne de la mission (proposition de l'Institut dans sa réponse). Le conseil est donné par des personnes, jamais par une IA.
- Tests : `test-cabinet.mjs` (45) ; parcours : `compare/cabinet-check.mjs` ; `compare/reset-sms.cjs` remet à zéro les SMS de la base d'aperçu.

## Lot Compte Référence (2026-10-07, branche compte-reference, migration 0021) — prototype et application
- **Statistiques de la vitrine** : icône à droite de la photo sur **sa propre** vitrine (`.vstat` → `R.vstats`) et à droite du logo sur la vitrine de la structure (administrateurs → `R.sstats`) ; `GET /api/cercle/stats`, `GET /api/structures/:id/stats` : consultations, personnes, 30 jours, 12 semaines (`viewStats`), crédits offerts ; sans Compte Référence : seulement le nombre de personnes (écran réservé). Cache par compte (`statLoad("me:"+cid())`).
- **1 crédit offert pour 10 achetés d'un même type** pendant le Compte Référence (personne ou structure), automatique (`services/bonus.ts`, `bonusOnPurchase` appelé à chaque achat payé : paiement en une fois, en 3 fois et 1re échéance du 10 fois) ; jamais les codes de crédit ni les crédits restitués ; table `credit_bonus` (`owner` = `u:<id>` ou `s:<id>`, `bought`, `granted`) ; notification.
- **Annuaire des titulaires** : Compte Référence en tête (serveur et écran), signalé ; avantages mis à jour (écran Compte Référence, achat de crédits, Compte Référence de la structure).
- Tests : `test-reference.mjs` (25, fausses clés Stripe) ; parcours : `compare/reference-check.mjs`.

## Partage d'une Certification (2026-10-07, branche partage-certification)
- Lien court `/c/<numéro>` (redirige vers la fiche publique `/?c=<numéro>`), utilisé par « Partager ma Certification » et le QR du visuel.
- Aperçu des liens (Open Graph, `src/static.ts`) : type, titre, numéro, titulaire (sauf anonymat), date de délivrance ; textes échappés ; aperçu général de l'application sinon. Le prototype (hors ligne) n'a pas de lien réel.
- Tests : `test-partage.mjs`.

## Lot Carnets améliorés (2026-10-07, branche carnets-ameliores, migration 0022) — prototype et application
- **Empreinte SHA-256** de chaque pièce calculée par le serveur après l'envoi (`hashObject` dans `services/storage.ts`, `fingerprint` dans `routes/files.ts`, colonne `pieces.sha256`) ; **heure du dépôt** (serveur) affichée « Déposé le … à … h … » (`kWhen`, `kFp`).
- **Frise** chronologique (`kFrise`, bascule Étapes/Frise), **rappel** choisi par carnet : 3, 7, 10 (défaut), 14 jours ou jamais (`carnets.remind_days`, `POST /api/carnets/:id/rappel`, `services/deadlines.ts`, rappel ensuite au plus tous les 7 jours).
- **Filmer** (vidéo dans l'application), **note vocale** (MediaRecorder, sinon dictaphone du téléphone), **export PDF** (document imprimable : heures et empreintes complètes, `kPdf`).
- **Hors ligne** (application) : pièces conservées sur l'appareil (IndexedDB `iprha-carnets`, `KDB`), même application fermée, envoyées au retour du réseau (`kpFlush`, au démarrage aussi).
- Tests : `test-carnets.mjs` ; parcours : `compare/carnets-check.mjs` (micro simulé).

## Lot Parrainage (2026-10-07, branche parrainage, migration 0023) — prototype et application
- Mon Cercle → « Parrainage » (`R.parrainage`, `GET /api/parrainage`) : code personnel `P` + 7 caractères (`users.referral_code`, créé à la demande), lien `APP_URL/?p=<code>` (ouvre l'inscription avec le code prérempli ; cookie `iprha_p` pour la connexion avec Google), QR, paliers, filleuls (prénom et initiale).
- **Filleul validé dès sa première facture réelle** (hors paiement d'essai ; choix par défaut, à confirmer par le Président) : `checkParrainage` appelé par `createInvoice`. Paliers (`referral_rewards`, une fois chacun) : **10** → Compte Référence +2 ans ; **25** → 1 crédit d'Argile ; **225** → 1 crédit Spécial.
- Un abonnement Compte Référence réglé ne raccourcit jamais une période offerte (`greatest(...)` dans le webhook, personne et structure).
- Tests : `test-parrainage.mjs` (jusqu'à 225 filleuls) ; parcours : `compare/parrainage-check.mjs`.

## Réalisation du mois (2026-10-07, branche realisation-du-mois) — prototype et application
- Bloc de Bulletin « Réalisation du mois » (ancien « Réalisation à la une ») : numéro de Certification → « Remplir depuis la Certification » (fiche publique `/api/public/verify`, anonymat respecté), lien vers la Certification (`/c/<numéro>`), vidéo YouTube intégrée (`realVid`, champ `yt`).
- À la parution, le titulaire est prévenu (`announce`, notification « conseil »).
- Tests : `test-realisation.mjs` ; parcours : `compare/realisation-check.mjs`.

## Messagerie enrichie (2026-10-07, branche messagerie-enrichie, migration 0024) — prototype et application
- Bouton « + » de la conversation (`msgAttach`) : **pièce jointe** (`pieces.conversation_id`, envoi réservé aux membres, lecture aussi), **cartes** (`chat_messages.card`, instantané contrôlé par le serveur `cardOf`) : sa Carte de Titulaire (ou celle d'une personne dont on voit la vitrine), une Certification délivrée (anonymat respecté), une structure vérifiée (Annuaire ou membre), un de ses Carnets de création (partagé en lecture seule avec la conversation). Toucher une carte l'ouvre (`msgBind`).
- **« Vu »** sous son dernier message lu (`reads` : dernière lecture de chaque membre).
- Tests : `test-messagerie.mjs` ; parcours : `compare/messagerie-check.mjs`.

## Carnets collaboratifs et discussions de groupe (2026-10-07, branche carnets-collaboratifs, migration 0025) — prototype et application
- Partage du carnet : **lecture seule** ou **contributeur** (`carnets.contributors`, `POST /api/carnets/:id/share` avec `role`) ; le contributeur dépose des pièces (« déposé par … ») et retire seulement les siennes ; étapes, partage, demande et suppression restent à l'auteur ; l'auteur est prévenu de chaque dépôt.
- **Au-delà de 3 personnes** (auteur et contributeurs), discussion de groupe créée et tenue à jour (`syncCarnetGroup` : arrivées, départs, titre « Carnet « … » ») ; `conversations.title` / `carnet_id` ; les messages directs restent à deux (`convBetween` ignore les groupes).
- Tests : `test-carnets-collab.mjs` ; parcours : `compare/collab-check.mjs`.

## Équipes et carnets des structures (2026-10-07, branche structures-equipes, migration 0026) — prototype et application
- Espace de la structure → « Équipes et carnets » (`R.sequipes`, **administrateurs**, **Compte Référence de la structure**, erreur `structure_sans_reference`) : onglets Équipes (`structure_teams` : nom, membres actifs), Carnets (carnets de la structure `carnets.structure_id`, équipes confiées `team_ids`), Statistiques (pièces, 30 jours, 12 semaines, par équipe, par membre).
- Membres des équipes confiées = **contributeurs** du carnet (`syncStructCarnet`, notification « Votre équipe complète le Carnet … ») ; discussion de groupe au-delà de 3 personnes ; mise à jour à chaque changement d'équipe, suppression d'équipe et départ d'un membre (`resyncStructure`). `routes/equipes.ts`.
- Tests : `test-equipes.mjs` ; parcours : `compare/equipes-check.mjs`.

## Espace professionnel à grande échelle (2026-10-07, branche espace-pro-echelle) — prototype et application
- **Recherche globale** dans le menu (`#gsf` → `pRecherche`, `GET /api/pro/search`, au moins 2 caractères) : Certifications visibles (`canSeeDossier`), demandes (droit dem.voir), titulaires, structures (Présidence), mandats (droit cabinet) ; un résultat ouvre l'écran concerné.
- **Aperçu titulaire** : recherche et pages **côté serveur** (`GET /api/pro/titulaires`, 30 par page, nom, e-mail, profession ; `asPreview`).
- **Pages de 50** (`pageOf`, `pagerHTML`) : Toutes / Mes Certifications, Demandes (avec recherche), Titulaires, Structures (avec recherche).
- Reste à faire pour des volumes très importants : `/api/pro/state` charge encore tout (titulaires, Certifications) ; les listes pourront passer une à une à des pages côté serveur.
- Tests : `test-recherche.mjs` ; parcours : `compare/echelle-check.mjs`.

## Revue des accréditations (2026-10-07, branche revue-accreditations) — prototype et application
- Droits : chaque fonction serveur a son droit à l'écran, sauf la préparation par l'IA (`dem.ia`, `cert.ia`), désactivée pour l'ouverture ; libellés mis à jour (`conseils` : titulaires, membres, structures ; `contenus` : tarifs, textes, écran d'accueil, vidéos ; `cabinet` ajouté avec son lot). Vérification des structures et codes de crédit : Présidence seulement (choix d'origine).
- Statistiques (onglet des membres) : groupe « Nouveautés d'octobre » (`membres.octobre` : mandats, parrainage, crédits offerts, carnets collaboratifs, groupes, équipes, pièces jointes, cartes, empreintes, conseils).
- Tests : `test-stats-octobre.mjs` ; parcours : `compare/stats-oct-check.mjs`.

## Retours du Président (2026-10-07, soir, branche retours-vitrine) — prototype et application
- Vitrine : **grand bouton Carte de Titulaire** en premier (`vitCardBtn` → `carte`, ou `tcarte` pour une autre personne : même présentation `tcardHTML`, code de contact seulement pour soi et pour qui peut déjà écrire), puis réalisations certifiées, **parcours** (`vitParcours`), **partage du profil** (`vitShare`, lien `?v=<id>` ouvert après connexion, `vitGoPending`). **Médailles retirées de la vitrine** (elles restent sur la Carte de Titulaire, qui n'est pas modifiée).
- Statistiques de la vitrine : crédits offerts en **barre de 10 cases** par type (`.bprog`).
- Vitrine de la structure : logo de nouveau centré (`.s-vit>.vph`).
- Espace de la structure : « Conseils » → choix Conseils / Cabinet (`R.sconseilsh`, administrateurs) ; crédits accessibles depuis les Certifications de la structure ; factures dans les Informations.
- Sceau numérique : **refusé** par le Président (les emblèmes des Certifications et la fiche publique suffisent). Règle du parrainage confirmée.
- Tests : `test-vitrine.mjs` ; parcours : `compare/retours-vitrine-check.mjs`.

## Messagerie, retours du Président (2026-10-07, soir, branche messagerie-retours) — prototype et application
- Carte de Titulaire envoyée = **la vraie** (`msgTCard` : emblème, nom, bande tricolore, QR code et code de contact), **seulement la sienne** (serveur : `cardOf` → `code: contactCode`, erreur `carte_impossible` sinon) ; la toucher ouvre sa Carte (`carte`) ou, pour le correspondant, celle de l'expéditeur (`tcarte`).
- Certification envoyée = **le visuel de « Partager ma Certification » tel quel** (`certCanvas` / `certBlob`, partagés avec `shareCert`) : pièce jointe PNG + carte `certification` pour le lien « Vérifier la Certification » ; plus d'envoi par saisie d'un numéro.
- **Messages vocaux** : bouton micro du champ de saisie et « + » (`msgVoice`, enregistreur `kVoice` partagé avec les carnets) ; pièce « Message vocal.webm/m4a » avec sa durée (`durationS`, `piece.d`) ; écoute dans la bulle (`msgMedia`, `MSG_IO.url`, adresse valable 5 min) ; notification « message vocal ».
- Tests : `test-messagerie.mjs` ; parcours : `compare/messagerie-check.mjs` (prototype et application, micro simulé).

## Espace professionnel épuré (2026-10-07, soir, branche pro-epure) — prototype et application
- Barre de gauche : une seule rubrique **« Conseils »** (`conseilsh`, `pConseilsH`) qui mène au choix entre **Conseils aux titulaires** (droit `conseils`) et **Cabinet de conseil** (droit `cabinet`) ; accréditations indépendantes (l'un, l'autre ou les deux ; libellés « Conseils · … ») ; sans les deux, pas de rubrique.
- **Réexamens Aléatoires** retirés de la barre : carte sous « Ajouter une Réalisation » dans Toutes les Certifications (`reexCard`), ou dans Mes Certifications pour un Agent réexaminateur sans « Toutes les Certifications » ; même page (`pReex`).
- Vues cachées autorisées par droit (`PV_HID`), rubrique parente surlignée (`pvParent`), bouton de retour (`pvBack`, `data-pvb` lié par `pm`).
- Parcours : `compare/pro-epure-check.mjs`.

## Statistiques en graphiques (2026-10-07, soir, branche stats-graphiques) — prototype et application
- Graphiques dessinés par l'application (SVG, sans bibliothèque) : `chDonut`, `chBars`, `chCols`, `chRing`, `chFlow` ; couleurs de l'Institut et des types (`ACC_TYPECOL`), or foncé `#B8954A`.
- Tableau de bord : **circuit des Certifications** (en cours d'analyse → à valider → Rapport à rédiger → délivrées, `statsCircuit`), Certifications par type (anneau), activité des 12 dernières semaines (ouvertes / délivrées), délai moyen par type en barres, chiffre d'affaires avec total et moyenne (mois en cours en or), charge des Agents inchangée.
- Membres (`statsMem`, chaque version garde son calcul) : chiffres clés, trois anneaux (certifiés, Annuaire, notifications), types en barres, langues en anneau, grades en colonnes, activité des titulaires ; rubriques détaillées (structures, rendez-vous, accueil, nouveautés d'octobre) conservées.
- Sous-parties détaillées (demande du Président) : chacune a son graphique une fois ouverte (`statsNouveautes0`, `statsOctobre`) : vérification des structures (anneau), membres (barres), Certifications et crédits des structures, Annuaire et Compte Référence (jauges), types de structures ; rendez-vous du demandé au compte rendu et leur objet ; comptes et appareils ; variantes d'accueil et vidéos (jauges) ; nouveautés d'octobre en sous-parties dépliables (Cabinet de conseil, Parrainage, Travail à plusieurs, Messagerie et pièces, Compte Référence et conseils), chacune avec son graphique.
- Parcours : `compare/stats-graphiques-check.mjs`.

## Cabinet de conseil : devis et règlement en ligne (2026-10-07, soir, branche cabinet-devis, migration 0027) — prototype et application
- L'Institut (droit `cabinet`) établit un **devis** sur un mandat ouvert : montant HT, objet de la mission, validité (30 jours proposés) ; numérotation **continue des devis** (`D{année}IPRHA{6 chiffres}`, `nextSeq("devis")`) ; remplaçable tant qu'il n'est pas réglé ; mandat « Reçu » → « À l'étude » ; administrateurs prévenus (`POST /api/pro/mandats/:id/devis`, colonne `mandats.devis`).
- La structure (administrateurs seulement) voit le devis (`mDevis`) et le **règle par carte bancaire** dans l'application (`POST /api/structures/:id/mandats/:mid/devis/payer` → Stripe Checkout, carte seulement ; erreurs `deja_regle`, `devis_expire`).
- Webhook (`purpose: mandat`, `mandatPaid`) : **facture au nom de la structure** (TVA 20 %), devis marqué réglé avec la facture, mandat accepté, structure et équipe du Cabinet prévenues ; sans double facture si Stripe renvoie l'événement.
- Tests : `test-cabinet-devis.mjs` (avec la fausse clé Stripe) ; parcours : `compare/cabinet-devis-check.mjs`.

## Double authentification au choix (2026-10-07, branche double-auth-parametres, migration 0028) — prototype et application
- Demande du Président pour la publication sur Google Play (les vérificateurs doivent pouvoir se connecter avec un compte de démonstration) : `users.two_factor` (comptes existants : activée ; nouveaux : désactivée) ; `needsTwoFactor` = membre de l'Institut **ou** réglage activé (connexion par mot de passe et connexion Google).
- Paramètres → Sécurité : interrupteur pour les titulaires (`tfaBind`, `TFA_IO`), activation et désactivation confirmées par un **code SMS** (`POST /api/me/2fa/code`, `POST /api/me/2fa`), notification à chaque changement ; « Appareil reconnu » seulement si elle est active ; membres : « obligatoire pour les membres de l'Institut » (erreur `double_auth_obligatoire`). L'inscription vérifie toujours le numéro par SMS.
- Google Play (décisions du Président, 2026-10-07) : **aucun changement des paiements** (Stripe pour tout, abonnement compris, risque signalé), pas d'App Store.
- Liaison Android (branche liaison-android) : `/.well-known/assetlinks.json` (paquet `ANDROID_PACKAGE`, par défaut `fr.iprha.app` ; empreintes SHA-256 publiques `ANDROID_CERT_SHA256` copiées depuis la console Google Play → Protégé avec Play → Signature d'application (page `…/keymanagement`) ; lues telles qu'elles ont été collées : virgules, retours à la ligne, guillemets, « SHA256: », avec ou sans deux-points (`androidPrints`, nombre reconnu inscrit au journal au démarrage, branche liaison-android-tolerante) ; sans empreinte : 404) ; l'application Android (Trusted Web Activity) s'ouvre alors en plein écran. Test : `test-liaison-android.mjs`.
- Tests : `test-double-auth.mjs` (21) ; parcours : `compare/double-auth-check.mjs`.

## Correctif Carte de Titulaire des comptes de l'Institut (2026-10-07, branche correctif-carte-membres)
- La Présidence, les Agents et l'équipe envoient aussi leur propre Carte de Titulaire dans la Messagerie (`cardOf` : seulement la sienne, quel que soit le rôle) ; la carte ouverte depuis une conversation montre le code de contact (`inConv`), sans donner le droit d'écrire de soi-même (`canWrite` inchangé). Test : `test-messagerie.mjs`.

## Outils de lancement (2026-10-08, branche lancement-badge-fondateur, migration 0029) — prototype et application
- **Badge « Réalisation certifiée IPRHA »** pour les sites web : `GET /badge/<numéro>.svg` (public, Certification délivrée, type et numéro, **jamais le nom**, cache 1 jour) ; dans la fiche d'une Certification délivrée, « Badge pour un site web » (`badgeSheet` : aperçu et code HTML à copier, lien vers `/c/<numéro>`).
- **Médaille « Membre fondateur »** : les **100 premiers titulaires certifiés** (première Certification personnelle délivrée, Certifications reliées comprises ; structures et membres de l'Institut exclus), attribuée automatiquement au démarrage, à chaque délivrance et à chaque Certification reliée (`services/fondateurs.ts`, `medals.code = fondateur`, image `fondateur-image.ts`), notification ; jamais au-delà de 100 ; reste modifiable dans Médailles.
- Tests : `test-lancement.mjs` ; parcours : `compare/lancement-check.mjs`.

## Abonnement Google Play (2026-10-08, branche abonnement-google-play, migration 0030) — application Android
- Demande du Président : dans l'application Android (Google Play), le **Compte Référence** (personnel et structure) se paie **par Google Play** ; les **Certifications restent réglées par Stripe** ; dans un navigateur, rien ne change (Stripe pour tout). Absent du prototype (Google Play n'existe que dans l'application Android).
- Écran (`PLAY`, `playRefBind`) : Digital Goods API (`getDigitalGoodsService("https://play.google.com/billing")`) pour le prix, Payment Request pour l'achat ; achats existants relus une fois par session (`PLAY.restoreOnce`) ; abonnement Google Play actif → « Gérer l'abonnement sur Google Play » (lien vers les abonnements Google Play) au lieu de « Résilier ».
- Serveur (`services/googleplay.ts`, `routes/googleplay.ts`, table `play_subscriptions`) : `POST /api/play/verify` vérifie le jeton auprès de Google (API Google Play Developer, `subscriptionsv2`), le **confirme** (`:acknowledge`, sinon remboursé par Google au bout de 3 jours), le relie au compte ou à la structure (administrateur, structure vérifiée), accorde le Compte Référence jusqu'à la fin de la période payée (jamais plus court qu'une période offerte) ; paiement en attente : rien n'est accordé ; relecture toutes les 6 h (`PLAY_REFRESH_MS`) et notifications en temps réel `POST /api/play/rtdn?token=GOOGLE_PLAY_RTDN_TOKEN` (Pub/Sub) ; résiliation Stripe refusée pour un abonnement Google Play (`abonnement_google_play`). Pas de facture de l'Institut pour ces achats (Google les encaisse et délivre le reçu).
- Réglages : produits `GOOGLE_PLAY_PRODUCT` (`compte_reference`) et `GOOGLE_PLAY_PRODUCT_STRUCTURE` (`compte_reference_structure`), compte de service `GOOGLE_PLAY_SA_EMAIL` / `GOOGLE_PLAY_SA_KEY` (à défaut celui des Registres), `GOOGLE_PLAY_RTDN_TOKEN` ; `/api/config` → `play`.
- Tests : `test-google-play.mjs` (23, faux Google Play) ; parcours : `compare/google-play-check.mjs` (téléphone Android simulé).
- Page publique **`/supprimer-mon-compte`** (branche page-suppression-compte, `DELETE_PAGE` dans `src/static.ts`), exigée par Google Play (Sécurité des données) : procédure avec les libellés de l'application, données effacées (compte sans historique) ou anonymisées, données conservées (factures 10 ans, Certifications, messages et pièces sous « Anonyme »), demande par contact@iprha.fr. À garder conforme à `DELETE /api/me`. Test : `test-page-suppression.mjs`.

## Signaler et bloquer (2026-10-08, branche signaler-bloquer, migration 0031) — prototype et application
- Exigence de Google Play pour les échanges entre utilisateurs, demandée par le Président avant la publication.
- **Bloquer** (conversation à deux, vitrine) : table `blocks` ; la personne bloquée ne peut plus écrire (dans les deux sens, erreur `ecriture_impossible`), ni ouvrir de conversation ni ajouter par code de contact (`contact_impossible`), ni voir la vitrine ; les deux disparaissent l'un pour l'autre de l'Annuaire ; dans les discussions de groupe, ses messages sont masqués pour qui l'a bloquée (`masked`) et ne la préviennent plus. Messagerie → « Personnes bloquées » (`R.bloques`) pour débloquer.
- **Signaler** (conversation, vitrine) : `POST /api/cercle/reports` (motifs `REPORT_REASONS`, précisions, copie des 30 derniers messages dans `reports.snapshot`, 10 par heure), Présidence prévenue.
- **Présidence** : Espace pro → « Signalements » (`pSignalements`, badge `reportsNew`) : à traiter / traités, décision (traité ou classé, réponse), suspension ou rétablissement de la Messagerie (`users.chat_suspended`, erreur `messagerie_suspendue`, bandeau dans la conversation) ; personne signalée et auteur prévenus.
- Tests : `test-signalements.mjs` (41) ; parcours : `compare/signaler-check.mjs`.

## Invitation à noter l'application (2026-10-08, branche avis-google-play) — application Android
- Après la délivrance d'une Certification (moins de 30 jours, `/api/me` → `lastCert`), dans l'application Android seulement (`PLAY.get()`), fenêtre « Votre avis compte » (`avisPlayCheck`), formulation neutre (règles Google) ; « Donner mon avis » ouvre la fiche Google Play (`avisPlayOpen`, intent `market://`) et n'est plus proposé (`prefs.avisPlayFait`) ; « Plus tard » (`prefs.avisPlay`) : reproposé seulement à la Certification suivante. Paramètres → « Noter l'application sur Google Play » (Android seulement). Absent du prototype (comme l'abonnement Google Play).
- Tests : `test-avis-play.mjs` ; parcours : `compare/avis-check.mjs` (Android simulé).
- Fins de ligne : les sources sont en LF ; avec Python sous Windows, ouvrir les fichiers avec `newline=''`.

## Origine des inscriptions (2026-10-08, branche source-inscriptions, migration 0032) — prototype et application
- À la première visite (`srcCapture`, application) : `utm_source`/`utm_medium`/`utm_campaign` ou `src`, sinon parrainage (`?p=`), application Android (`android-app://`), site d'arrivée (`document.referrer`), sinon « direct » ; gardé 90 jours sur l'appareil (`iprha-src`), une arrivée identifiée remplace seulement « direct » ; adresse nettoyée ; cookie `iprha_src` pour la connexion avec Google.
- Inscription : `source` contrôlé par le serveur (`Source` dans `routes/auth.ts`) → `users.signup_source` ; parrainage sans autre origine → « parrainage » ; rien n'est inventé sans origine.
- Statistiques → membres : « Origine des inscriptions » (90 jours, `origines()` et `srcLabel` dans `routes/institut.ts` : Facebook et Instagram, YouTube, Site iprha.fr, Recherche Google, LinkedIn, Parrainage, Application Android, Accès direct…) et campagnes (`origCard`).
- Liens à utiliser : `https://app.iprha.fr/?utm_source=meta&utm_campaign=<nom>` (publicités), `?utm_source=youtube`, `?utm_source=site` (boutons de iprha.fr), `?utm_source=presse`, `?utm_source=linkedin`.
- Tests : `test-source-inscriptions.mjs` ; parcours : `compare/source-check.mjs`.

## Boutique iprha.fr → codes de crédit (2026-12-03, branche boutique-wix-codes, migration 0033)
- Les Crédits de Certification vendus sur iprha.fr (Wix Stores) donnent maintenant de **vrais codes de crédit** (table `credit_codes`, origine « iprha.fr · commande N° … ») ; l'ancienne automatisation Wix (codes inventés par une IA, à la commande passée) est désactivée.
- Wix : automatisation « Commande payée » → « Envoyer une requête HTTP » (POST, toutes les données) vers `/api/wix/commande-payee?cle=WIX_WEBHOOK_SECRET` (Wix n'accepte pas d'en-tête : secret dans l'adresse ou champ `cle` du corps, comparé en temps constant ; sans la variable : 503). Requête non inscrite au journal automatique (`logLevel: warn`), 30 appels par minute.
- `routes/wix.ts` ; lecture tolérante de la commande `lib/wix-commande.ts` (numéro, e-mail et nom de l'acheteur, lignes : `catalogItemId` → Argile 40312a85…, Spéciale 6398525a…, Améthyste 9d6fdb35… ; autres produits ignorés ; 50 codes au plus par ligne ; statut de paiement présent et non payé → 409 ; commande illisible → 422, structure reçue journalisée **sans aucune valeur**, Présidence prévenue) ; générateur partagé avec l'Espace pro : `lib/credit-codes.ts`.
- Une transaction : commande inscrite dans `wix_orders` (numéro unique : une commande renvoyée par Wix ne crée rien, « déjà traitée »), un code par crédit. Puis e-mail à l'acheteur (codes, « Crédits » → « J'ai un code de crédit » → « Ajouter à mon compte », lien Google Play, contact@iprha.fr) ; s'il échoue, les codes restent, l'erreur est notée (`wix_orders.email_error`) et la Présidence est prévenue de les transmettre. Présidence prévenue de chaque commande (type « wix », toujours envoyée), notification distincte « ★ Vente d'Améthyste ★ ». Journal sans e-mail, nom ni code.
- Tests : `test-wix-commande.mjs` (serveur et base PostgreSQL locale de test, 28), `test-wix-analyseur.mjs` (analyseur seul, 11).

## Boutique iprha.fr : remboursements (2026-12-03, branche boutique-wix-codes, migration 0034)
- Demande du Président : « qu'un remboursement rende inutilisable un code envoyé, et que s'il a été utilisé […] le dossier soit juste classé sans suite ». Wix : automatisations « Order Payment Status Updated » et « Order canceled » → « Envoyer une requête HTTP » vers `/api/wix/commande-remboursee?cle=WIX_WEBHOOK_SECRET` (même secret, même lecture tolérante, même journal discret). Statut « payé » ou autre : ignoré ; remboursement PARTIEL : rien n'est annulé, Présidence prévenue ; remboursement total (`FULLY_REFUNDED`) ou commande annulée (`CANCELED`) : traitement ci-dessous, une seule fois par commande (`wix_orders.refunded_at`, détail dans `refund_detail`).
- `services/wix-remboursement.ts`, pour chaque code de la commande (`wix_orders.codes`) : jamais utilisé → annulé (`credit_codes.revoked_at` / `revoked_reason` ; `/api/credits/redeem` le refuse comme un code inconnu) ; utilisé et crédit encore présent → un crédit retiré au compte ou à la structure (`credit_codes.redeemed_structure_id`, noté désormais à l'utilisation), jamais sous 0 ; crédit déjà consommé : les crédits sont des compteurs, donc classement automatique **seulement si c'est certain** (plus aucun crédit de ce type et autant de demandes actives de ce type que de crédits remboursés restants : tous ses crédits venaient de codes remboursés) → demande « refusée » ou Certification « non conforme » (mécanismes existants), motif « Classée sans suite : commande remboursée sur iprha.fr », `refusal.sansSuite`, **sans restitution de crédit ni suppression**, message de l'Agent dans le Suivi, historique, titulaire et Agent prévenus ; Certification délivrée ou inscrite aux Registres → rien n'est touché ; plusieurs demandes possibles → rien n'est touché : la Présidence décide (notification détaillée : compte, demandes et Certifications concernées).
- E-mails (`services/wix-emails.ts`) : codes (lot précédent) et information du titulaire après un remboursement, en tableaux, bleu nuit et or, bande tricolore. Espace pro → Codes de crédit : onglet « Utilisés ou annulés », mention « Annulé (remboursement) ».
- Tests : `test-wix-remboursement.mjs` (29).
- Retouches du Président sur l'e-mail des codes (2026-12-03) : un cadre par code, centré ; **emblème** de la Certification au-dessus (ceux de l'application : `EM` de `public/index.html`, convertis en PNG dans `public/email/`, servis par `GET /email/<fichier>.png`, cache 1 an ; Spécial = Diamant, Rubis et Émeraude côte à côte comme `crImg`) ; lien **« Copier le code »** vers la page publique `GET /code/<code>` (`services/wix-code-page.ts` : format strict `^(ARG|SPE|AME)-[A-Z0-9]{4}-[A-Z0-9]{2}$` sinon 404, **aucun accès à la base**, noindex, no-referrer, pas inscrite au journal ; bouton Copier avec `navigator.clipboard` et repli par sélection). Tests : `test-wix-commande.mjs` (34).

## Points en attente de décision
- Numérotation des Certifications : par type et par année (repart à 1 le 1er janvier, heure de Paris), F260007 / AM26001 (3 chiffres pour l'Améthyste) ; départs 2026 réglés par la migration 0005 ; chaque numéro est vérifié dans les Registres (Google Sheet, colonne « Numéro ») avant attribution ; si les Registres sont illisibles et REGISTRES_VERIFICATION=obligatoire, aucun numéro n'est attribué.
- Devis : numérotation propre et continue D{année}IPRHA{6 chiffres}, sans remise à zéro annuelle (premier de l'application : D2026IPRHA000202). Factures : F{année}IPRHA{6 chiffres}, première F2026IPRHA000001.
- À fournir avant d'ouvrir des Certifications en ligne : l'accès aux Registres (compte de service GOOGLE_SA_EMAIL / GOOGLE_SA_KEY recommandé, ou lien public en lecture).
- Paiement en 3 ou 10 fois : ajouté le 2026-10-06 (voir ci-dessus).
- Préparation par l'IA : désactivée pour l'ouverture.
- Connexion Google : téléphone vérifié par code SMS à la création du compte, acceptation des Conditions ; ensuite code SMS à la première connexion sur un appareil seulement si la double authentification est active.

## Règles métier à ne jamais enfreindre
- L'IA ne doit **jamais** évaluer, noter ni juger la présence d'IA : seuls les Agents analysent. L'IA peut seulement mettre en forme et préparer des dossiers.
- Chaque aspect est noté de 0 à 7,5 par demi-point ; Fondement sur 225.
- Circuit : analyse → validation par un Agent de grade supérieur → Rapport de Certification **manuscrit** sur feuille officielle, **numérisé** → envoi au titulaire → Registres (Google Sheet).
- Le titulaire ne voit jamais le contenu du rapport interne.
- Double authentification par SMS (décision du Président, 2026-10-07) : **obligatoire pour les membres de l'Institut** ; **au choix du titulaire** dans Paramètres (activée pour les comptes antérieurs, désactivée par défaut pour les nouveaux). Quand elle est active : code SMS uniquement à la première connexion sur un appareil ; 3 SMS maximum par heure et par compte.
- Interface en français, ton institutionnel.

## Déploiement (Clever Cloud, Paris)
Le Président n'est pas développeur. Clever Cloud déploie la **racine du dépôt GitHub** `iprha-app` :
- `npm run bundle` produit `server.mjs` **à la racine** (tout le serveur en un fichier, migrations et fichiers publics inclus). Ce fichier est versionné : c'est lui que Clever Cloud lance (`npm start` → `node server.mjs`).
- Un seul `package.json` : les dépendances d'exécution suffisent à Clever Cloud ; les outils de construction sont en `devDependencies`.
- Variables : `SESSION_SECRET`, `APP_URL`, `NODE_ENV=production`, `BREVO_API_KEY`, `BREVO_SMS_SENDER=IPRHA`, `ADMIN_EMAIL`, `ADMIN_PHONE` ; PostgreSQL et Cellar lus via `POSTGRESQL_ADDON_URI` et `CELLAR_ADDON_*`. Stripe : `STRIPE_SECRET_KEY` (sk_live), `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_REFERENCE` ; Google : `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_SA_EMAIL`, `GOOGLE_SA_KEY` ; Android (Google Play) : `ANDROID_CERT_SHA256` (empreintes publiques), `ANDROID_PACKAGE` (facultatif), `GOOGLE_PLAY_SA_EMAIL`, `GOOGLE_PLAY_SA_KEY` (facultatifs), `GOOGLE_PLAY_RTDN_TOKEN` ; boutique iprha.fr : `WIX_WEBHOOK_SECRET` (au moins 24 caractères).
- Ne jamais écrire de secret dans le dépôt.

## Avant chaque mise en ligne
`npm run check` (contrôle des types + `server.mjs`), puis test local avec PostgreSQL : `node server.mjs` avec `SMS_DEV_LOG=1` (les SMS sont écrits dans le journal au lieu d'être envoyés). Toujours valider `server.mjs` avec les sources modifiées.
