/* Ankyl-Enquête, une nuit au Siège : la lanterne, les étages, les indices, le vote. */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], el = (t, c, p) => { const e = document.createElement(t); if (c) e.className = c; if (p) p.append(e); return e; };
  const borne = (v, a, b) => Math.max(a, Math.min(b, v)), mele = (a, b, k) => a + (b - a) * k, doux = (k) => k * k * (3 - 2 * k);
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches, doigt = matchMedia('(hover: none)').matches, racine = document.documentElement;
  const garde = { lire(k, d) { try { const v = localStorage.getItem('ankyl-site.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, ecrire(k, v) { try { localStorage.setItem('ankyl-site.' + k, JSON.stringify(v)); } catch (e) { /* sans mémoire, tout marche quand même */ } } };
  const svg = (s) => `url("data:image/svg+xml,${encodeURIComponent(s)}")`;
  racine.style.setProperty('--patte', svg('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60"><defs><filter id="b" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="2.4"/></filter></defs><g id="p" fill="#ffb64a" filter="url(#b)"><ellipse cx="30" cy="37" rx="12.5" ry="11"/><ellipse cx="15" cy="21" rx="5.4" ry="7" transform="rotate(-24 15 21)"/><ellipse cx="30" cy="15.5" rx="5.6" ry="7.6"/><ellipse cx="45" cy="21" rx="5.4" ry="7" transform="rotate(24 45 21)"/></g><g fill="#fff0c2"><ellipse cx="30" cy="37" rx="11.5" ry="10"/><ellipse cx="15" cy="21" rx="4.6" ry="6.2" transform="rotate(-24 15 21)"/><ellipse cx="30" cy="15.5" rx="4.8" ry="6.8"/><ellipse cx="45" cy="21" rx="4.6" ry="6.2" transform="rotate(24 45 21)"/></g></svg>'));
  { let g = ''; for (let i = 0; i < 46; i++) { const r = 0.9 + ((i * 37) % 10) / 4.6; g += `<circle cx="${(i * 97.3) % 420}" cy="${(i * 173.9) % 420}" r="${r.toFixed(1)}" opacity="${(0.5 + ((i * 13) % 10) / 20).toFixed(2)}"/>`; } racine.style.setProperty('--f', svg(`<svg xmlns="http://www.w3.org/2000/svg" width="420" height="420" fill="#fff">${g}</svg>`)); }
  { let g = '', s = 7; const al = () => (s = (s * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832 + al() * 0.2, d = 118 + al() * 120, r = 9 + al() * 26; g += `<circle cx="${250 + Math.cos(a) * d}" cy="${250 + Math.sin(a) * d}" r="${r}"/><path d="M250 250L${250 + Math.cos(a - 0.09) * d} ${250 + Math.sin(a - 0.09) * d}L${250 + Math.cos(a + 0.09) * d} ${250 + Math.sin(a + 0.09) * d}Z"/>`; } racine.style.setProperty('--splat', svg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500"><g fill="#9fb4ee" transform="translate(7 11)">${g}<circle cx="250" cy="250" r="138"/></g><g fill="#f7faff">${g}<circle cx="250" cy="250" r="136"/></g><ellipse cx="214" cy="204" rx="62" ry="40" fill="#fff"/><path d="M160 300q80 60 176 4" stroke="#cdd9fb" stroke-width="15" fill="none" stroke-linecap="round"/></svg>`)); }

  // ---------------------------------------------------------------- les textes
  const SALLES = [
    ['coffre', 'Le Coffre', 2.4, 78.4, 10.1, 18.9, ['Ranger les certifications', 'Vérifier les sceaux']],
    ['securite', 'La Sécurité', 87.5, 78.4, 10.1, 18.9, null, 'D’ici, on voit toutes les caméras du Siège.'],
    ['bureau_president', 'Le bureau du président', 41.9, 2.7, 16.2, 15.5, ['Classer son courrier', 'Ranger sa bibliothèque']],
    ['receptions', 'La salle des réceptions', 2.4, 19.1, 95.2, 22.4, ['Remonter la pendule', 'Préparer le plan de table', 'Dresser les tables', 'Allumer les lustres']],
    ['formation', 'La formation', 2.4, 42.2, 22.4, 17.6, null, 'Ankylo y apprend le métier aux nouveaux.'],
    ['serveurs', 'La salle des serveurs', 2.4, 60.3, 22.4, 17.4, ['Redémarrer le serveur', 'Imprimer le rapport', 'Faire signer un rapport']],
    ['conservation', 'La conservation', 75.2, 42.2, 22.4, 17.6, ['Régler la température d’une vitrine', 'Remplir l’humidificateur']],
    ['examen', 'L’examen des réalisations', 75.2, 60.3, 22.4, 17.4, ['Certifier une réalisation humaine', 'La numériser, puis l’envoyer']],
    ['archives', 'Les archives', 13.8, 78.4, 17.5, 18.9, ['Retrouver un dossier avec son code', 'Sortir une fiche, puis la ranger']],
    ['accueil', 'L’accueil', 32.7, 78.4, 34.6, 18.9, ['Enregistrer un dépôt', 'Étiqueter les caisses', 'Porter un dépôt au coffre']],
    ['conseils', 'La salle des conseils', 68.6, 78.4, 17.5, 18.9, ['Préparer les dossiers', 'Régler les micros'], 'Sa cloche de bronze réunit tout le monde.'],
    ['cour', 'La cour d’honneur', 26.1, 42.2, 47.8, 35.4, null, 'Il faut la traverser pour aller partout. Reste avec quelqu’un.']];
  const GARES = [['Plateforme', 5.67], ['Sécurité', 16], ['Bagages', 26.57], ['Galerie des œuvres', 35.2], ['Voiture-salon', 45.6], ['Laboratoire', 56], ['Serveurs', 64.65], ['Archives', 74.2], ['Pilotage', 82.8]];
  const PORTES = {
    neige: { t: 'La Guerre de Neige', d: 'Ouverte jusqu’à la Saison 1, le 6 mars', i: 'g_neige', p: 'Six contre six, sur le toit du Train. La première équipe à 225 touches l’emporte.', l: ['Dix constructions pour te protéger, ou piéger l’autre équipe', 'Trois bombes, à gagner en touchant sans être touché', 'Des skins gratuits, tout en neige'] },
    galette: { t: 'La Galette des Rois', d: 'Du 6 au 15 janvier', i: 'g_galette', p: 'Chacun choisit sa part. Qui trouve la fève devient le Roi, et aux réunions, lui seul décide.', l: ['Le Roi se trompe ? Réunissez-vous près de la galette, et renversez-le', 'Des skins gratuits : ramasse les parts cachées dans le Siège'] },
    competitif: { t: 'Le Compétitif', d: 'Toute la pré-saison', i: 'g_competitif', p: 'Des parties classées, sans automates. Tu entres seul, et chaque victoire te fait monter.', l: ['Six rangs de cinq paliers, de l’Argile à l’Améthyste', 'Une carte par jour, la même pour tout le monde'] },
    tournoi: { t: 'Les tournois', d: 'Chaque samedi à 18 h, dès le 9 janvier', i: 'g_tournoi', p: 'Une heure, huit manches au plus, et c’est gratuit.', l: ['Un écusson selon ta place, et des points de saison', 'Le Grand Tournoi, dimanche 21 février à 18 h : un seul champion, la Coupe et 10 000 améthystes'] } };
  const NUMEROS = [
    { t: 'La Galette des Rois', d: '6 janvier 2027', i: 'g_galette', avenir: true, p: ['Du 6 au 15 janvier, une galette attend au Siège. Chacun choisit sa part. Qui trouve la fève devient le Roi, et aux réunions, lui seul décide qui est éliminé.', 'Le Roi se trompe ? Il suffit de se réunir près de la galette, et de le renverser.'], l: ['Dix jours pour jouer', 'Le Sacre : du 6 au 10, celui qui gagne le plus de parties choisit sa couronne', 'Des skins gratuits, à gagner avec les parts de galette cachées dans le Siège', 'Au Siège, à dix joueurs au plus'] },
    { t: 'On entre dans 2027', d: '31 décembre 2026', v: 'Version 1.0.17', i: 'g_an', p: ['Le grand décompte a sonné à minuit, sur le toit du Train. Deux cadeaux attendaient les joueurs : un le 31 décembre, un le 1er janvier.', 'Ce numéro pense aussi à ceux qui débutent. Des flèches au sol montrent le chemin, et si tu bloques, un bouton le fait pour toi.'], l: ['Un tutoriel plus simple', 'Le décompte de chaque pays, heure après heure', 'Guerre de Neige : un écran de fin avec podium et médailles', 'Une image de ta partie à partager', 'Une bombe de chaque sorte par vie', 'Sur ordinateur, les hantises autour du bouton HANTER'] },
    { t: 'La Guerre de Neige est ouverte', d: '28 décembre 2026', v: 'Versions 1.0.15 et 1.0.16', i: 'g_neige', p: ['Six contre six, sur le toit du Train de l’Exposition. La première équipe à 225 touches l’emporte.', 'Dix touches sans être touché, et tes boules explosent. À vingt-cinq, c’est la nucléaire.'], l: ['Dix constructions et trois bombes', 'Ton groupe part ensemble, dans la même équipe', 'Un salon dans la neige', 'Touché ? Tu deviens bonhomme de neige, glaçon ou glace verte', 'Des skins gratuits à gagner', 'Les boutons à gauche, pour les gauchers'] },
    { t: 'Éliminé ? Hante la partie !', d: '26 décembre 2026', v: 'Version 1.0.10', i: 'g_prive', p: ['Avant, un joueur éliminé attendait la fin. Maintenant, il revient en fantôme : une lanterne bleue, une cloche qui sonne seule, des empreintes que personne n’a faites.', 'En partie privée, tu écris tes règles : près de cinquante réglages, Cache-cache, Nuit hantée, et jusqu’à trois Gorgognes.'], l: ['Le jour se lève et la nuit tombe sur les deux cartes', 'Des tâches à faire directement sur la carte', 'L’Arbre de la Pré-saison : dix objets, dont la Locomotive', 'La manette et le clavier, sur ordinateur', 'La tablette de la Gorgogne refaite', 'Tournoi : une salle, trois manches'] },
    { t: 'Ankyl-Enquête est sorti !', d: 'décembre 2026', v: 'Les débuts', i: 'n_sortie_google_play', p: ['Une Gorgogne se cache parmi les ankylos de l’Institut. Fais tes tâches, signale les statues, réunis les enquêteurs, et vote.', 'Le jeu est gratuit sur Android, iPhone, iPad, Windows et Mac.'], l: ['Le Siège de l’IPRHA, la première carte', 'Le Train de l’Exposition, la deuxième', 'La formation avec Ankylo, pour apprendre en jouant', 'La voix de proximité : tu n’entends que ceux qui sont près de toi', 'L’onde pétrifiante de la Gorgogne'] }];
  const PROMESSES = [
    { b: '225, pas un de plus', s: 'L’Originel', x: 7.9, y: 30.7, p: ['L’Originel existe en 225 exemplaires. Chacun porte son numéro.', 'Nous n’en ferons jamais un de plus.'], q: 'Chaque skin numéroté sur 225, pour les 225 premiers joueurs du jeu ou d’une plateforme, est unique : ton numéro n’existe qu’une fois.' },
    { b: 'Unique veut dire unique', s: 'Un seul au monde', x: 40.3, y: 30.7, p: ['Quand nous écrivons « unique au monde », un seul joueur a ce skin.', 'Nous ne le referons pas, même sous un autre nom.'] },
    { b: 'Gratuit, et juste', s: 'À armes égales', x: 73.2, y: 30.7, p: ['Le jeu est gratuit, sur tous les appareils.', 'Ce qui s’achète change ton allure, jamais tes chances.'] },
    { b: 'Un jeu qui bouge', s: 'Des mises à jour très régulières', x: 7.9, y: 50.1, p: ['Des modes, des tenues, des corrections : le jeu change très régulièrement.', 'Chaque nouveauté est racontée ici, dans la Gazette.'] },
    { b: 'Ton avis est lu', s: 'Chaque message', x: 40.3, y: 50.1, p: ['Dans le jeu, ouvre Réglages, puis « Ton avis ».', 'Jusqu’à la Saison 1, chaque message est lu par notre équipe.'] },
    { b: 'Ton micro, ta décision', s: 'Jamais sans ton accord', x: 73.2, y: 50.1, p: ['Le micro ne s’ouvre que si tu l’autorises. Ta voix va aux joueurs proches de toi.', 'Elle n’est ni enregistrée, ni conservée.'] }];
  const SUSPECTS = [['parrain', 'Le Parrain', 'a', 'Il déblayait la neige de la cour : ses pattes étaient trempées. Les traces, elles, sont sèches.'], ['gardien', 'Le Gardien de nuit', 'b', 'À 22 h 40, une caméra l’a filmé : il fermait le Coffre.'], ['archeologue', 'L’Archéologue', null, ''], ['cambrioleur', 'Le Cambrioleur', 'b', 'À 22 h 40, une caméra l’a filmé dans la salle des serveurs. Ce qu’il y faisait est une autre histoire.'], ['gentleman', 'Le Gentleman', 'c', 'À 22 h 40, il faisait composter son billet dans la voiture-salon du Train.']];

  // ---------------------------------------------------------------- les sons, éteints au départ
  let sonne = false, fond = null; const BAC = {};
  const son = (n, v = 0.6) => { if (!sonne) return; try { const a = (BAC[n] || (BAC[n] = new Audio('ae/sons/' + n + '.mp3'))).cloneNode(); a.volume = v; a.play().catch(() => {}); } catch (e) { /* sans son */ } };
  $('#son').addEventListener('click', () => { sonne = !sonne; const b = $('#son'); b.setAttribute('aria-pressed', sonne); b.setAttribute('aria-label', sonne ? 'Couper le son' : 'Allumer le son'); $('.on', b).style.display = sonne ? '' : 'none'; $('.off', b).style.display = sonne ? 'none' : ''; if (sonne) { if (!fond) { fond = new Audio('ae/sons/nuit.mp3'); fond.loop = true; } fond.volume = 0.3; fond.play().catch(() => {}); son('laiton', 0.7); } else if (fond) fond.pause(); });

  // ---------------------------------------------------------------- où l'on joue
  const ua = navigator.userAgent, APP = /android/i.test(ua) ? 'android' : /iphone|ipad|ipod/i.test(ua) || (/macintosh/i.test(ua) && navigator.maxTouchPoints > 1) ? 'iphone' : 'ordi';
  { const a = $(`.ou a[data-app="${APP}"]`); a.classList.add('ici'); $$('[data-jouer]').forEach((x) => { x.href = a.href; x.target = '_blank'; x.rel = 'noopener'; }); }

  // ---------------------------------------------------------------- les étages et l'ascenseur
  const E = $$('.etage').map((s) => ({ s, id: s.id, nom: s.dataset.nom, nuit: +s.dataset.nuit, aide: s.dataset.aide, lum: $$('.lum', s).map((e) => ({ e, r: +e.dataset.r, f: +e.dataset.f, v: e.dataset.v, h: Math.random() * 99, toile: e.closest('.toile') })) }));
  let L = innerWidth, H = innerHeight, Y = scrollY, ici = -1;
  const mesurer = () => { L = innerWidth; H = innerHeight; for (const e of E) { const r = e.s.getBoundingClientRect(); e.haut = r.top + scrollY; e.h = r.height; } const n = $('#nuit').getBoundingClientRect(); N.width = Math.ceil(n.width / K); N.height = Math.ceil(n.height / K); if (doigt) reposer(); };
  const aller = (id) => { const e = E.find((x) => x.id === id); if (!e) return; const marge = e.id === 'toit' ? 0 : e.id === 'quai' ? e.haut + H * 0.25 : e.id === 'galerie' ? e.haut + Math.min(0, (e.h - H) * 0.5) : e.id === 'aube' ? e.haut + parseFloat(getComputedStyle($('.toile', e.s)).height) * (L < 821 && H > L ? 0.05 : 0.13) : e.haut + (e.h - H) * (H < 520 ? 0.1 : 0.5); scrollTo({ top: Math.round(marge), behavior: calme ? 'auto' : 'smooth' }); };
  const nav = $('.ascenseur'); for (const e of E) { const b = el('button', '', nav); b.type = 'button'; b.setAttribute('aria-label', e.nom); el('span', '', b).textContent = e.nom; b.onclick = () => { son('laiton'); aller(e.id); }; e.bouton = b; }
  $('#montre').onclick = () => aller('toit'); $$('[data-va]').forEach((b) => { b.onclick = () => { son('laiton'); aller(b.dataset.va); }; });

  // ---------------------------------------------------------------- la nuit : une toute petite toile, étirée ; chaque lumière y fait un trou
  const N = $('#nuit'), n = N.getContext('2d'), K = 6, halo = document.createElement('canvas'), ambre = document.createElement('canvas');
  { halo.width = halo.height = ambre.width = ambre.height = 128; const h = halo.getContext('2d'), g = h.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 1], [0.34, 0.97], [0.56, 0.74], [0.74, 0.38], [0.88, 0.11], [1, 0]].forEach(([p, a]) => g.addColorStop(p, `rgba(0,0,0,${a})`)); h.fillStyle = g; h.fillRect(0, 0, 128, 128); const m = ambre.getContext('2d'), q = m.createRadialGradient(64, 64, 0, 64, 64, 64); [[0, 0.3], [0.4, 0.17], [0.75, 0.05], [1, 0]].forEach(([p, a]) => q.addColorStop(p, `rgba(255,166,62,${a})`)); m.fillStyle = q; m.fillRect(0, 0, 128, 128); }
  const trou = (x, y, r, a) => { n.globalAlpha = a; n.drawImage(halo, (x - r) / K, (y - r) / K, 2 * r / K, 2 * r / K); };
  let sombre = E[0].nuit;
  function dessinerNuit(t) {
    const w = N.width, h = N.height; n.globalCompositeOperation = 'copy'; n.globalAlpha = 1; n.fillStyle = `rgba(9,6,18,${sombre.toFixed(3)})`; n.fillRect(0, 0, w, h); if (sombre < 0.01) return;
    n.globalCompositeOperation = 'destination-out';
    for (const e of E) { if (Y + H < e.haut || Y > e.haut + e.h) continue; for (const l of e.lum) { const b = l.e.getBoundingClientRect(), r = l.r / 100 * l.toile.offsetWidth; if (b.left + r < 0 || b.left - r > L || b.top + r < 0 || b.top - r > H) continue; const v = l.v && !calme ? 0.86 + 0.09 * Math.sin(t / 97 + l.h) + 0.05 * Math.sin(t / 41 + l.h * 3) : 1; trou(b.left, b.top, r * (0.94 + 0.06 * v), l.f * v); } }
    const R = rayon() * (1 + (calme ? 0 : 0.018 * Math.sin(t / 130) + 0.012 * Math.sin(t / 57))); trou(lampe.x, lampe.y, R, 0.985 * lampe.a); { const c = compagnon.getBoundingClientRect(); trou(c.left + c.width * 0.5, c.top + c.height * 0.5, c.width * 0.86, 0.9); }
    n.globalCompositeOperation = 'source-over'; n.globalAlpha = lampe.a * Math.min(1, sombre * 1.5); n.drawImage(ambre, (lampe.x - R) / K, (lampe.y - R) / K, 2 * R / K, 2 * R / K);
  }

  // ---------------------------------------------------------------- la lanterne : elle suit la souris ou le doigt, et se balance
  const lan = $('#lanterne'), lampe = { x: L * 0.5, y: -160, vx: 0, vy: 0, a: 0, angle: 0, va: 0 }, cible = { x: L * 0.5, y: H * 0.5 }; let reposT = 0;
  const rayon = () => (L < 700 ? L * 0.62 : borne(L * 0.17, 190, 330));
  function reposer() { const q = E[ici] && E[ici].id === 'quai'; cible.x = q ? L * 0.5 : L - 46; cible.y = q ? H * 0.54 : H - 62; }
  if (doigt) reposer();
  addEventListener('pointermove', (e) => { cible.x = e.clientX; cible.y = e.clientY + (e.pointerType === 'mouse' ? 34 : 0); if (e.pointerType !== 'mouse') { clearTimeout(reposT); reposT = setTimeout(reposer, 1700); } }, { passive: true });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'mouse') return; cible.x = e.clientX; cible.y = e.clientY; clearTimeout(reposT); reposT = setTimeout(reposer, 2600); }, { passive: true });
  addEventListener('pointercancel', () => { clearTimeout(reposT); reposT = setTimeout(reposer, 700); }, { passive: true });
  document.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { const b = e.target.getBoundingClientRect(); if (b.width > 2) { cible.x = b.left + b.width / 2; cible.y = b.top + b.height / 2; } } });
  function bougerLanterne(dt) {
    const k = calme ? 1 : 1 - Math.exp(-dt * 9.5), ax = lampe.x, ay = lampe.y; lampe.x += (cible.x - lampe.x) * k; lampe.y += (cible.y - lampe.y) * k; lampe.a += (1 - lampe.a) * Math.min(1, dt * 2.2);
    const vx = (lampe.x - ax) / Math.max(dt, 0.001); lampe.va += (-lampe.angle * 46 - lampe.va * 3.1 - (vx - lampe.vx) * 0.021 / Math.max(dt * 60, 0.4)) * dt * 9; lampe.vx = vx; lampe.va = borne(lampe.va, -9, 9); lampe.angle = borne(lampe.angle + lampe.va * dt, -0.75, 0.75);
    const l = lan.offsetWidth, q = E[ici] && E[ici].id === 'quai' && !calme; lan.style.transform = `translate3d(${(lampe.x - l / 2).toFixed(1)}px,${(lampe.y - l * 0.72).toFixed(1)}px,0) rotate(${(-lampe.angle).toFixed(3)}rad)`; lan.style.opacity = q || sombre < 0.05 ? 0 : borne(sombre * 6, 0, 1);
  }

  // ---------------------------------------------------------------- le compagnon : il descend avec toi
  const compagnon = $('#compagnon'), corps = $('button', compagnon), bulle = $('.bulle', compagnon), VUES = 25; let pas = 0, dernY = Y, immobile = 0, bulleT = 0, ditAide = {};
  const image = (k) => { corps.style.backgroundPositionX = (k / (VUES - 1) * 100).toFixed(3) + '%'; };
  function marcher(dt) { const d = Y - dernY; dernY = Y; if (Math.abs(d) > 0.4) { immobile = 0; compagnon.classList.toggle('gauche', d < 0); const vite = Math.abs(d) / Math.max(dt, 0.008) > 1500; const avant = Math.floor(pas); pas += Math.abs(d) / (vite ? 26 : 15); image((vite ? 15 : 0) + Math.floor(pas) % 10); if (Math.floor(pas) !== avant && Math.floor(pas) % 5 === 0) son(Math.floor(pas) % 10 ? 'pas1' : 'pas2', 0.2); } else { immobile += dt; if (immobile > 0.12) image(10); } }
  const dire = (x, ms = 5200) => { if (!x) return; bulle.textContent = x; bulle.classList.add('la'); clearTimeout(bulleT); bulleT = setTimeout(() => bulle.classList.remove('la'), ms); };
  const sauter = () => { compagnon.classList.remove('saut'); void compagnon.offsetWidth; compagnon.classList.add('saut'); son('joie', 0.7); };
  corps.onclick = () => { sauter(); const e = E[ici]; dire(e ? (e.id === 'vote' ? conseilVote() : e.preuve && PREUVES[e.preuve] ? 'Celui-là, on l’a déjà. On continue ?' : e.aide || 'On se retrouve dans le jeu !') : 'On descend ?'); };

  // ---------------------------------------------------------------- les fenêtres
  const fen = $('#fenetre'), corpsF = $('.corps', fen); let suiteF = null;
  function fenetre(noeud, apres) { corpsF.textContent = ''; corpsF.append(noeud); suiteF = apres || null; if (!fen.open) { fen.showModal(); document.body.classList.add('fige'); } $('.fermer', fen).focus({ preventScroll: true }); }
  const fermer = () => { if (fen.open) fen.close(); }; $('.fermer', fen).onclick = fermer; fen.addEventListener('click', (e) => { if (e.target === fen) fermer(); }); fen.addEventListener('close', () => { document.body.classList.remove('fige'); const f = suiteF; suiteF = null; if (f) f(); });
  const bouton = (x, f, c = '') => { const b = el('button', 'laiton ' + c); b.type = 'button'; b.textContent = x; b.onclick = f; return b; }, texte = (t, x, p, c) => { const e = el(t, c, p); e.textContent = x; return e; };
  const jouerLien = (c = '') => { const a = el('a', 'laiton ' + c); a.textContent = 'Jouer'; a.href = $('.ou .ici').href; a.target = '_blank'; a.rel = 'noopener'; return a; };

  // ---------------------------------------------------------------- les trois indices
  const PREUVES = garde.lire('preuves', {}), COMPTE = () => ['a', 'b', 'c'].filter((k) => PREUVES[k]).length, ORD = { a: 'Indice 1 sur 3', b: 'Indice 2 sur 3', c: 'Indice 3 sur 3' };
  E.find((e) => e.id === 'receptions').preuve = 'a'; E.find((e) => e.id === 'bureau').preuve = 'b'; E.find((e) => e.id === 'quai').preuve = 'c';
  const ETAGE = { a: 'receptions', b: 'bureau', c: 'quai' };
  function pagePreuve(k) {
    const c = el('div', 'carnet defile'); texte('div', ORD[k], c, 'timbre'); const inn = (ids) => { const g = el('div', 'innocents', c); for (const id of ids) { const S = SUSPECTS.find((x) => x[0] === id), f = el('figure', '', g), i = el('img', '', f); i.src = `ae/a_${id}.webp`; i.alt = ''; texte('i', 'Innocent', f); texte('figcaption', S[1], f); } };
    if (k === 'a') { texte('h3', 'Des traces de pattes… sèches', c); texte('p', 'Dehors, il neige depuis ce matin. Celui qui a fait ça n’est pas venu du jardin : il était déjà dans la maison.', c); inn(['parrain']); texte('p', 'Le Parrain déblayait la cour. Lui, il a les pattes trempées.', c); }
    if (k === 'b') { texte('h3', '22 h 40, sur deux écrans', c); const g = el('div', 'ecrans', c); for (const [im, a, x] of [['cam_coffre', 'gardien', 'Coffre'], ['cam_serveurs', 'cambrioleur', 'Serveurs']]) { const d = el('div', '', g); d.style.backgroundImage = `url(ae/${im}.webp)`; texte('em', x + ' 22:40', d); const i = el('img', '', d); i.src = `ae/a_${a}.webp`; i.alt = SUSPECTS.find((s) => s[0] === a)[1]; } texte('p', 'Le Gardien de nuit ferme le Coffre. Au même moment, le Cambrioleur est dans la salle des serveurs. Aucun des deux n’était aux réceptions.', c); texte('p', 'Ce que faisait le Cambrioleur, c’est une autre histoire.', c); }
    if (k === 'c') { texte('h3', 'Un billet tombé par terre', c); const b = el('div', 'grand-billet', c); texte('b', 'Train de l’Exposition', b); texte('span', 'Voiture-salon, place du Gentleman', b); texte('em', 'Composté à 22 h 40', b); inn(['gentleman']); texte('p', 'À l’heure du drame, le Gentleman était à bord. Ce n’est pas lui.', c); }
    const reste = 3 - COMPTE(), bas = el('div', '', c); bas.append(bouton(reste ? 'Continuer' : 'Aller voter', () => { fermer(); if (!reste) setTimeout(() => aller('vote'), 200); })); return c;
  }
  const PREUVES_NOMS = { a: 'Premier', b: 'Deuxième', c: 'Troisième' };
  function majPreuves(neuve) {
    for (const b of $$('[data-preuve]')) { const k = b.dataset.preuve, v = !!PREUVES[k]; b.classList.toggle('vu', v); b.setAttribute('aria-label', PREUVES_NOMS[k] + ' indice : ' + (v ? 'relire' : 'pas encore trouvé')); }
    const c = COMPTE(); $('#combien').textContent = c === 3 ? 'Tu as les trois indices. Il ne reste qu’un nom.' : c ? `Tu as ${c === 1 ? 'un indice' : 'deux indices'} sur trois. Tu peux voter quand même.` : 'Tu n’as pas encore d’indice. Tu peux voter quand même.';
    for (const s of $$('.suspect')) { const S = SUSPECTS.find((x) => x[0] === s.dataset.id), inno = !!(S[2] && PREUVES[S[2]]); s.classList.toggle('innocent', inno || s.dataset.faux === '1'); $('.laiton', s).disabled = false; }
    $('#empreintes').classList.toggle('trouve', !!PREUVES.a); if (neuve) sauter();
  }
  function trouver(k) { const neuve = !PREUVES[k]; if (neuve) { PREUVES[k] = 1; garde.ecrire('preuves', PREUVES); son('indice', 0.75); setTimeout(() => majPreuves(true), 260); } else son('papier'); fenetre(pagePreuve(k), () => { if (neuve) { const c = COMPTE(); dire(c === 3 ? 'Trois sur trois ! Tu sais qui c’est ?' : c === 2 ? 'Plus qu’un !' : 'Et d’un ! Il en reste deux.', 4200); } }); }
  $$('[data-preuve]').forEach((b) => { b.onclick = () => { const k = b.dataset.preuve; if (PREUVES[k]) { son('papier'); fenetre(pagePreuve(k)); } else { son('laiton'); aller(ETAGE[k]); setTimeout(() => dire(E.find((e) => e.id === ETAGE[k]).aide), 900); } }; });
  $$('[data-trouve]').forEach((b) => { b.onclick = () => trouver(b.dataset.trouve); });

  // 1. les empreintes, visibles seulement à la lanterne
  const emp = $('#empreintes'), PATTES = []; for (let i = 0; i < 9; i++) { const p = el('i', '', emp), x = 4 + i * 10.6, y = (i % 2 ? 46 : 8) + Math.sin(i * 0.8) * 12; p.style.left = x + '%'; p.style.top = y + '%'; p.style.setProperty('--r', (78 + Math.cos(i * 0.8) * 16) + 'deg'); PATTES.push(p); }
  const voirPattes = (t, e) => { if (PREUVES.a) return; const R = rayon() * 0.8, long = ici >= 0 && E[ici] === e && t - e.arrive > 13000 ? 0.34 + 0.2 * Math.sin(t / 420) : 0; for (const p of PATTES) { const b = p.getBoundingClientRect(), d = Math.hypot(b.left + b.width / 2 - lampe.x, b.top + b.height / 2 - lampe.y); p.style.opacity = Math.max(long, borne(1.25 - d / R, 0, 1)).toFixed(2); } };
  emp.onclick = () => trouver('a'); emp.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); trouver('a'); } };

  // 2. le plan
  const plan = $('#plan'), fiche = $('#fiche');
  for (const [id, nom, x, y, l, h, taches, mot] of SALLES) { const b = el('button', id === 'coffre' || id === 'serveurs' ? 'camera' : '', plan); b.type = 'button'; b.setAttribute('aria-label', nom + (id === 'coffre' || id === 'serveurs' ? ', une caméra a filmé' : '')); b.setAttribute('aria-pressed', 'false'); b.style.cssText = `left:${1.1 + x * 0.978}%;top:${1.1 + y * 0.978}%;width:${l * 0.978}%;height:${h * 0.978}%`; b.onclick = () => { $$('button', plan).forEach((o) => o.setAttribute('aria-pressed', o === b)); fiche.textContent = ''; texte('h3', nom, fiche); if (mot) texte('p', mot, fiche); if (taches) { const u = el('ul', '', fiche); taches.forEach((k) => texte('li', k, u)); } son('papier', 0.5); if (id === 'coffre' || id === 'serveurs') setTimeout(() => trouver('b'), 380); }; }

  // 3. le train : on longe le quai, la lanterne voit à travers le toit
  const quai = E.find((e) => e.id === 'quai'), voie = $('#voie'), voie2 = $('#voie2'), loupe = $('#loupe'), gares = $('#gares'), ciel = $('#ciel'), billet = $('#billet'), T1 = $('#t1');
  GARES.forEach(([x, p]) => { texte('span', x, gares).style.left = p + '%'; }); { const e = el('i', 'etincelle', voie); e.style.cssText = 'position:absolute;left:43.1%;top:70%;width:14px;height:14px;margin:-7px;border-radius:50%;background:#fff6c8;box-shadow:0 0 16px 8px rgba(255,222,120,.95);animation:luit .9s ease-in-out infinite alternate'; }
  function bougerTrain() {
    const p = borne((Y - quai.haut) / (quai.h - H), 0, 1), l = voie.offsetWidth, x = mele(L * 0.42, L * 0.62 - l * 0.97, p), r = T1.getBoundingClientRect(), R = Math.round(borne(Math.min(L * 0.36, H * 0.29), 118, 250)), haut = voie.offsetTop; voie.style.transform = gares.style.transform = `translate3d(${x.toFixed(1)}px,0,0)`; ciel.style.transform = `translate3d(${(-p * L * 0.1).toFixed(1)}px,0,0)`;
    const lx = lampe.x, ly = lampe.y - r.top; loupe.style.setProperty('--R2', 2 * R + 'px'); loupe.style.transform = `translate3d(${(lx - R).toFixed(1)}px,${(ly - R).toFixed(1)}px,0)`; voie2.style.transform = `translate3d(${(x - lx + R).toFixed(1)}px,${(haut - ly + R).toFixed(1)}px,0)`;
  }
  T1.addEventListener('click', (e) => { const b = billet.getBoundingClientRect(), d = Math.hypot(e.clientX - b.left - b.width / 2, e.clientY - b.top - b.height / 2); if (d < Math.max(54, b.width)) trouver('c'); });

  // 4. les quatre portes
  function ouvrirPorte(k) { const P = PORTES[k], c = el('div', 'cadre'), d = el('div', 'dedans defile', c), i = el('img', 'grande', d); i.src = `ae/${P.i}.webp`; i.alt = ''; const t = el('div', 'texte', d); texte('h3', P.t, t); texte('div', P.d, t, 'date'); texte('p', P.p, t); const u = el('ul', '', t); P.l.forEach((x) => texte('li', x, u)); const g = el('div', 'gestes', t); g.append(jouerLien()); fenetre(c); }
  $$('.arche').forEach((b) => { b.onclick = (e) => { const k = b.dataset.porte; if (k === 'neige' && !calme) { const s = el('div', 'splat', document.body), r = b.getBoundingClientRect(); s.style.left = (e.clientX || r.left + r.width / 2) + 'px'; s.style.top = (e.clientY || r.top + r.height / 2) + 'px'; son('lance', 0.6); setTimeout(() => son('splat', 0.5), 60); setTimeout(() => ouvrirPorte(k), 620); setTimeout(() => s.remove(), 1700); } else { son('grince', 0.6); ouvrirPorte(k); } }; b.onpointermove = (e) => { if (doigt || calme) return; const r = b.getBoundingClientRect(); $('img', b).style.transformOrigin = `${((e.clientX - r.left) / r.width * 100).toFixed(0)}% ${((e.clientY - r.top) / r.height * 100).toFixed(0)}%`; }; });

  // 5. la Gazette
  const fil = $('#fil'); NUMEROS.forEach((A, k) => { const li = el('li', 'une', fil); li.style.setProperty('--a', (-k * 1.35) + 's'); const b = el('button', '', li); b.type = 'button'; texte('div', 'La Gazette', b, 'tetiere'); texte('time', A.d, b); texte('b', A.t, b); const i = el('img', '', b); i.src = `ae/${A.i}.webp`; i.alt = ''; i.loading = 'lazy'; if (A.avenir) texte('span', 'Bientôt', b, 'avenir'); b.onclick = () => { son('papier'); lire(k); }; });
  // les numéros pendent à la corde peinte : chacun à sa hauteur
  const pendre = () => { const t = $('#presse .toile').getBoundingClientRect(), h = t.height * 0.082, f = $('.fil').getBoundingClientRect().top - t.top - t.height * 0.301; for (const u of $$('.une')) { const b = u.getBoundingClientRect(), x = borne(((b.left + b.width / 2 - t.left) / t.width - 0.045) / 0.911, 0, 1); u.style.setProperty('--dy', (h * 4 * x * (1 - x) - f - 6).toFixed(1) + 'px'); } };
  $('.fil').addEventListener('scroll', pendre, { passive: true });
  function lire(k) {
    const A = NUMEROS[k], g = el('article', 'gazette'), f = el('div', 'feuilles defile', g), a = el('div', 'page', f), b = el('div', 'page', f); texte('div', 'La Gazette d’Ankyl-Enquête', a, 'entete'); const l = el('div', 'ligne', a); texte('span', A.d, l); texte('span', A.avenir ? 'Prochain numéro' : A.v, l); texte('h3', A.t, a); const i = el('img', '', a); i.src = `ae/${A.i}.webp`; i.alt = ''; A.p.forEach((x, j) => texte('p', x, b, j ? '' : 'premier'));
    const h = texte('h4', A.avenir ? 'Ce qui t’attend' : 'Dans ce numéro', b); h.style.marginTop = '22px'; const u = el('ul', '', b); A.l.forEach((x) => texte('li', x, u));
    const t = el('div', 'tourner', g), av = texte('button', 'Numéro plus ancien', t), ap = texte('button', 'Numéro plus récent', t); av.type = ap.type = 'button'; av.disabled = k === NUMEROS.length - 1; ap.disabled = k === 0; av.onclick = () => { son('papier'); lire(k + 1); }; ap.onclick = () => { son('papier'); lire(k - 1); }; fenetre(g);
  }

  // 6. les Déclarations
  const plaques = $('#plaques'); PROMESSES.forEach((P, k) => { const b = el('button', 'plaque', plaques); b.type = 'button'; b.style.left = P.x + '%'; b.style.top = P.y + '%'; texte('b', P.b, b); texte('span', P.s, b); b.onclick = () => { son('verrou', 0.8); const g = el('div', 'grande-plaque'); texte('span', 'Déclaration n° ' + (k + 1), g); texte('h3', P.b, g); P.p.forEach((x) => texte('p', x, g)); if (P.q) texte('small', P.q, g); fenetre(g); }; });

  // 7. le vote
  const rang = $('#rang'), verdict = $('#verdict');
  for (const [id, nom] of SUSPECTS) { const s = el('div', 'suspect', rang); s.dataset.id = id; const c = el('div', 'corps', s), i = el('img', '', c); i.src = `ae/a_${id}.webp`; i.alt = nom; i.loading = 'lazy'; texte('div', 'Innocent', s, 'cachet'); const k = el('div', 'carte', s); texte('div', nom, k, 'nom'); k.append(bouton('Voter', () => voter(id), 'rouge')); }
  const conseilVote = () => { const c = COMPTE(); return c === 3 ? 'Quatre sont innocents. Regarde qui reste.' : c ? 'Il te manque ' + (3 - c === 1 ? 'un indice.' : 'deux indices.') : 'Sans indice, c’est du hasard !'; };
  function voter(id) {
    const S = SUSPECTS.find((x) => x[0] === id), juste = id === 'archeologue', V = verdict, faux = $('.faux', V), h = $('h2', V), p = $('p', V), g = $('.gestes', V); faux.src = `ae/a_${id}.webp`; faux.alt = S[1]; V.className = 'verdict la'; g.textContent = ''; son('gong', 0.7); aller('vote'); document.body.classList.add('fige');
    const finir = () => { V.className = 'verdict'; document.body.classList.remove('fige'); };
    setTimeout(() => { son('tambour', 0.6); }, 500);
    setTimeout(() => {
      if (juste) { V.classList.add('tombe'); son('monstre', 0.7); h.textContent = 'C’était elle !'; p.textContent = 'Sous le chapeau de l’Archéologue, il y avait la Gorgogne. Affaire classée, enquêteur.'; g.append(jouerLien(), bouton('Sortir du Siège', () => { finir(); aller('aube'); }, 'bois')); setTimeout(() => { V.classList.add('dit'); son('sacre', 0.6); garde.ecrire('resolu', 1); }, 1500); }
      else { faux.style.animation = 'none'; const s = $(`.suspect[data-id="${id}"]`); h.textContent = `${S[1]} est innocent…`; p.textContent = (S[3] ? S[3] + ' ' : '') + 'La Gorgogne court toujours.'; const c = COMPTE(); if (c < 3) { const m = ['a', 'b', 'c'].find((k) => !PREUVES[k]); g.append(bouton('Chercher un indice', () => { finir(); aller(ETAGE[m]); })); } g.append(bouton('Revoter', () => { finir(); }, 'bois')); s.dataset.faux = '1'; majPreuves(); V.classList.add('dit'); son('tampon', 0.8); setTimeout(() => { faux.style.animation = ''; }, 50); }
      const b = $('.laiton', g); if (b) setTimeout(() => b.focus({ preventScroll: true }), juste ? 1600 : 60);
    }, calme ? 300 : 1900);
  }
  verdict.addEventListener('keydown', (e) => { if (e.key === 'Escape' && verdict.classList.contains('dit')) { verdict.className = 'verdict'; document.body.classList.remove('fige'); } });

  // les étages, en liste, sur le téléphone
  $('#b-etages').onclick = () => { son('laiton'); const c = el('div', 'cadre'), d = el('div', 'dedans defile', c); c.id = 'etages'; c.style.width = 'min(430px,90vw)'; const t = el('div', 'texte', d); texte('h3', 'Où va-t-on ?', t); const l = el('div', 'liste', t); l.style.marginTop = '12px'; E.forEach((e, k) => { const b = texte('button', e.nom, l); b.type = 'button'; if (k === ici) b.setAttribute('aria-current', 'true'); b.onclick = () => { fermer(); setTimeout(() => aller(e.id), 60); }; }); fenetre(c); };

  // ---------------------------------------------------------------- l'heure : 22 h 40 sur le toit, l'aube en bas
  const HEURES = { toit: 1360, receptions: 1367, bureau: 1385, quai: 1412, galerie: 1475, presse: 1555, crypte: 1660, vote: 1780, aube: 1845 }; let minuteVue = -1;
  function heure() { const m = Y + H / 2; let k = 0; while (k < E.length - 1 && E[k + 1].haut + E[k + 1].h / 2 < m) k++; const a = E[k], b = E[Math.min(k + 1, E.length - 1)], ma = k === 0 && m < a.haut + a.h / 2 ? a.haut + a.h / 2 : m, d = b.haut + b.h / 2 - a.haut - a.h / 2, u = d > 0 ? borne((ma - a.haut - a.h / 2) / d, 0, 1) : 0, v = mele(HEURES[a.id], HEURES[b.id], u); if (Math.abs(v - minuteVue) < 0.25) return; minuteVue = v; const j = v % 1440, hh = Math.floor(j / 60), mm = Math.floor(j % 60); $('#m-t').textContent = hh + ' h ' + String(mm).padStart(2, '0'); const rh = (j / 720 * 360) % 360, rm = (j % 60) * 6; $('#m-h').setAttribute('transform', `rotate(${rh.toFixed(1)} 20 20)`); $('#m-m').setAttribute('transform', `rotate(${rm.toFixed(1)} 20 20)`); $('#c-h').setAttribute('transform', `rotate(${rh.toFixed(1)} 50 50)`); $('#c-m').setAttribute('transform', `rotate(${rm.toFixed(1)} 50 50)`); }

  // ---------------------------------------------------------------- la boucle
  let dernT = 0, vivant = 0;
  function trame(t) {
    requestAnimationFrame(trame); if (document.hidden) return; const y = scrollY, bouge = y !== Y || Math.abs(cible.x - lampe.x) + Math.abs(cible.y - lampe.y) > 0.6 || Math.abs(lampe.va) > 0.02; if (bouge) vivant = t; if (t - vivant > 260 && t - dernT < 40) return; const dt = Math.min(0.05, (t - dernT) / 1000 || 0.016); dernT = t; Y = y;
    let s = 0, w = 0, mieux = -1, k = 0; for (let i = 0; i < E.length; i++) { const e = E[i], a = Math.max(Y, e.haut), b = Math.min(Y + H, e.haut + e.h), p = Math.max(0, b - a); if (p > 0) { const q = p * p; s += q * e.nuit; w += q; if (p > mieux) { mieux = p; k = i; } } } if (w) sombre += (s / w - sombre) * Math.min(1, dt * 7);
    if (k !== ici) { ici = k; const e = E[k]; e.arrive = t; E.forEach((x) => { x.bouton.setAttribute('aria-current', x === e); x.s.classList.toggle('ici', x === e); }); bulle.classList.remove('la'); compagnon.classList.toggle('parti', e.id === 'aube'); if (doigt) { clearTimeout(reposT); reposT = setTimeout(reposer, 200); } if (!ditAide[e.id]) { ditAide[e.id] = 1; if (k || t > 3000) setTimeout(() => { if (E[ici] === e && !fen.open && !(e.preuve && PREUVES[e.preuve])) dire(e.id === 'vote' ? conseilVote() : e.aide); }, k ? 900 : 0); } }
    bougerLanterne(dt); marcher(dt); if (Y + H > quai.haut && Y < quai.haut + quai.h) bougerTrain(); const r = E[1]; if (Y + H > r.haut && Y < r.haut + r.h) voirPattes(t, r); heure(); dessinerNuit(t);
  }
  const debut = () => { document.body.classList.add('vif'); mesurer(); pendre(); majPreuves(); const h = { modes: 'galerie', gazette: 'presse', declarations: 'crypte', jouer: 'aube' }[location.hash.slice(1)] || location.hash.slice(1); if (h && E.some((e) => e.id === h)) aller(h); };
  addEventListener('resize', () => { mesurer(); pendre(); }); debut(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { mesurer(); pendre(); }); addEventListener('load', () => { mesurer(); pendre(); }); requestAnimationFrame(trame); setTimeout(() => { if (ici === 0) dire('Viens, on descend !', 4200); }, 3400);
  window.__enquete = { E, aller, trouver, voter, lampe, cible, PREUVES, mesurer };
})();
