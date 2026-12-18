"use strict";

// =====================================================================
//  LA LUMIÈRE VOLÉE : jeu de plateforme de Noël (Phaser 3.80)
//  Écrans : chargement → menu → histoire → niveaux 1 à 4 → fin
//  Astuce test : mario-phaser.html?niveau=3 lance directement le niveau 3
// =====================================================================

const TITRE = "La Lumière Volée";
const CASE = 64; // taille d'une case en pixels
const L_ECRAN = 1600;
const H_ECRAN = 900;
const POLICE_TITRE = 'Georgia, "Times New Roman", serif';
const POLICE = '"Trebuchet MS", Verdana, sans-serif';
const OR = "#F5C46B";
const CREME = "#F4EEDD";

// Physique du héros
const VITESSE = 400;
const SAUT = -1040;
const SAUT_COURT = -500; // si on lâche la touche tôt, le saut est plus petit
const PIQUE = 1500;
const RESSORT = -1700;

// ---------------------------------------------------------------------
//  LES NIVEAUX
//  #  sol          ~  sol glacé (glisse)     =  plateforme (on passe dessous)
//  G  bloc de glace (se casse au saut piqué)  o  éclat de Lumière
//  E  robot        L  lutin (saute)          V  corbeau (vole)
//  B  bonhomme de neige (lance des boules, seul le piqué le bat)
//  R  ressort      T  traîneau (plateforme qui bouge)
//  C  cheminée à livrer (sert aussi de point de reprise)
//  P  départ       F  sapin d'arrivée         1 2 3  panneaux d'aide
//  K  cadeau caché (3 par niveau)             -  plateforme fragile (s'écroule)
//  I  (ligne du haut) glaçon qui tombe quand on passe dessous
//  w  eau glacée (on y tombe = une vie en moins)   b  banquise qui flotte sur l'eau
//  ^  toit (on saute à travers par dessous, on marche dessus)
//  |  mur de maison   f  fenêtre (s'allume quand on livre la maison)   d  porte
//  !  mur de maison secrète, DEVANT le héros    k  cadeau caché derrière ce mur
//  q  cadeau caché derrière un gros rocher ou buisson du premier plan
// ---------------------------------------------------------------------
// Coffres de glace SOUS TERRE : on ne touche pas au parcours au-dessus.
// Un couvercle de glace dans le sol ; un saut piqué le casse, on tombe dans un petit terrier plein d'éclats
// avec un trésor, puis on ressort en sautant par le trou.
function ajouterCoffres(carteOrigine) {
  const carte = carteOrigine.map((l) => l.split(""));
  const L = carte[0].length, H = carte.length;
  const sol = [];
  for (let c = 0; c < L; c++) {
    let r = 0;
    while (r < H && !"#~".includes(carte[r][c])) r++;
    sol.push(r);
  }
  const poses = [];
  for (let c = 10; c < L - 12 && poses.length < 2; c++) {
    if (poses.length && c - poses[poses.length - 1] < 20) continue;
    const g = sol[c];
    if (g + 2 >= H) continue; // il faut le couvercle (g), le terrier (g+1) et un plancher (g+2)
    let ok = true;
    for (let cc = c; cc <= c + 5 && ok; cc++) {
      if (sol[cc] !== g || carte[g][cc] !== "#" || carte[g + 1][cc] !== "#" || carte[g + 2][cc] !== "#") ok = false;
      if (!" oELBV".includes(carte[g - 1][cc])) ok = false; // pas sous une maison, une cheminée...
    }
    if (!ok) continue;
    "GGGG".split("").forEach((ch, j) => { carte[g][c + 1 + j] = ch; });
    "oZoo".split("").forEach((ch, j) => { carte[g + 1][c + 1 + j] = ch; });
    poses.push(c);
  }
  return carte.map((l) => l.join(""));
}

// Pouvoirs à trouver dans l'atelier secret (gardés pour toute la partie)
const RELIQUES = [
  { cle: "bottes", nom: "Bottes de givre", texte: "DOUBLE SAUT : appuie encore\nsur Saut quand tu es en l'air !" },
  { cle: "bouclier", nom: "Bouclier de Lumière", texte: "Il te protège d'un coup.\nIl se recharge à chaque cheminée." },
  { cle: "aimant", nom: "Aimant à éclats", texte: "Les éclats proches\nvolent tout seuls vers toi !" },
  { cle: "bonnet", nom: "Bonnet doré", texte: "6 bonnets au maximum,\net tous tes bonnets rendus !" },
];
const viesMax = (scene) => (scene.registry.get("pouvoir-bonnet") ? 6 : 5);

// ---------- Personnages et quêtes ----------
// position = fraction de la largeur du niveau ; objets = fractions où l'on trouve les objets de quête
const QUETES = {
  0: {
    id: "lampiste", pnj: "Le vieux Lampiste", image: "pnj-lampiste", position: 0.12, objet: "objet-lanterne", nomObjet: "lanternes", objets: [0.16, 0.26, 0.36],
    debut: [
      "Ah, un petit porteur de Lumière ! Bonsoir, bonsoir…",
      "Le Grand Éteigneur est passé cette nuit. Il a soufflé mes réverbères…",
      "…et le vent a emporté mes 3 lanternes sur les toits du bourg !",
      "Si tu me les ramènes, je te donnerai ma vieille carte de Givrebourg.",
    ],
    rappel: (n, t) => [`Tu as trouvé ${n} lanterne${n > 1 ? "s" : ""} sur ${t}. Il en manque ${t - n} !`, "Regarde bien en hauteur, sur les toits."],
    fin: [
      "Mes 3 lanternes ! Merci, merci !",
      "Tiens, voici ma carte de Givrebourg. Ouvre-la avec [Échap].",
      "Et prends ce bonnet bien chaud, la route est longue.",
    ],
    recompense: "carte",
  },
  1: {
    id: "lina", pnj: "Lina", image: "pnj-lina", position: 0.36, objet: "objet-patins", nomObjet: "patins", objets: [0.66],
    debut: [
      "Bouh… Je ne peux plus patiner…",
      "Le lac a gelé d'un coup quand la Lumière s'est éteinte.",
      "Mes patins sont restés de l'autre côté ! Tu peux me les rapporter ?",
      "Attention à l'eau : saute sur les poissons de Lumière, ils t'aideront.",
    ],
    rappel: () => ["Mes patins sont de l'autre côté du lac…", "Les poissons de Lumière peuvent te faire rebondir !"],
    fin: [
      "Mes patins !! Tu es le meilleur !",
      "Tiens, je les ai trouvés en patinant : des éclats de Lumière.",
      "Et un bonnet de laine, tricoté par ma grand-mère !",
    ],
    recompense: "eclats",
  },
  3: {
    id: "facteur", pnj: "Le facteur", image: "pnj-facteur", position: 0.1, objet: "objet-lettre", nomObjet: "lettres", objets: [0.22, 0.4, 0.58],
    debut: [
      "Ah ! Bonsoir, petit ! Quelle nuit, quelle nuit…",
      "Le Grand Éteigneur a soufflé si fort que mon sac s'est ouvert !",
      "3 lettres d'enfants pour le Père Noël se sont envolées sur la place.",
      "Tu peux me les rapporter ? Sans elles, pas de cadeaux pour eux !",
    ],
    rappel: (n, t) => [`Tu as ${n} lettre${n > 1 ? "s" : ""} sur ${t}. Encore ${t - n} à trouver !`, "Le vent les a sûrement posées en hauteur."],
    fin: [
      "Les 3 lettres ! Elles partiront ce soir, promis !",
      "Pour te remercier, voici des éclats de Lumière que j'ai ramassés en tournée.",
      "Et un bonnet bien chaud pour affronter le Grand Éteigneur.",
    ],
    recompense: "eclats",
  },
};
const LIEUX_CARTE = [
  { nom: "Le village endormi", x: 0.16, y: 0.78, niveau: 0 },
  { nom: "La steppe gelée", x: 0.36, y: 0.56, niveau: 1 },
  { nom: "Les falaises du vent", x: 0.56, y: 0.7, niveau: 2 },
  { nom: "La place du grand sapin", x: 0.76, y: 0.5, niveau: 3 },
  { nom: "L'atelier secret", x: 0.46, y: 0.9, secret: true },
  { nom: "La tour du Grand Éteigneur", x: 0.88, y: 0.18, niveau: 4 },
];

function texturesPnj(scene) {
  const toile = (cle, l, h, dessin) => { if (scene.textures.exists(cle)) return; const t = scene.textures.createCanvas(cle, l, h); dessin(t.getContext()); t.refresh(); };
  const ombre = "#140f22", liseré = "#F5C46B";
  const corps = (c, x, y, l, h) => { c.fillStyle = ombre; c.beginPath(); c.moveTo(x - l / 2, y + h); c.lineTo(x - l / 3, y); c.lineTo(x + l / 3, y); c.lineTo(x + l / 2, y + h); c.fill(); };
  const tete = (c, x, y, r) => { c.fillStyle = ombre; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill(); };
  toile("pnj-lampiste", 110, 150, (c) => {
    corps(c, 50, 50, 54, 96); tete(c, 50, 38, 14);
    c.fillStyle = "#d8dcee"; c.beginPath(); c.moveTo(40, 44); c.lineTo(60, 44); c.lineTo(50, 74); c.fill(); // barbe
    c.fillStyle = "#7a2a2a"; c.beginPath(); c.moveTo(36, 32); c.lineTo(50, 10); c.lineTo(64, 32); c.fill(); // bonnet
    c.strokeStyle = "#3a3050"; c.lineWidth = 4; c.beginPath(); c.moveTo(86, 146); c.lineTo(86, 14); c.lineTo(100, 8); c.stroke(); // perche
    c.fillStyle = liseré; c.fillRect(96, 10, 8, 10);
  });
  toile("pnj-lina", 80, 110, (c) => {
    corps(c, 40, 44, 40, 56); tete(c, 40, 32, 13);
    c.fillStyle = "#7ab8e8"; c.beginPath(); c.arc(40, 26, 13, Math.PI, 0); c.fill(); c.beginPath(); c.arc(40, 11, 5, 0, Math.PI * 2); c.fill(); // bonnet
    c.fillRect(24, 44, 32, 7); c.fillRect(48, 44, 8, 22); // écharpe
    c.fillStyle = ombre; c.fillRect(30, 98, 8, 8); c.fillRect(44, 98, 8, 8);
  });
  toile("pnj-facteur", 100, 140, (c) => {
    corps(c, 50, 50, 64, 86); tete(c, 50, 38, 15);
    c.fillStyle = "#2a4a3a"; c.fillRect(34, 22, 32, 8); c.fillRect(30, 28, 40, 4);
    c.fillStyle = "#5a3a2a"; c.fillRect(56, 80, 30, 26);
    c.fillStyle = "#d8dcee"; c.fillRect(62, 74, 14, 10);
  });
  toile("objet-lanterne", 48, 56, (c) => {
    c.fillStyle = "#2a2140"; c.fillRect(14, 8, 20, 6); c.fillRect(12, 44, 24, 6); c.fillRect(22, 0, 4, 10);
    c.fillStyle = "#ffcf70"; c.fillRect(16, 14, 16, 30);
    c.strokeStyle = "#2a2140"; c.lineWidth = 3; c.strokeRect(16, 14, 16, 30); c.beginPath(); c.moveTo(24, 14); c.lineTo(24, 44); c.stroke();
  });
  toile("objet-patins", 64, 48, (c) => {
    c.fillStyle = "#7ab8e8"; c.fillRect(8, 10, 16, 22); c.fillRect(8, 26, 24, 8); c.fillRect(34, 10, 16, 22); c.fillRect(34, 26, 24, 8);
    c.fillStyle = "#d8dcee"; c.fillRect(4, 38, 30, 4); c.fillRect(30, 38, 30, 4);
  });
  toile("objet-lettre", 56, 40, (c) => {
    c.fillStyle = "#d8dcee"; c.fillRect(4, 4, 48, 32); c.fillStyle = "#F5C46B"; c.beginPath(); c.arc(28, 20, 7, 0, Math.PI * 2); c.fill();
  });
  toile("objet-carte", 56, 48, (c) => {
    c.fillStyle = "#e8dcc0"; c.fillRect(6, 8, 44, 32); c.fillStyle = "#b83a3a"; c.fillRect(24, 6, 6, 36);
    c.strokeStyle = "#8a6a3a"; c.lineWidth = 2; c.beginPath(); c.moveTo(10, 30); c.lineTo(20, 20); c.lineTo(34, 28); c.lineTo(46, 14); c.stroke();
  });
}

// Icônes des reliques dessinées par le code (en attendant les images Gemini)
function texturesReliques(scene) {
  const toile = (cle, dessin) => {
    if (scene.textures.exists(cle)) return;
    const t = scene.textures.createCanvas(cle, 64, 64);
    dessin(t.getContext());
    t.refresh();
  };
  toile("relique-bottes", (c) => {
    c.fillStyle = "#2a2140";
    c.fillRect(14, 18, 12, 28); c.fillRect(14, 40, 20, 10);
    c.fillRect(36, 18, 12, 28); c.fillRect(36, 40, 20, 10);
    c.fillStyle = "#d8ecff";
    [[12, 22], [34, 22]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x - 10, y - 8); c.lineTo(x - 6, y + 2); c.lineTo(x - 12, y + 4); c.lineTo(x, y + 10); c.fill(); });
    c.fillStyle = "#F5C46B"; c.fillRect(14, 18, 12, 4); c.fillRect(36, 18, 12, 4);
  });
  toile("relique-bouclier", (c) => {
    c.fillStyle = "#F5C46B"; c.beginPath(); c.arc(32, 32, 24, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#8a5a1a"; c.beginPath(); c.arc(32, 32, 18, 0, Math.PI * 2); c.fill();
    c.fillStyle = "#FFE7A0"; c.beginPath();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 6 : 14, a = -Math.PI / 2 + i * Math.PI / 5; c.lineTo(32 + r * Math.cos(a), 32 + r * Math.sin(a)); }
    c.fill();
  });
  toile("relique-aimant", (c) => {
    c.lineWidth = 12; c.strokeStyle = "#b83a3a"; c.beginPath(); c.arc(32, 30, 16, Math.PI, 0); c.stroke();
    c.beginPath(); c.moveTo(16, 30); c.lineTo(16, 46); c.moveTo(48, 30); c.lineTo(48, 46); c.stroke();
    c.fillStyle = "#d8ecff"; c.fillRect(10, 42, 12, 8); c.fillRect(42, 42, 12, 8);
    c.fillStyle = "#F5C46B";[[8, 12], [56, 10], [32, 6]].forEach(([x, y]) => c.fillRect(x - 2, y - 2, 4, 4));
  });
}

// Copie floue d'une image (calculée une fois, gardée dans le cache des textures)
function texFloue(scene, cle, frame) {
  const nom = cle + "-flou";
  if (scene.textures.exists(nom)) return nom;
  if (!scene.textures.exists(cle)) return null;
  const f = scene.textures.getFrame(cle, frame);
  const t = scene.textures.createCanvas(nom, f.cutWidth + 48, f.cutHeight + 48);
  const ctx = t.getContext();
  ctx.filter = "blur(5px)";
  ctx.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 24, 24, f.cutWidth, f.cutHeight);
  t.refresh();
  return nom;
}

const NIVEAUX = [
  {
    nom: "Le village endormi",
    sousTitre: "Rallume les premières maisons",
    vitesseEnnemis: 1,
    ambiance: {
      ciel: 0xffffff, brume: 0x2a1f4a, brumeAlpha: 0.32, aurore: null, vent: 0,
      milieu: { cle: "plan-barriere", bas: 830, echelle: 0.78, vitesse: 0.6 },
      loin: { cle: "plan-village-loin", bas: 770, echelle: 1, vitesse: 0.4 },
    },
    aides: {
      1: "[←] [→]  pour courir\n[↑] ou [Espace]  pour sauter",
      2: "Saute, puis [↓] en l'air :\nSAUT PIQUÉ !",
      3: "Ramasse autant d'éclats que le nombre\nau-dessus de la cheminée, puis saut piqué dedans !",
    },
    // Passage contemplatif : le village vu de la colline, en 3 calques
    panoramas: [{
      de: 44, a: 66, zoom: 0.84, couches: [
        { cle: "vista-village-a", y: -40, origineY: 0, amplitude: 500 },
        { cle: "vista-village-b", y: H_ECRAN + 170, origineY: 1, amplitude: 800, echelle: 0.95, monte: 40 },
        { cle: "vista-village-c", y: H_ECRAN + 250, origineY: 1, amplitude: 1000, echelle: 1, monte: 60 },
      ], texte: [
        "Givrebourg dort au fond de la vallée.",
        "Autrefois, chaque fenêtre brillait comme une étoile.",
        "Ce soir, c'est toi qui vas les rallumer.",
      ]
    }],
    carte: [
      "                                                                                                                ",
      "                                                                                                                ",
      "                                                  oooooo                                                        ",
      "                                                                                                                ",
      "                                     3                                                                          ",
      "                   oooooo                                                                                       ",
      "                                                                                             ooo                ",
      "         ooo                  ooo       ^^^                              C                   ^^^                ",
      "     1   ^^^      oooo     2  ^^^      ^^^^^                    ooooo   ^^^                 ^^^^^ ---           ",
      "        ^^^^^     ====       ^^^^^      !k!        ooo          =====  ^^^^^     oooo        |f|                ",
      "         |f|  oJ              |f|    C  !!!                           ^^^^^^^             E  |d|         F      ",
      "   P     |d| o###     E       |d|  ############ Y        q             |f|f|             ####################   ",
      "#########################   #######################   #####            f|d|f  ###    ###########################",
      "#########################www#######################   ###########################wwww###########################",
    ],
  },
  {
    nom: "La steppe gelée",
    sousTitre: "Ça glisse, là-haut…",
    vitesseEnnemis: 1.1,
    glacons: true,
    ambiance: {
      ciel: 0xffffff, brume: 0x123058, brumeAlpha: 0.22, aurore: null, vent: 0,
      fond: "fond-steppe",
      milieu: { cle: "plan-lac", bas: 850, echelle: 0.82, vitesse: 0.4 },
    },
    // Passage contemplatif au-dessus du lac gelé (colonnes de la carte)
    panoramas: [{
      de: 62, a: 85, zoom: 0.88, vista: "fond-lac-vista", texte: [
        "Le bourg était si paisible, pourtant…",
        "Chaque hiver, le lac chantait sous les patins des enfants.",
        "Puis la Lumière s'est éteinte, et la glace s'est tue.",
      ]
    }],
    aides: {
      1: "Attention, la glace glisse !\nEt méfie-toi des glaçons !",
      2: "Saute sur le ressort\npour aller très haut",
      3: "Blocs de glace :\ncasse-les avec un saut piqué",
    },
    carte: [
      "                                                                                                                                              ",
      "                                                                                                                                              ",
      "                                                                                                                 ooooooooo                    ",
      "                                                                                                                                              ",
      "                                                    oo                                                            ##                          ",
      "                                                                                                 oooooo           ##                          ",
      "           ooo                                2     ##                                               oooo         ##              C           ",
      "           ^^^               ooo                    ## 3                                        C    ====         ##             ^^^          ",
      "        1 ^^^^^              ^^^                    ##                            o            ####               ##  GGGG      ^^^^^         ",
      "           |f|              ^^^^^                   ##       C                   ---           ####               ##  o oo     ^^^^^^^        ",
      "           |d|          o    |f|            E    R  ##  GGGG###                           E  J ####           R Y ##  ####      |f|f|         ",
      "   P     #######      oo~oLo |d|          ######### ##  oooo###     ooooooooooo       q ############   L  q  ##############   E f|d|f         ",
      "###################~~~~~#~~~~~~~~~~   #########################                     ###################################################  F ###",
      "###################################www#########################wwwbbwwbbwwbbwwbbwwww##########################################################",
    ],
  },
  {
    nom: "Le vent des corbeaux",
    sousTitre: "Traverse les ravins en traîneau",
    rafales: true,
    vitesseEnnemis: 1.2,
    ambiance: {
      ciel: 0xffffff, brume: 0x2e1838, brumeAlpha: 0.26, aurore: null, vent: 160,
      fond: "fond-falaises",
      milieu: { cle: "plan-ponts", bas: 870, echelle: 0.88, vitesse: 0.45 },
      proche: { cle: "plan-poteaux", bas: 930, echelle: 0.8, vitesse: 0.62 },
    },
    // Passage contemplatif : la vue du sommet, en 3 calques (fond lointain, falaises sculptées, bord du sommet)
    panoramas: [{
      de: 50, a: 76, zoom: 0.84, couches: [
        { cle: "vista-falaises-a", y: -40, origineY: 0, amplitude: 500 },
        { cle: "vista-falaises-b", y: H_ECRAN + 150, origineY: 1, amplitude: 800, echelle: 0.95, monte: 40 },
        { cle: "vista-falaises-c", y: H_ECRAN + 260, origineY: 1, amplitude: 1000, echelle: 1, monte: 60 },
      ], texte: [
        "Tout là-haut, le vent se tait enfin.",
        "Les anciens ont taillé des forteresses dans la montagne.",
        "Quelque part, dans la plus haute tour, brille une lueur violette…",
      ]
    }],
    aides: {
      1: "Les corbeaux de suie gardent le ciel.\nSaute-leur dessus !",
      2: "Monte sur le traîneau !",
    },
    carte: [
      "                                                                                                                                                        ",
      "                                                                                                                                                        ",
      "                                                                           oooooo                                                                       ",
      "                                                                                                                                                        ",
      "                                                              ooo                                                                                       ",
      "               oooooo  2                                                                             V                          C                       ",
      "         1                                      C                                         C                     oooooo         ^^^                      ",
      "              V                         V      ^^^                                    V  ^^^                                  ^^^^^     V               ",
      "                      ooooooo                 ^^^^^   ooooooo                           ^^^^^     ooooooo           oooo     ^^^^^^^      ---           ",
      "                                             ^^^^^^^                                   ^^^^^^^                      ====      |f|f|                     ",
      "          oJooooo    T              B         |f|f|  T           T            B  q      |f|f|    T              E             f|d|f  E            F     ",
      "   P     #########                ######    E f|d|f            R         Y  ~~~~~~~ L   f|d|f               J #####       B ###########  q      #####   ",
      "#####################         #######################         ###       ~~~~#######~~~~~~~~~~~~~~         ##############################################",
      "#####################wwwwwwwww#######################         ###wwwwwww#########################         ##############################################",
    ],
  },
  {
    nom: "La place du grand sapin",
    sousTitre: "Rends au village sa plus belle lumière",
    ombre: true,
    glacons: false,
    vitesseEnnemis: 1.35,
    ambiance: {
      ciel: 0xffffff, brume: 0x3a1c3e, brumeAlpha: 0.22, aurore: null, vent: 30,
      fond: "fond-place",
      milieu: { cle: "plan-toits", bas: 840, echelle: 0.85, vitesse: 0.38 },
      proche: { cle: "plan-marche", bas: 920, echelle: 0.8, vitesse: 0.6 },
    },
    aides: {},
    // Passage contemplatif : le cœur du bourg vu depuis les toits, en 3 calques
    panoramas: [{
      de: 50, a: 72, zoom: 0.84, couches: [
        { cle: "vista-place-a", y: -40, origineY: 0, amplitude: 500 },
        { cle: "vista-place-b", y: H_ECRAN + 170, origineY: 1, amplitude: 800, echelle: 0.95, monte: 40 },
        { cle: "vista-place-c", y: H_ECRAN + 250, origineY: 1, amplitude: 1000, echelle: 1, monte: 60 },
      ], texte: [
        "Voici la grande place, où tout a commencé.",
        "Le vieux sapin attend sa lumière depuis des jours.",
        "Là-haut, la tour du Grand Éteigneur te regarde venir…",
      ]
    }],
    carte: [
      "                                                                                                                                                                            ",
      "                                                                                                                                                                            ",
      "                                                                     oooooo                                                                                                 ",
      "                                                                        oo                                                                                                  ",
      "                                                                                                                                                       V                    ",
      "                                oooooo                                  ##                                V                                                                 ",
      "             V                                                          ##                  V                                       C            C           ^^^            ",
      "                                                C                       ##                                                         ^^^         ####         ^^^^^           ",
      "                                               ###       ooooooo        ##                            ooooooooo             ooooo ^^^^^        ####          !k!            ",
      "                                               ###                      ##                                                  -----^^^^^^^       ####   E   L  !!!            ",
      "            E           oLooJo                 ###      T               ## GGGGG           q  B      T                  L         |f|f|   B    #### ##############    F     ",
      "   P     #####        oo~~~~~~oEo         B #######                Y R  ##  o ooo C     L ~~~~~~~ q                 E #####   E   f|d|f  ###############################    ",
      "#################   ~~~~######~~~~~    #################          #################   ~~~~#######~~~~           ############################################################",
      "#################www###############    #################wwwwwwwwww#################   ###############wwwwwwwwwww############################################################",
    ],
  },
];

// Niveau secret : on y entre en trouvant tous les cadeaux cachés d'un niveau
const NIVEAU_SECRET = {
  nom: "L'atelier secret",
  sousTitre: "Sous le village, l'atelier du Grand Éteigneur",
  atelier: true,
  glacons: false,
  vitesseEnnemis: 1.15,
  ambiance: {
    ciel: 0xffffff, brume: 0x1a1028, brumeAlpha: 0.22, aurore: null, vent: 0, fond: "fond-atelier2", sansNeige: true,
    milieu: { cle: "plan-atelier-milieu", bas: 905, echelle: 0.62, vitesse: 0.55 },
  },
  aides: {
    1: "L'atelier secret du Grand Éteigneur !\nRamasse un maximum d'éclats",
    2: "Prends le jetpack,\npuis le traîneau-fusée !",
  },
  carte: [
    "                                                                                                    ",
    "                                                                                                    ",
    "                                               oooooo                                               ",
    "                                                                       ooo                          ",
    "                  ooooo                                                                             ",
    "                                                     oooooo                                         ",
    "             ooo                                        ooo                                         ",
    "             ===                        oooo                                                        ",
    "      1  ooo          ooooo             ====2            oKo              oooo          ooo         ",
    "         ===          -----   oooooo                     ===              ====oooo      ===         ",
    "              ooo            --------                                        ------                 ",
    "   P       E       R    E             L   E   Y  J                E   L R   E        L q B    F     ",
    "##############   #############      ################            ##############    ##################",
    "##############   #############      ################            ##############    ##################",
  ],
};

const HISTOIRE = [
  { image: "histoire1", teinte: 0xffffff, texte: "Chaque hiver, le petit village de Givrebourg brillait de mille lumières. Les enfants dansaient autour du grand sapin." },
  { image: "histoire2", teinte: 0xffffff, texte: "Mais une nuit, le Grand Éteigneur est arrivé. D'un seul souffle, il a aspiré toute la Lumière du village." },
  { image: "histoire3", teinte: 0xffffff, texte: "Les fenêtres se sont éteintes une à une. Les enfants ont froid… et Noël approche." },
  { image: "ecran-titre", teinte: 0xffffff, texte: "Toi seul peux les aider. Ramasse les éclats de Lumière, rapporte-les par les cheminées, et rallume Givrebourg !" },
];

// =====================================================================
//  SONS ET MUSIQUE (fabriqués par le code avec Web Audio, aucun fichier)
// =====================================================================
class Sons {
  constructor(gestionnaire) {
    this.ctx = gestionnaire && gestionnaire.context ? gestionnaire.context : null;
    this.musiqueVoulue = true;
    this.minuteur = null;
    this.style = 0;
    if (!this.ctx) return;

    this.sortie = this.ctx.createGain();
    this.sortie.gain.value = 0.6;
    this.sortie.connect(this.ctx.destination);

    this.sortieMusique = this.ctx.createGain();
    this.sortieMusique.gain.value = 0.35;
    this.sortieMusique.connect(this.sortie);

    // 1 seconde de bruit blanc, pour les sons de neige, de chocs…
    const taille = this.ctx.sampleRate;
    this.bruitBuffer = this.ctx.createBuffer(1, taille, this.ctx.sampleRate);
    const data = this.bruitBuffer.getChannelData(0);
    for (let i = 0; i < taille; i++) data[i] = Math.random() * 2 - 1;
  }

  pret() {
    return this.ctx && this.ctx.state === "running";
  }

  static freq(midi) {
    return 440 * Math.pow(2, (midi - 69) / 12);
  }

  note(f, debut, duree, { type = "sine", vol = 0.2, vers = null, sortie = null } = {}) {
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, debut);
    if (vers) osc.frequency.exponentialRampToValueAtTime(vers, debut + duree);
    gain.gain.setValueAtTime(0.0001, debut);
    gain.gain.linearRampToValueAtTime(vol, debut + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
    osc.connect(gain).connect(sortie || this.sortie);
    osc.start(debut);
    osc.stop(debut + duree + 0.05);
  }

  bruit(debut, duree, vol, filtre = "lowpass", frequence = 1000) {
    const source = this.ctx.createBufferSource();
    source.buffer = this.bruitBuffer;
    const f = this.ctx.createBiquadFilter();
    f.type = filtre;
    f.frequency.value = frequence;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, debut);
    gain.gain.exponentialRampToValueAtTime(0.0001, debut + duree);
    source.connect(f).connect(gain).connect(this.sortie);
    source.start(debut);
    source.stop(debut + duree + 0.05);
  }

  jouer(nom) {
    if (!this.pret()) return;
    const t = this.ctx.currentTime;
    const F = Sons.freq;
    switch (nom) {
      case "saut":
        this.note(330, t, 0.14, { type: "square", vol: 0.06, vers: 660 });
        break;
      case "eclat":
        this.note(F(88), t, 0.1, { type: "triangle", vol: 0.14 });
        this.note(F(93), t + 0.06, 0.18, { type: "sine", vol: 0.14 });
        break;
      case "ecrase":
        this.bruit(t, 0.12, 0.35, "lowpass", 900);
        this.note(220, t, 0.14, { type: "square", vol: 0.08, vers: 70 });
        break;
      case "aie":
        this.note(520, t, 0.35, { type: "sawtooth", vol: 0.1, vers: 110 });
        break;
      case "pique":
        this.bruit(t, 0.18, 0.12, "highpass", 1500);
        this.note(700, t, 0.16, { type: "sine", vol: 0.1, vers: 180 });
        break;
      case "atterrissage":
        this.bruit(t, 0.16, 0.45, "lowpass", 380);
        break;
      case "casse":
        this.bruit(t, 0.22, 0.3, "highpass", 2200);
        this.note(1900, t, 0.12, { type: "triangle", vol: 0.1, vers: 800 });
        break;
      case "ressort":
        this.note(170, t, 0.3, { type: "sine", vol: 0.22, vers: 950 });
        break;
      case "livrer":
        [74, 78, 81, 86, 90].forEach((n, i) => {
          this.note(F(n), t + i * 0.08, 0.7, { type: "sine", vol: 0.13 });
          this.note(F(n + 12), t + i * 0.08, 0.4, { type: "triangle", vol: 0.04 });
        });
        break;
      case "victoire":
        [72, 76, 79, 84, 79, 84, 88].forEach((n, i) => {
          this.note(F(n), t + i * 0.11, 0.6, { type: "triangle", vol: 0.12 });
        });
        break;
      case "perdu":
        [67, 63, 60, 55].forEach((n, i) => this.note(F(n), t + i * 0.2, 0.35, { type: "triangle", vol: 0.12 }));
        break;
      case "lancer":
        this.bruit(t, 0.12, 0.12, "bandpass", 1200);
        break;
      case "vent":
        this.bruit(t, 2.2, 0.18, "bandpass", 500);
        this.bruit(t + 0.3, 1.8, 0.1, "bandpass", 900);
        break;
      case "craque":
        this.note(2400, t, 0.08, { type: "triangle", vol: 0.08, vers: 1800 });
        this.note(2000, t + 0.1, 0.08, { type: "triangle", vol: 0.08, vers: 1500 });
        break;
      case "fusee":
        this.note(90, t, 0.5, { type: "sawtooth", vol: 0.07, vers: 420 });
        this.bruit(t, 1.1, 0.22, "bandpass", 700);
        this.bruit(t + 0.4, 1.4, 0.12, "lowpass", 300);
        break;
      case "clic":
        this.note(880, t, 0.06, { type: "sine", vol: 0.1 });
        break;
      case "texte":
        this.note(1200 + Math.random() * 200, t, 0.03, { type: "sine", vol: 0.025 });
        break;
    }
  }

  // Petite boîte à musique d'hiver (mélodie originale, en boucle)
  demarrerMusique() {
    if (!this.ctx) return;
    this.ctx.resume();
    if (this.minuteur || !this.musiqueVoulue) return;

    const melodie = [
      74, null, 77, 81, 79, null, 77, 76, 74, null, 72, 74, 76, null, null, null,
      77, null, 81, 84, 83, null, 81, 79, 77, 79, 81, 77, 76, null, 74, null,
      74, null, 77, 81, 79, null, 77, 76, 74, null, 72, 74, 69, null, null, null,
      70, null, 74, 77, 76, null, 74, 72, 74, null, null, null, null, null, null, null,
    ];
    const basses = [50, 46, 48, 45, 50, 46, 45, 50];
    let pas = 0;
    let prochain = this.ctx.currentTime + 0.1;
    const M = this.sortieMusique;
    const F = Sons.freq;

    this.minuteur = setInterval(() => {
      while (prochain < this.ctx.currentTime + 0.4) {
        // Le style peut changer à tout moment : on le relit à chaque note
        const style = this.style;
        const croche = 60 / [92, 84, 108, 100, 76, 138][style] / 2;
        const i = pas % melodie.length;
        const n = melodie[i];
        const b = basses[Math.floor(i / 8) % basses.length];
        const t = prochain;
        if (style === 0) {
          // Niveau 1 : la boîte à musique d'origine
          if (n) {
            this.note(F(n), t, croche * 2.6, { type: "sine", vol: 0.16, sortie: M });
            this.note(F(n + 12), t, croche * 1.2, { type: "triangle", vol: 0.03, sortie: M });
          }
          if (i % 4 === 0) this.note(F(b), t, croche * 3.5, { type: "triangle", vol: 0.12, sortie: M });
        } else if (style === 1) {
          // Niveau 2 : cloches de glace, un octave plus haut, avec un long écho
          if (n) {
            this.note(F(n), t, croche * 3.5, { type: "sine", vol: 0.13, sortie: M });
            this.note(F(n + 24), t, croche * 4, { type: "sine", vol: 0.035, sortie: M });
            this.note(F(n), t + croche * 3, croche * 2, { type: "sine", vol: 0.04, sortie: M });
          }
          if (i % 8 === 0) this.note(F(b), t, croche * 7, { type: "sine", vol: 0.1, sortie: M });
          if (i % 2 === 1) this.note(F(86 + (i % 6)), t, croche * 0.8, { type: "sine", vol: 0.015, sortie: M });
        } else if (style === 2) {
          // Niveau 3 : plus nerveux, basse qui pulse et souffle de vent rythmé
          if (n) {
            this.note(F(n), t, croche * 1.6, { type: "triangle", vol: 0.14, sortie: M });
            this.note(F(n - 12), t, croche * 1.2, { type: "square", vol: 0.018, sortie: M });
          }
          if (i % 2 === 0) this.note(F(b - 12 + (i % 4 === 2 ? 12 : 0)), t, croche * 0.9, { type: "triangle", vol: 0.13, sortie: M });
          if (i % 4 === 2) this.bruit(t, 0.06, 0.04, "highpass", 6000);
        } else if (style === 4) {
          // Atelier secret : boîte à musique mécanique un peu fausse, tic-tac d'horloge et engrenages
          if (n) {
            this.note(F(n - 12), t, croche * 2.4, { type: "triangle", vol: 0.12, vers: F(n - 12) * 0.985, sortie: M });
            this.note(F(n + 7), t + croche * 0.5, croche * 0.6, { type: "sine", vol: 0.025, sortie: M });
          }
          this.bruit(t, 0.025, i % 2 ? 0.035 : 0.06, "highpass", i % 2 ? 5000 : 3000);
          if (i % 8 === 0) this.note(F(b - 12), t, croche * 8, { type: "sawtooth", vol: 0.035, sortie: M });
          if (i % 16 === 6) this.bruit(t, 0.25, 0.08, "bandpass", 400);
          if (i % 16 === 7) this.bruit(t, 0.18, 0.06, "bandpass", 650);
        } else if (style === 5) {
          // Boss : rapide et sombre, basse qui martèle, grosse caisse, caisse claire et cloche d'alarme
          if (n) this.note(F(n - 12), t, croche * 1.1, { type: "square", vol: 0.045, sortie: M });
          if (n && i % 2 === 0) this.note(F(n), t, croche * 0.9, { type: "triangle", vol: 0.08, sortie: M });
          this.note(F(b - 12 + (i % 2 ? 7 : 0)), t, croche * 0.8, { type: "sawtooth", vol: 0.06, sortie: M });
          if (i % 4 === 0) this.note(150, t, 0.25, { type: "sine", vol: 0.35, vers: 45, sortie: M });
          if (i % 4 === 2) this.bruit(t, 0.12, 0.12, "highpass", 1800);
          if (i % 32 === 0) [b + 24, b + 27, b + 31].forEach((x) => this.note(F(x), t, croche * 6, { type: "sine", vol: 0.04, sortie: M }));
        } else {
          // Niveau 4 : version de fête, accords et grelots
          if (n) {
            this.note(F(n), t, croche * 2.2, { type: "triangle", vol: 0.13, sortie: M });
            this.note(F(n - 4), t, croche * 2.2, { type: "sine", vol: 0.06, sortie: M });
          }
          if (i % 4 === 0) this.note(F(b), t, croche * 1.6, { type: "triangle", vol: 0.13, sortie: M });
          if (i % 4 === 2) [b + 12, b + 16, b + 19].forEach((x) => this.note(F(x), t, croche * 1.2, { type: "sine", vol: 0.035, sortie: M }));
          if (i % 2 === 0) this.bruit(t, 0.08, 0.05, "highpass", 7000);
        }
        prochain += croche;
        pas++;
      }
    }, 100);
  }

  // 0 = village, 1 = steppe, 2 = vent, 3 = fête, 4 = atelier secret, 5 = boss
  changerStyle(n) {
    this.style = Math.max(0, Math.min(5, n));
  }

  arreterMusique() {
    clearInterval(this.minuteur);
    this.minuteur = null;
  }

  basculerMusique() {
    this.musiqueVoulue = !this.musiqueVoulue;
    if (this.musiqueVoulue) this.demarrerMusique();
    else this.arreterMusique();
  }
}

let sons = null;

// Petit outil : un texte joli avec ombre
function texte(scene, x, y, contenu, taille, couleur = CREME, police = POLICE) {
  return scene.add
    .text(x, y, contenu, {
      fontFamily: police,
      fontSize: `${taille}px`,
      color: couleur,
      align: "center",
      stroke: "#140F22",
      strokeThickness: Math.max(3, Math.round(taille / 9)),
    })
    .setShadow(0, 4, "#000000", 8, true, true);
}

// Neige qui tombe devant l'écran
function neige(scene, profondeur = 42, vent = 0) {
  return scene.add
    .particles(0, 0, "flocon", {
      x: { min: -100, max: L_ECRAN + 100 },
      y: -20,
      lifespan: 12000,
      speedY: { min: 40, max: 110 },
      speedX: { min: vent - 25, max: vent + 25 },
      scale: { min: 0.3, max: 1 },
      alpha: { min: 0.3, max: 0.85 },
      frequency: 90,
    })
    .setScrollFactor(0)
    .setDepth(profondeur);
}

// Sol dessiné par le code, différent pour chaque niveau (3 variantes de dessus, 2 de dessous)
//  0 village : pavés ronds   1 steppe : terre gelée et veines de glace
//  2 falaises : roche en couches   3 grande place : dalles
function creerTexturesSol(scene, n) {
  if (scene.textures.exists(`sol${n}-0`)) return;
  let graine = 17 + n * 31;
  const hasard = () => {
    graine = (graine * 9301 + 49297) % 233280;
    return graine / 233280;
  };
  const corps = (c, v) => {
    const fonds = ["#231b32", "#1b2034", "#261d30", "#2a1f33"];
    c.fillStyle = fonds[n];
    c.fillRect(0, 0, 64, 64);
    if (n === 0) {
      for (let y = 4; y < 64; y += 16) {
        for (let x = (y / 16) % 2 ? -8 : 0; x < 64; x += 18) {
          c.fillStyle = hasard() < 0.5 ? "#2f2742" : "#2a2240";
          c.beginPath();
          c.ellipse(x + 8, y + 6, 8 + hasard() * 2, 6, 0, 0, Math.PI * 2);
          c.fill();
        }
      }
    } else if (n === 1) {
      c.strokeStyle = "rgba(140,200,240,0.25)";
      c.lineWidth = 2;
      c.beginPath();
      let y = 20 + hasard() * 30;
      c.moveTo(0, y);
      for (let x = 8; x <= 64; x += 8) c.lineTo(x, (y += (hasard() - 0.5) * 12));
      c.stroke();
      for (let k = 0; k < 4; k++) {
        c.fillStyle = "#2a3048";
        c.beginPath();
        c.ellipse(hasard() * 64, 10 + hasard() * 54, 4 + hasard() * 4, 3, 0, 0, Math.PI * 2);
        c.fill();
      }
    } else if (n === 2) {
      for (let y = 0; y < 64; y += 13) {
        c.fillStyle = (y / 13) % 2 ? "#2f2539" : "#261d30";
        c.fillRect(0, y + hasard() * 3, 64, 9);
      }
      c.strokeStyle = "#17111f";
      c.lineWidth = 2;
      c.beginPath();
      const x0 = 10 + hasard() * 44;
      c.moveTo(x0, 18);
      c.lineTo(x0 + 6, 34);
      c.lineTo(x0 - 2, 50);
      c.stroke();
    } else {
      c.strokeStyle = "#1a1322";
      c.lineWidth = 3;
      for (let y = 0; y < 64; y += 21) {
        c.beginPath(); c.moveTo(0, y); c.lineTo(64, y); c.stroke();
        const dec = (y / 21) % 2 ? 16 : 0;
        for (let x = dec; x < 64; x += 32) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + 21); c.stroke(); }
      }
      c.fillStyle = "rgba(255,190,120,0.05)";
      c.fillRect(0, 0, 64, 64);
    }
    // ombre en bas de la case
    const d = c.createLinearGradient(0, 0, 0, 64);
    d.addColorStop(0, "rgba(0,0,0,0)");
    d.addColorStop(1, "rgba(0,0,0,0.18)");
    c.fillStyle = d;
    c.fillRect(0, 0, 64, 64);
  };
  for (let v = 0; v < 3; v++) {
    const t = scene.textures.createCanvas(`sol${n}-${v}`, 64, 64);
    const c = t.getContext();
    corps(c, v);
    // Chapeau de neige ondulé (forme différente pour chaque variante)
    c.fillStyle = "#cfd9ef";
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(64, 0);
    for (let x = 64; x >= 0; x -= 4) c.lineTo(x, 13 + Math.sin(x / 9 + v * 2.1) * 3 + Math.sin(x / 4 + v) * 1.2);
    c.closePath();
    c.fill();
    c.fillStyle = "#eef4ff";
    c.fillRect(0, 0, 64, 7);
    c.fillStyle = "rgba(255,255,255,0.9)";
    c.fillRect(6 + v * 14, 2, 12, 2);
    t.refresh();
  }
  for (let v = 0; v < 2; v++) {
    const t = scene.textures.createCanvas(`terre${n}-${v}`, 64, 64);
    corps(t.getContext(), v);
    t.refresh();
  }
}

// Une touche de clavier dessinée (fond clair, lettre sombre), pour la distinguer du texte
// Traîneau-fusée : le traîneau du jeu + un réacteur en cuivre dessiné par le code
// Modèles de maisons peintes (coordonnées dans une image) : cheminée (cx, haut), sol, rebords [x1, x2, y]
const MAISONS = {
  "maison-d1": { cx: 322, haut: 62, sol: 360, echelle: 0.9, rebords: [], toits: [[85, 290, 88], [360, 420, 128]] },
  "maison-d2": { cx: 230, haut: 68, sol: 520, echelle: 0.85, rebords: [[78, 160, 232], [80, 190, 357], [420, 470, 357]], toits: [[262, 345, 92], [118, 200, 140]] },
  "maison-d3": { cx: 245, haut: 62, sol: 600, echelle: 0.85, rebords: [[60, 190, 242], [290, 370, 337], [45, 180, 442]], toits: [[110, 300, 110]] },
  "maison-d4": { cx: 268, haut: 55, sol: 430, echelle: 0.9, rebords: [[175, 380, 292], [120, 245, 372]], toits: [[65, 235, 74]] },
  "maison-d5": { cx: 430, haut: 55, sol: 450, echelle: 0.8, rebords: [], toits: [[45, 250, 272], [235, 400, 174], [455, 560, 76]] },
};

function creerTextureFusee(scene) {
  if (scene.textures.exists("traineau-fusee")) return;
  const img = scene.textures.get("traineau").getSourceImage();
  const D = 48;
  const tex = scene.textures.createCanvas("traineau-fusee", img.width + D, img.height);
  const c = tex.getContext();
  // Ailerons
  c.fillStyle = "#1a1430";
  c.beginPath(); c.moveTo(14, 64); c.lineTo(30, 44); c.lineTo(46, 44); c.lineTo(40, 64); c.fill();
  c.beginPath(); c.moveTo(14, 82); c.lineTo(26, 96); c.lineTo(40, 96); c.lineTo(40, 82); c.fill();
  // Corps du réacteur
  const g = c.createLinearGradient(0, 60, 0, 86);
  g.addColorStop(0, "#5a5680"); g.addColorStop(0.45, "#2a2440"); g.addColorStop(1, "#140f22");
  c.fillStyle = g;
  c.beginPath(); c.moveTo(10, 62); c.lineTo(84, 62); c.arc(84, 73, 11, -Math.PI / 2, Math.PI / 2); c.lineTo(10, 84); c.fill();
  // Tuyère
  c.fillStyle = "#140f22";
  c.beginPath(); c.moveTo(0, 58); c.lineTo(12, 64); c.lineTo(12, 82); c.lineTo(0, 88); c.fill();
  c.fillStyle = "#ffb040"; c.fillRect(0, 62, 3, 22);
  // Bagues de cuivre
  c.fillStyle = "#c8803a";
  [22, 40, 58].forEach((x) => c.fillRect(x, 62, 5, 22));
  c.fillStyle = "#f0c070";
  [22, 40, 58].forEach((x) => c.fillRect(x, 63, 5, 3));
  // Le traîneau par-dessus
  c.drawImage(img, D, 0);
  // Petite tuyère avant (rétrofusée du retour)
  c.fillStyle = "#140f22"; c.fillRect(img.width + D - 10, 74, 10, 12);
  c.fillStyle = "#c8803a"; c.fillRect(img.width + D - 3, 76, 3, 8);
  tex.refresh();
}

function touche(scene, x, y, nom, taille = 26) {
  // Dans le style du jeu : touche sombre bordée d'or, lettre dorée, un peu de neige posée dessus
  const t = scene.add.text(0, 0, nom, { fontFamily: POLICE_TITRE, fontSize: `${taille}px`, color: OR }).setOrigin(0.5);
  t.setShadow(0, 0, "rgba(245,196,107,0.6)", 8, false, true);
  const h = taille + 18;
  const l = Math.max(h, t.width + 24);
  const g = scene.add.graphics();
  g.fillStyle(0x07050d).fillRoundedRect(-l / 2, -h / 2 + 4, l, h, 9); // épaisseur de la touche
  g.fillStyle(0x221a36).fillRoundedRect(-l / 2, -h / 2, l, h - 2, 9);
  g.lineStyle(2, 0xf5c46b, 0.85).strokeRoundedRect(-l / 2, -h / 2, l, h - 2, 9);
  g.fillStyle(0xe8eefc, 0.9).fillEllipse(-l / 2 + 10, -h / 2 + 2, 16, 6);
  const c = scene.add.container(x, y, [g, t]);
  c.largeur = l;
  return c;
}

// Ligne de texte où chaque [X] devient une touche dessinée.  Ex : "[←] [→] pour courir"
// Plusieurs lignes séparées par \n. Renvoie un conteneur centré sur (x, y).
function texteTouches(scene, x, y, contenu, taille = 26, couleur = CREME) {
  const c = scene.add.container(x, y);
  const lignes = contenu.split("\n");
  const hLigne = taille + 36;
  let largeurMax = 0;
  lignes.forEach((ligne, i) => {
    const morceaux = ligne.split(/(\[[^\]]+\])/).filter((m) => m !== "");
    const objets = [];
    let lx = 0;
    morceaux.forEach((m) => {
      let o;
      if (m.startsWith("[")) {
        o = touche(scene, 0, 0, m.slice(1, -1), taille - 2);
        o.x = lx + o.largeur / 2;
        lx += o.largeur + 6;
      } else {
        o = texte(scene, lx, 0, m, taille, couleur).setOrigin(0, 0.5);
        lx += o.width + 6;
      }
      objets.push(o);
    });
    const dy = (i - (lignes.length - 1) / 2) * hLigne;
    objets.forEach((o) => { o.x -= lx / 2; o.y = dy; c.add(o); });
    largeurMax = Math.max(largeurMax, lx);
  });
  c.largeur = largeurMax;
  c.hauteur = lignes.length * hLigne;
  return c;
}

// =====================================================================
//  CHARGEMENT
// =====================================================================
class Chargement extends Phaser.Scene {
  constructor() {
    super("chargement");
  }

  preload() {
    const barre = this.add.rectangle(L_ECRAN / 2 - 300, H_ECRAN / 2, 4, 16, 0xf5c46b).setOrigin(0, 0.5);
    this.add.rectangle(L_ECRAN / 2, H_ECRAN / 2, 608, 24).setStrokeStyle(2, 0xf4eedd);
    texte(this, L_ECRAN / 2, H_ECRAN / 2 - 60, "Chargement de la Lumière…", 32).setOrigin(0.5);
    this.load.on("progress", (p) => (barre.width = 600 * p));

    // Décor
    this.load.image("ciel", "images/ciel.png");
    this.load.image("couche-lointaine", "images/couche-lointaine.png");
    this.load.image("couche-proche", "images/couche-proche.png");
    // Fonds panoramiques propres à certains niveaux
    this.load.image("fond-atelier", "images/fond-atelier.jpg");
    // Niveau secret et mini-jeu de la maison (images Gemini)
    this.load.image("fond-atelier2", "images/fond-atelier3.jpg");
    this.load.image("piece-maison", "images/piece-maison.jpg");
    ["plan-atelier-milieu", "atelier-devant-haut", "atelier-devant-bas", "buche", "part-buche", "couteau", "assiette"]
      .forEach((c) => this.load.image(c, "images/" + c + ".png"));
    ["cage", "caisse", "jouets", "etabli", "robot"].forEach((n) => this.load.image("atelier-" + n, "images/atelier-" + n + ".png"));
    this.load.spritesheet("enfants", "images/enfants.png", { frameWidth: 205, frameHeight: 230 });
    this.load.spritesheet("fenetre-enfant", "images/fenetre-enfant.png", { frameWidth: 102, frameHeight: 130 });
    this.load.image("fond-steppe", "images/fond-steppe.jpg");
    this.load.image("fond-falaises", "images/fond-falaises.jpg");
    this.load.image("plan-lac", "images/plan-lac.png");
    this.load.image("plan-barriere", "images/plan-barriere.png");
    this.load.image("plan-ponts", "images/plan-ponts.png");
    this.load.image("plan-poteaux", "images/plan-poteaux.png");
    this.load.image("plan-toits", "images/plan-toits.png");
    this.load.image("plan-marche", "images/plan-marche.png");
    this.load.image("fond-place", "images/fond-place.jpg");
    this.load.image("premier-plan", "images/premier-plan.png");
    this.load.image("ecran-titre", "images/ecran-titre.jpg");
    this.load.image("sol", "images/sol.png");
    this.load.image("terre", "images/terre.png");
    this.load.image("glace", "images/glace.png");
    this.load.image("plateforme", "images/plateforme.png");
    this.load.image("traineau", "images/traineau.png");
    this.load.image("boule", "images/boule.png");
    this.load.spritesheet("boss-combat", "images/boss-combat.png", { frameWidth: 478, frameHeight: 600 });
    this.load.image("jetpack", "images/jetpack.png");
    this.load.image("cadre", "images/cadre.png");
    // (noms en -v2 : les nouvelles images de l'intro, pour ne pas les confondre avec les anciennes)
    this.load.image("histoire1", "images/histoire1-v2.jpg");
    this.load.image("histoire2", "images/histoire2-v2.jpg");
    this.load.image("histoire3", "images/histoire3-v2.jpg");
    this.load.image("atelier-complet", "images/atelier-complet.jpg");

    // Planches d'animation
    this.load.spritesheet("joueur", "images/heros-idle-saut.png", { frameWidth: 56, frameHeight: 56 });
    this.load.spritesheet("joueur-course", "images/heros-course.png", { frameWidth: 56, frameHeight: 56 });
    this.load.spritesheet("ennemi", "images/robot-marche.png", { frameWidth: 56, frameHeight: 56 });
    this.load.spritesheet("piece", "images/eclat-anim.png", { frameWidth: 32, frameHeight: 32 });
    this.load.spritesheet("cheminee", "images/cheminee-anim.png", { frameWidth: 64, frameHeight: 128 });
    this.load.spritesheet("ressort", "images/ressort-anim.png", { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet("bonhomme", "images/bonhomme-lancer.png", { frameWidth: 64, frameHeight: 80 });
    this.load.spritesheet("lutin", "images/lutin-anim.png", { frameWidth: 56, frameHeight: 56 });
    this.load.spritesheet("corbeau", "images/corbeau-vol.png", { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet("icones", "images/icones.png", { frameWidth: 48, frameHeight: 48 });
    this.load.spritesheet("impact", "images/impact-neige.png", { frameWidth: 96, frameHeight: 64 });
    this.load.spritesheet("sapin", "images/sapin-anim.png", { frameWidth: 192, frameHeight: 256 });
    this.load.spritesheet("maison", "images/maison.png", { frameWidth: 256, frameHeight: 256 });
    // Maisons peintes (éteinte / allumée), traîneau-fusée, décor vivant
    [["maison-d1", 465, 380], ["maison-d2", 538, 560], ["maison-d3", 408, 640], ["maison-d4", 412, 470], ["maison-d5", 639, 470]]
      .forEach(([cle, w, h]) => this.load.spritesheet(cle, "images/" + cle + ".png", { frameWidth: w, frameHeight: h }));
    this.load.spritesheet("traineau-fusee", "images/traineau-fusee.png", { frameWidth: 254, frameHeight: 96 });
    this.load.spritesheet("chouette", "images/chouette.png", { frameWidth: 151, frameHeight: 110 });
    this.load.spritesheet("renne", "images/renne.png", { frameWidth: 108, frameHeight: 150 });
    this.load.spritesheet("guirlande", "images/guirlande.png", { frameWidth: 640, frameHeight: 121 });
    this.load.spritesheet("lanterne-celeste", "images/lanterne-celeste.png", { frameWidth: 109, frameHeight: 130 });
    this.load.image("plan-village-loin", "images/plan-village-loin.png");
    ["boite", "panneau", "banc", "bonhomme-deco", "buches", "luge"].forEach((n) => this.load.image("deco-" + n, "images/deco-" + n + ".png"));
    this.load.spritesheet("bloc", "images/bloc-glace.png", { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet("lanterne", "images/lanterne.png", { frameWidth: 96, frameHeight: 144 });
    this.load.spritesheet("etoile", "images/etoile.png", { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet("boule-boss", "images/boule-boss.png", { frameWidth: 64, frameHeight: 64 });
    // Images Gemini du 18/12 : marche du boss, vague de suie, boule de suie, victoire, lac
    this.load.spritesheet("boss-marche", "images/boss-marche.png", { frameWidth: 478, frameHeight: 600 });
    this.load.spritesheet("onde-choc", "images/onde-choc.png", { frameWidth: 171, frameHeight: 170 });
    this.load.spritesheet("boule-suie", "images/boule-suie.png", { frameWidth: 102, frameHeight: 200 });
    this.load.image("ombre-suie", "images/ombre-suie.png");
    this.load.spritesheet("sapin-fin", "images/sapin-fin.png", { frameWidth: 160, frameHeight: 340 });
    this.load.spritesheet("heros-victoire", "images/heros-victoire.png", { frameWidth: 75, frameHeight: 125 });
    this.load.spritesheet("poissons", "images/poissons.png", { frameWidth: 140, frameHeight: 110 });
    this.load.image("fond-lac-vista", "images/fond-lac-vista.jpg");
    // Images Gemini du 18/12 midi : personnages, objets de quête, reliques, vue du sommet des falaises
    this.load.spritesheet("pnj-lampiste", "images/pnj-lampiste.png", { frameWidth: 142, frameHeight: 185 });
    this.load.spritesheet("pnj-facteur", "images/pnj-facteur.png", { frameWidth: 108, frameHeight: 180 });
    this.load.spritesheet("pnj-lina", "images/pnj-lina.png", { frameWidth: 96, frameHeight: 138 });
    ["lanterne", "patins", "lettre", "carte"].forEach((o) => this.load.image("objet-" + o, "images/objet-" + o + ".png"));
    ["bottes", "bouclier", "aimant", "bonnet"].forEach((r) => {
      this.load.image("relique-" + r, "images/relique-" + r + ".png");
      this.load.image("relique-" + r + "-socle", "images/relique-" + r + "-socle.png");
    });
    this.load.image("vista-falaises-a", "images/vista-falaises-a.jpg");
    this.load.image("vista-falaises-b", "images/vista-falaises-b.png");
    this.load.image("vista-falaises-c", "images/vista-falaises-c.png");
    ["village", "place"].forEach((v) => {
      this.load.image("vista-" + v + "-a", "images/vista-" + v + "-a.jpg");
      this.load.image("vista-" + v + "-b", "images/vista-" + v + "-b.png");
      this.load.image("vista-" + v + "-c", "images/vista-" + v + "-c.png");
    });
    this.load.image("poisson-seul", "images/poisson-seul.png");
    this.load.image("carte-monde", "images/carte-monde.jpg");
    this.load.spritesheet("kit-toit", "images/kit-toit.png", { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("kit-mur", "images/kit-mur.png", { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet("kit-balcon", "images/kit-balcon.png", { frameWidth: 80, frameHeight: 80 });
    this.load.spritesheet("heros-lancer", "images/heros-lancer.png", { frameWidth: 56, frameHeight: 56 });
  }

  create() {
    this.creerTextures();
    this.creerAnimations();
    sons = new Sons(this.sound);

    const parametre = new URLSearchParams(window.location.search).get("niveau");
    const niveau = parseInt(parametre, 10);
    if (parametre === "secret") {
      // ?niveau=secret : directement le niveau secret
      this.scene.start("jeu", { niveau: 0, secret: true, vies: 3, score: 0 });
    } else if (niveau === NIVEAUX.length + 1) {
      // ?niveau=5 : directement le boss
      this.scene.start("boss", { vies: 3, score: 0 });
    } else if (niveau >= 1 && niveau <= NIVEAUX.length) {
      this.scene.start("jeu", { niveau: niveau - 1, vies: 3, score: 0 });
    } else {
      this.scene.start("menu");
    }
  }

  // Petites images dessinées par le code (flocons, étincelles, halo)
  creerTextures() {
    const g = this.add.graphics();

    g.fillStyle(0xffffff).fillCircle(4, 4, 4);
    g.generateTexture("flocon", 8, 8);
    g.clear();

    g.fillStyle(0xffd27a).fillCircle(6, 6, 6);
    g.generateTexture("etincelle", 12, 12);
    g.clear();

    // Glaçon
    g.fillStyle(0xbfe3ff).fillTriangle(0, 0, 30, 0, 15, 74);
    g.fillStyle(0xffffff, 0.8).fillTriangle(4, 0, 12, 0, 12, 50);
    g.fillStyle(0xf2f6ff).fillRect(0, 0, 30, 8);
    g.generateTexture("glacon", 30, 76);
    g.clear();

    // Cadeau caché
    g.fillStyle(0xc8323c).fillRoundedRect(2, 14, 40, 30, 4);
    g.fillStyle(0xe04a54).fillRoundedRect(0, 8, 44, 10, 3);
    g.fillStyle(0xf5c46b).fillRect(19, 8, 6, 36).fillEllipse(14, 6, 16, 10).fillEllipse(30, 6, 16, 10);
    g.generateTexture("cadeau", 44, 46);
    g.destroy();

    // Aurore boréale (rubans de lumière, colorés ensuite par le niveau)
    const aurore = this.textures.createCanvas("aurore", 1600, 520);
    const ca = aurore.getContext();
    ca.filter = "blur(18px)";
    for (let r = 0; r < 3; r++) {
      const grad = ca.createLinearGradient(0, 80, 0, 460);
      grad.addColorStop(0, "rgba(255,255,255,0)");
      grad.addColorStop(0.5, `rgba(255,255,255,${0.5 - r * 0.12})`);
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ca.strokeStyle = grad;
      ca.lineWidth = 70 - r * 15;
      ca.beginPath();
      for (let x = -40; x <= 1640; x += 20) {
        const y = 230 + r * 60 + Math.sin(x / 210 + r * 1.7) * 70 + Math.sin(x / 90 + r) * 18;
        if (x === -40) ca.moveTo(x, y);
        else ca.lineTo(x, y);
      }
      ca.stroke();
    }
    aurore.refresh();

    // Mur d'ombre du Grand Éteigneur (opaque à gauche, transparent à droite)
    const ombre = this.textures.createCanvas("ombre", 700, 900);
    const co = ombre.getContext();
    const go = co.createLinearGradient(0, 0, 700, 0);
    go.addColorStop(0, "rgba(10,6,20,1)");
    go.addColorStop(0.6, "rgba(20,10,40,0.85)");
    go.addColorStop(1, "rgba(30,14,60,0)");
    co.fillStyle = go;
    co.fillRect(0, 0, 700, 900);
    ombre.refresh();

    // ---- Sol vivant : eau, banquise, gouffre et petits décors ----
    const toile = (cle, l, h, dessin) => {
      const t = this.textures.createCanvas(cle, l, h);
      dessin(t.getContext(), l, h);
      t.refresh();
    };
    // Eau glacée (se répète en largeur)
    toile("eau", 256, 96, (c, l, h) => {
      const d = c.createLinearGradient(0, 0, 0, h);
      d.addColorStop(0, "#2c4f6e");
      d.addColorStop(0.3, "#1b2f4c");
      d.addColorStop(1, "#0b0f22");
      c.fillStyle = d;
      c.fillRect(0, 6, l, h);
      c.strokeStyle = "rgba(200,235,255,0.85)";
      c.lineWidth = 3;
      c.beginPath();
      for (let x = 0; x <= l; x += 4) {
        const y = 7 + Math.sin((x / l) * Math.PI * 4) * 3;
        x === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
      }
      c.stroke();
      c.fillStyle = "rgba(160,220,255,0.35)";
      for (let i = 0; i < 9; i++) c.fillRect((i * 53) % l, 18 + ((i * 17) % 40), 18 + (i % 3) * 10, 2);
    });
    // Banquise : plaque de glace épaisse qui flotte (le bas est sous l'eau)
    toile("banquise", 128, 52, (c) => {
      c.fillStyle = "#5f86ad";
      c.beginPath();
      c.moveTo(6, 14); c.lineTo(122, 12); c.lineTo(114, 52); c.lineTo(14, 52); c.closePath();
      c.fill();
      c.fillStyle = "#8fb6dc";
      c.beginPath();
      c.moveTo(6, 14); c.lineTo(122, 12); c.lineTo(118, 30); c.lineTo(10, 32); c.closePath();
      c.fill();
      c.fillStyle = "#eef5ff";
      c.beginPath();
      c.moveTo(4, 14); c.quadraticCurveTo(30, 2, 64, 6); c.quadraticCurveTo(100, 0, 124, 12); c.lineTo(122, 18); c.lineTo(6, 20); c.closePath();
      c.fill();
      c.fillStyle = "rgba(255,255,255,0.9)";
      c.fillRect(20, 8, 30, 3);
    });
    // Toit : tuiles sombres avec de la neige dessus
    toile("toit", 64, 64, (c) => {
      c.fillStyle = "#2b2238";
      c.fillRect(0, 0, 64, 64);
      for (let y = 14; y < 64; y += 14) {
        for (let x = (y / 14) % 2 ? -8 : 0; x < 64; x += 16) {
          c.fillStyle = "#3a2f4c";
          c.beginPath();
          c.arc(x + 8, y, 8, 0, Math.PI);
          c.fill();
        }
      }
      c.fillStyle = "#dfe8fb";
      c.beginPath();
      c.moveTo(0, 0); c.lineTo(64, 0);
      for (let x = 64; x >= 0; x -= 4) c.lineTo(x, 12 + Math.sin(x / 7) * 3);
      c.closePath();
      c.fill();
      c.fillStyle = "#f4f8ff";
      c.fillRect(0, 0, 64, 5);
    });
    // Murs de maison : enduit sombre, une fenêtre éteinte ou allumée, une porte
    const mur = (c) => {
      c.fillStyle = "#3a3150";
      c.fillRect(0, 0, 64, 64);
      c.fillStyle = "#332b47";
      for (let y = 0; y < 64; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < 64; x += 32) c.fillRect(x + 2, y + 2, 28, 12);
    };
    toile("mur", 64, 64, mur);
    const fenetre = (allumee) => (c) => {
      mur(c);
      c.fillStyle = "#1a1424";
      c.fillRect(12, 10, 40, 44);
      if (allumee) {
        const d = c.createRadialGradient(32, 32, 2, 32, 32, 30);
        d.addColorStop(0, "#fff0b8");
        d.addColorStop(1, "#f2a640");
        c.fillStyle = d;
      } else c.fillStyle = "#1f2a48";
      c.fillRect(16, 14, 32, 36);
      c.fillStyle = "#1a1424";
      c.fillRect(30, 14, 4, 36);
      c.fillRect(16, 30, 32, 4);
      c.fillStyle = "#e6eeff";
      c.fillRect(10, 52, 44, 6);
    };
    toile("fenetre-off", 64, 64, fenetre(false));
    toile("fenetre-on", 64, 64, fenetre(true));
    toile("porte", 64, 64, (c) => {
      mur(c);
      c.fillStyle = "#1a1424";
      c.beginPath();
      c.moveTo(14, 64); c.lineTo(14, 22); c.quadraticCurveTo(32, 2, 50, 22); c.lineTo(50, 64); c.closePath();
      c.fill();
      c.fillStyle = "#2c2136";
      c.beginPath();
      c.moveTo(19, 64); c.lineTo(19, 24); c.quadraticCurveTo(32, 9, 45, 24); c.lineTo(45, 64); c.closePath();
      c.fill();
      c.fillStyle = "#f5c46b";
      c.fillRect(38, 42, 4, 4);
    });
    // Pointe de toit en spirale (bout des avant-toits)
    toile("pointe", 48, 56, (c) => {
      c.strokeStyle = "#2b2238";
      c.lineWidth = 9;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(4, 52);
      c.quadraticCurveTo(30, 44, 34, 24);
      c.arc(26, 20, 8, 0, Math.PI * 1.6, true);
      c.stroke();
      c.strokeStyle = "#e6eeff";
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(8, 47);
      c.quadraticCurveTo(26, 40, 30, 26);
      c.stroke();
    });
    // Gouffre : dégradé vers le noir
    toile("abime", 16, 256, (c, l, h) => {
      const d = c.createLinearGradient(0, 0, 0, h);
      d.addColorStop(0, "rgba(10,6,22,0)");
      d.addColorStop(0.45, "rgba(10,6,22,0.75)");
      d.addColorStop(1, "rgba(5,3,12,1)");
      c.fillStyle = d;
      c.fillRect(0, 0, l, h);
    });
    // Racines tordues qui sortent de la terre
    toile("racine", 64, 64, (c) => {
      c.strokeStyle = "#3a2c44";
      c.lineCap = "round";
      c.lineWidth = 5;
      c.beginPath(); c.moveTo(10, 0); c.bezierCurveTo(14, 20, 40, 18, 36, 40); c.stroke();
      c.lineWidth = 3;
      c.beginPath(); c.moveTo(36, 40); c.bezierCurveTo(34, 54, 48, 56, 50, 46); c.bezierCurveTo(52, 40, 44, 40, 45, 46); c.stroke();
      c.beginPath(); c.moveTo(22, 18); c.bezierCurveTo(12, 30, 6, 38, 12, 52); c.stroke();
    });
    // Cailloux pris dans la terre
    toile("cailloux", 64, 64, (c) => {
      [[18, 22, 12, 8], [42, 40, 9, 6], [28, 50, 6, 4], [50, 16, 5, 4]].forEach(([x, y, a, b]) => {
        c.fillStyle = "#2f2840";
        c.beginPath(); c.ellipse(x, y, a, b, 0.3, 0, Math.PI * 2); c.fill();
        c.fillStyle = "#4a4262";
        c.beginPath(); c.ellipse(x - 2, y - 2, a * 0.6, b * 0.5, 0.3, 0, Math.PI * 2); c.fill();
      });
    });
    // Cristal de glace qui luit dans la terre
    // Fond du terrier de glace : paroi de terre gelée avec pierres, racines et givre
    toile("terrier-fond", 256, 64, (c) => {
      const grad = c.createLinearGradient(0, 0, 0, 64);
      grad.addColorStop(0, "#241a36"); grad.addColorStop(1, "#140e20");
      c.fillStyle = grad; c.fillRect(0, 0, 256, 64);
      // pierres arrondies
      c.fillStyle = "#2f2544";
      [[18, 44, 14, 9], [70, 50, 18, 10], [128, 40, 12, 8], [176, 48, 20, 11], [232, 42, 13, 9], [100, 20, 10, 7], [205, 16, 11, 7], [40, 14, 9, 6]].forEach(([x, y, rx, ry]) => {
        c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
      });
      c.fillStyle = "rgba(160,150,200,0.18)";
      [[18, 40, 9, 3], [70, 45, 12, 3], [176, 43, 13, 3], [232, 38, 8, 2]].forEach(([x, y, rx, ry]) => {
        c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); c.fill();
      });
      // racines qui pendent du plafond
      c.strokeStyle = "#3a2c48"; c.lineWidth = 2;
      [[30, 22], [88, 16], [150, 26], [196, 14], [244, 20]].forEach(([x, l]) => {
        c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 6, l / 2, x - 2, l); c.stroke();
      });
      // givre le long du plafond
      c.fillStyle = "rgba(200,230,255,0.35)";
      for (let x = 0; x < 256; x += 8) c.fillRect(x, 0, 5, 2 + ((x * 7) % 5));
      // petits points de cristal
      c.fillStyle = "rgba(159,230,255,0.7)";
      [[58, 30], [118, 56], [164, 30], [222, 58], [12, 26]].forEach(([x, y]) => c.fillRect(x, y, 2, 2));
    });
    toile("cristal", 48, 48, (c) => {
      c.fillStyle = "#9fe6ff";
      [[24, 8, 8], [14, 18, 6], [34, 20, 5]].forEach(([x, y, l]) => {
        c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y + 22); c.lineTo(x, y + 30); c.lineTo(x - l, y + 22); c.closePath(); c.fill();
      });
      c.fillStyle = "rgba(255,255,255,0.8)";
      c.fillRect(22, 14, 2, 14);
    });
    // Vieil engrenage enfoui (souvenir du Grand Éteigneur)
    toile("engrenage", 56, 56, (c) => {
      c.translate(28, 28);
      c.fillStyle = "#3b3150";
      for (let i = 0; i < 8; i++) { c.rotate(Math.PI / 4); c.fillRect(-4, -24, 8, 10); }
      c.beginPath(); c.arc(0, 0, 17, 0, Math.PI * 2); c.fill();
      c.fillStyle = "#1a1426";
      c.beginPath(); c.arc(0, 0, 7, 0, Math.PI * 2); c.fill();
    });
    // Congère (petite bosse de neige posée sur le sol)
    toile("congere", 140, 34, (c) => {
      c.fillStyle = "#c9d6ee";
      c.beginPath(); c.ellipse(70, 34, 68, 26, 0, Math.PI, 0); c.fill();
      c.fillStyle = "#eef4ff";
      c.beginPath(); c.ellipse(62, 30, 50, 18, 0, Math.PI, 0); c.fill();
    });
    // Rocher enneigé
    toile("rocher", 90, 60, (c) => {
      c.fillStyle = "#1d1729";
      c.beginPath(); c.moveTo(4, 60); c.lineTo(14, 22); c.lineTo(40, 8); c.lineTo(70, 16); c.lineTo(86, 60); c.closePath(); c.fill();
      c.fillStyle = "#e6eeff";
      c.beginPath(); c.moveTo(12, 26); c.lineTo(40, 6); c.lineTo(72, 15); c.quadraticCurveTo(50, 26, 36, 20); c.quadraticCurveTo(24, 30, 12, 26); c.fill();
    });
    // Buisson sec aux branches en spirale
    toile("buisson", 90, 70, (c) => {
      c.strokeStyle = "#1d1729";
      c.lineCap = "round";
      c.lineWidth = 4;
      [[-0.9, 40], [-0.3, 52], [0.3, 50], [0.9, 38]].forEach(([a, lg]) => {
        const x2 = 45 + Math.sin(a) * lg, y2 = 70 - Math.cos(a) * lg;
        c.beginPath(); c.moveTo(45, 70); c.quadraticCurveTo(45 + Math.sin(a) * lg * 0.3, 40, x2, y2); c.stroke();
        c.beginPath(); c.arc(x2 + (a > 0 ? -5 : 5), y2 + 4, 5, 0, Math.PI * 1.5); c.stroke();
      });
      c.fillStyle = "#e6eeff";
      c.beginPath(); c.ellipse(45, 66, 26, 6, 0, 0, Math.PI * 2); c.fill();
    });
    // Piquet de bois avec un chapeau de neige
    toile("piquet", 60, 80, (c) => {
      c.fillStyle = "#1d1729";
      c.fillRect(8, 14, 10, 66); c.fillRect(40, 20, 10, 60);
      c.fillRect(4, 36, 52, 7); c.fillRect(4, 58, 52, 7);
      c.fillStyle = "#e6eeff";
      c.beginPath(); c.ellipse(13, 14, 8, 5, 0, 0, Math.PI * 2); c.ellipse(45, 20, 8, 5, 0, 0, Math.PI * 2); c.fill();
      c.fillRect(4, 33, 52, 4);
    });
    // Glaçons qui pendent au bord des falaises
    toile("stalactites", 64, 40, (c) => {
      c.fillStyle = "rgba(220,240,255,0.95)";
      [[8, 30], [20, 18], [30, 36], [44, 22], [56, 14]].forEach(([x, h]) => {
        c.beginPath(); c.moveTo(x - 5, 0); c.lineTo(x + 5, 0); c.lineTo(x, h); c.closePath(); c.fill();
      });
    });
    // Assombrissement en bas de l'écran (le dessous du sol recule)
    toile("degrade-bas", 16, 128, (c, l, h) => {
      const d = c.createLinearGradient(0, 0, 0, h);
      d.addColorStop(0, "rgba(8,5,16,0)");
      d.addColorStop(1, "rgba(8,5,16,0.75)");
      c.fillStyle = d;
      c.fillRect(0, 0, l, h);
    });

    // Halo doré (dégradé rond)
    const lueur = this.textures.createCanvas("lueur", 256, 256);
    const ctx = lueur.getContext();
    const grad = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    grad.addColorStop(0, "rgba(255,214,130,1)");
    grad.addColorStop(0.35, "rgba(255,170,70,0.45)");
    grad.addColorStop(1, "rgba(255,150,50,0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    lueur.refresh();
  }

  creerAnimations() {
    const a = this.anims;
    const nums = (cle, start, end) => a.generateFrameNumbers(cle, { start, end });
    a.create({ key: "attente", frames: nums("joueur", 0, 1), frameRate: 3, repeat: -1 });
    a.create({ key: "monte", frames: nums("joueur", 2, 2), frameRate: 1 });
    a.create({ key: "tombe", frames: nums("joueur", 3, 3), frameRate: 1 });
    a.create({ key: "course", frames: nums("joueur-course", 0, 5), frameRate: 12, repeat: -1 });
    a.create({ key: "lancer", frames: nums("heros-lancer", 0, 2), frameRate: 12 });
    a.create({ key: "robot", frames: nums("ennemi", 0, 3), frameRate: 6, repeat: -1 });
    a.create({ key: "eclat", frames: nums("piece", 0, 3), frameRate: 8, repeat: -1 });
    a.create({ key: "cheminee-allume", frames: nums("cheminee", 0, 3), frameRate: 8 });
    a.create({ key: "cheminee-brille", frames: nums("cheminee", 2, 3), frameRate: 4, repeat: -1 });
    a.create({ key: "ressort-detente", frames: a.generateFrameNumbers("ressort", { frames: [1, 2, 0] }), frameRate: 14 });
    a.create({ key: "bonhomme-lancer", frames: nums("bonhomme", 0, 2), frameRate: 6 });
    a.create({ key: "lutin-saut", frames: nums("lutin", 0, 2), frameRate: 6, repeat: -1 });
    a.create({ key: "corbeau-vol", frames: nums("corbeau", 0, 3), frameRate: 8, repeat: -1 });
    a.create({ key: "impact", frames: nums("impact", 0, 3), frameRate: 16 });
    a.create({ key: "sapin-allume", frames: nums("sapin", 0, 3), frameRate: 5 });
  }
}

// =====================================================================
//  MENU
// =====================================================================
class Menu extends Phaser.Scene {
  constructor() {
    super("menu");
  }

  create() {
    const fond = this.add.image(L_ECRAN / 2, H_ECRAN / 2, "ecran-titre").setDisplaySize(L_ECRAN, H_ECRAN);
    if (sons) sons.changerStyle(0);
    this.tweens.add({ targets: fond, scale: fond.scale * 1.04, duration: 14000, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    this.add.rectangle(0, 0, L_ECRAN, H_ECRAN, 0x0d0a18, 0.35).setOrigin(0);
    neige(this);

    const titre = texte(this, L_ECRAN / 2, 210, TITRE, 104, OR, POLICE_TITRE).setOrigin(0.5);
    this.tweens.add({ targets: titre, y: 200, duration: 2200, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    texte(this, L_ECRAN / 2, 310, "Un conte d'hiver à rallumer", 34).setOrigin(0.5);

    this.choix = 0;
    this.boutons = [
      this.creerBouton(L_ECRAN / 2, 520, "Jouer", () => this.jouer()),
      this.creerBouton(L_ECRAN / 2, 620, "Commandes", () => this.commandes()),
    ];
    this.majBoutons();

    texteTouches(this, L_ECRAN / 2, 850, "[↑] [↓] pour choisir   ·   [Entrée] pour valider", 20, "#B8B0D0");

    const k = this.input.keyboard;
    k.on("keydown-UP", () => this.deplacer(-1));
    k.on("keydown-DOWN", () => this.deplacer(1));
    k.on("keydown-Z", () => this.deplacer(-1));
    k.on("keydown-S", () => this.deplacer(1));
    k.on("keydown-ENTER", () => this.valider());
    k.on("keydown-SPACE", () => this.valider());
  }

  creerBouton(x, y, libelle, action) {
    const fond = this.add.rectangle(x, y, 420, 76, 0x1e1a2e, 0.85).setStrokeStyle(3, 0xf5c46b);
    const t = texte(this, x, y, libelle, 40).setOrigin(0.5);
    fond.setInteractive({ useHandCursor: true });
    fond.on("pointerover", () => {
      this.choix = this.boutons.findIndex((b) => b.fond === fond);
      this.majBoutons();
    });
    fond.on("pointerdown", () => {
      sons.jouer("clic");
      action();
    });
    return { fond, t, action };
  }

  majBoutons() {
    this.boutons.forEach((b, i) => {
      const actif = i === this.choix;
      b.fond.setFillStyle(actif ? 0x3a2f5a : 0x1e1a2e, 0.9);
      b.t.setColor(actif ? OR : CREME);
      b.fond.setScale(actif ? 1.05 : 1);
    });
  }

  deplacer(d) {
    if (this.panneau) return;
    this.choix = (this.choix + d + this.boutons.length) % this.boutons.length;
    sons.jouer("clic");
    this.majBoutons();
  }

  valider() {
    if (this.panneau) {
      this.panneau.destroy(true);
      this.panneau = null;
      return;
    }
    sons.jouer("clic");
    this.boutons[this.choix].action();
  }

  jouer() {
    sons.demarrerMusique();
    this.cameras.main.fadeOut(600, 0, 0, 0);
    this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("histoire"));
  }

  commandes() {
    sons.demarrerMusique();
    const lignes = [
      "[←] [→]  ou  [Q] [D] : courir",
      "[↑] , [Z] ou [Espace] : sauter (reste appuyé pour sauter plus haut)",
      "[↓] ou [S] en l'air : SAUT PIQUÉ",
      "Saut piqué sur une cheminée : rendre la Lumière (il faut le nombre d'éclats affiché)",
      "Saut piqué : casse les blocs de glace et bat les bonshommes de neige",
      "[E] : lancer une boule (combat final)",
      "[Échap] : pause    ·    [M] : couper la musique",
    ];
    this.panneau = this.add.container(0, 0);
    const voile = this.add.rectangle(0, 0, L_ECRAN, H_ECRAN, 0x0d0a18, 0.85).setOrigin(0);
    const fond = this.add.rectangle(L_ECRAN / 2, H_ECRAN / 2, 1200, 680, 0x140f22, 0.97).setStrokeStyle(3, 0xf5c46b);
    const titre = texte(this, L_ECRAN / 2, 170, "Commandes", 52, OR, POLICE_TITRE).setOrigin(0.5);
    const corps = texteTouches(this, L_ECRAN / 2, 455, lignes.join("\n"), 28);
    const fin = texteTouches(this, L_ECRAN / 2, 740, "[Entrée] pour revenir", 22, "#B8B0D0");
    this.panneau.add([voile, fond, titre, corps, fin]);
    fond.setInteractive().on("pointerdown", () => this.valider());
  }
}

// =====================================================================
//  HISTOIRE (intro)
// =====================================================================
class Histoire extends Phaser.Scene {
  constructor() {
    super("histoire");
  }

  create() {
    this.page = -1;
    this.image = this.add.image(L_ECRAN / 2, H_ECRAN / 2, "ecran-titre").setDisplaySize(L_ECRAN, H_ECRAN);
    neige(this);

    this.add.image(L_ECRAN / 2, 760, "cadre").setDisplaySize(1340, 250).setDepth(50);
    this.texte = texte(this, 200, 680, "", 34).setOrigin(0, 0).setDepth(51).setAlign("left").setWordWrapWidth(1220);
    this.suite = texte(this, 1400, 832, "Espace ▶", 22, OR).setOrigin(1, 0.5).setDepth(51);
    this.tweens.add({ targets: this.suite, alpha: 0.3, duration: 600, yoyo: true, repeat: -1 });
    texte(this, 1560, 40, "Échap : passer", 20, "#B8B0D0").setOrigin(1, 0.5).setDepth(51);

    this.cameras.main.fadeIn(600);
    this.pageSuivante();

    const avancer = () => this.avancer();
    this.input.keyboard.on("keydown-SPACE", avancer);
    this.input.keyboard.on("keydown-ENTER", avancer);
    this.input.on("pointerdown", avancer);
    this.input.keyboard.on("keydown-ESC", () => this.commencer());
  }

  avancer() {
    if (this.ecriture && this.ecriture.getProgress() < 1) {
      this.ecriture.remove();
      this.ecriture = null;
      this.texte.setText(HISTOIRE[this.page].texte);
      return;
    }
    this.pageSuivante();
  }

  pageSuivante() {
    this.page++;
    if (this.page >= HISTOIRE.length) return this.commencer();
    const p = HISTOIRE[this.page];

    this.image.setTexture(p.image).setDisplaySize(L_ECRAN, H_ECRAN).setTint(p.teinte).setAlpha(0);
    const echelle = this.image.scale;
    this.tweens.add({ targets: this.image, alpha: 1, duration: 500 });
    this.tweens.add({ targets: this.image, scale: echelle * 1.06, duration: 9000 });

    this.texte.setText("");
    let i = 0;
    this.ecriture = this.time.addEvent({
      delay: 28,
      repeat: p.texte.length - 1,
      callback: () => {
        i++;
        this.texte.setText(p.texte.slice(0, i));
        if (i % 3 === 0) sons.jouer("texte");
      },
    });
  }

  commencer() {
    if (this.fini) return;
    this.fini = true;
    this.cameras.main.fadeOut(500, 0, 0, 0);
    this.cameras.main.once("camerafadeoutcomplete", () => (["secret-vu", "carte", ...RELIQUES.map((r) => "pouvoir-" + r.cle), ...Object.values(QUETES).map((q) => "quete-" + q.id), ...[0, 1, 2, 3].map((n) => "niveau-fini-" + n), "bouclier-temp", "boussole"].forEach((k) => this.registry.remove(k)), this.scene.start("jeu", { niveau: 0, vies: 3, score: 0 })));
  }
}

// =====================================================================
//  LE JEU (un niveau)
// =====================================================================
class Jeu extends Phaser.Scene {
  constructor() {
    super("jeu");
  }

  init(data) {
    this.numero = data.niveau || 0;
    this.secret = !!data.secret;
    this.vies = data.vies || 3;
    this.scoreDepart = data.score || 0;
    this.score = this.scoreDepart;
    this.lumiereDepart = data.lumiere || 0; // la Lumière gardée d'un niveau à l'autre
  }

  create() {
    this.def = this.secret ? NIVEAU_SECRET : NIVEAUX[this.numero];
    if (sons) sons.changerStyle(this.secret ? 4 : this.numero);
    creerTexturesSol(this, this.numero);
    this.carte = this.secret ? this.def.carte : ajouterCoffres(this.def.carte);
    this.largeur = this.carte[0].length * CASE;
    this.hauteur = this.carte.length * CASE;

    this.finie = false;
    this.enPause = false;
    this.pique = false;
    this.invincible = false;
    this.surGlace = false;
    this.sautEnCours = false;
    this.tempsSol = 0;
    this.tempsAppuiSaut = -1000;
    this.eclats = 0;
    this.maisons = 0;
    this.chaleur = 0;
    this.astuceBonhomme = false;

    this.creerDecor();
    this.creerNiveau();
    this.creerProfondeur();
    this.creerCielVivant();
    this.creerJoueur();
    this.creerCollisions();
    this.creerEffets();
    this.creerInterface();
    // Pouvoirs gagnés dans l'atelier secret
    this.bouclierPret = !!this.registry.get("pouvoir-bouclier");
    this.anneauBouclier = this.add.circle(0, 0, 38).setStrokeStyle(4, 0xffd27a, 0.9).setDepth(21).setAlpha(this.bouclierPret ? 0.8 : 0);
    this.doubleFait = false;
    this.poserReliques();
    this.afficherPouvoirs();
    this.enDialogue = false;
    this.poserQuete();
    this.poserPonts();
    this.creerObscurite();
    // Achats de la boutique pour ce niveau
    if (this.registry.get("bouclier-temp")) { this.registry.remove("bouclier-temp"); this.bouclierPret = true; this.anneauBouclier.setAlpha(0.8); }
    this.fleche = null;
    if (this.registry.get("boussole") && !this.secret) {
      this.registry.remove("boussole");
      this.fleche = texte(this, 0, 0, "➜", 40, OR, POLICE_TITRE).setOrigin(0.5).setDepth(31);
    }
    this.creerTouches();
    this.appliquerChaleur(0);
    this.afficherTitreNiveau();
    this.creerMecaniques();

    this.cameras.main.fadeIn(500);
    this.preparerPanoramas();
    // Les milliers de traits des bords de falaise sont figés une fois pour toutes dans des images
    if (this.grapheFalaises && this.grapheFalaises.active) this.cuireGraphics(this.grapheFalaises, 9 * CASE - 40, this.hauteur + 80);
  }

  // ---------- Passages contemplatifs : la caméra recule pour montrer le grand décor ----------
  // Trois caméras : le fond (ciel, panorama) et l'interface restent fixes, seul le monde recule.
  preparerPanoramas() {
    this.poissonsSauteurs = null;
    this.panoActif = null;
    this.textePanoVu = false;
    this.camFond = this.camUI = null;
    if (!this.def.panoramas || this.secret) return;
    const main = this.cameras.main;
    this.camFond = this.cameras.add(0, 0, L_ECRAN, H_ECRAN);
    this.camUI = this.cameras.add(0, 0, L_ECRAN, H_ECRAN);
    // Ordre de dessin : fond, monde, interface
    this.cameras.cameras = [this.camFond, main, this.camUI];
    this.camFond.fadeIn(500);
    this.camUI.fadeIn(500);
    // Les effets de la caméra principale (fondus, flashs) s'appliquent aussi au fond et à l'interface
    if (!main.panoBranche) {
      main.panoBranche = true;
      ["fadeOut", "fadeIn", "flash"].forEach((nom) => {
        const original = main[nom].bind(main);
        main[nom] = (...args) => {
          const sc = main.scene;
          [sc.camFond, sc.camUI].forEach((c) => c && sc.cameras.cameras.includes(c) && c[nom](...args));
          return original(...args);
        };
      });
    }
    // Bandes noires de cinéma (interface)
    // Paysage peint du passage contemplatif (invisible tant qu'on n'y est pas)
    this.vistas = [];
    const zv = this.def.panoramas.find((z) => z.vista || z.couches);
    if (zv) {
      this.vistaZone = zv;
      // Un seul grand paysage (lac), ou plusieurs calques qui glissent à des vitesses différentes (falaises)
      const couches = zv.couches || [{ cle: zv.vista, y: -30, origineY: 0, amplitude: 800, centre: 1300 }];
      couches.forEach((c, i) => {
        if (!this.textures.exists(c.cle)) return;
        const im = this.add.image(c.centre || L_ECRAN / 2, c.y, c.cle).setOrigin(0.5, c.origineY).setScrollFactor(0)
          .setScale(c.echelle || 1).setDepth(zv.couches ? -6.9 + i * 0.03 : -9.75).setAlpha(0);
        im.setData("couche", c);
        // Les calques passent devant le ciel et les plans lointains du niveau (au-dessus de la brume du fond)
        if (this.fond && !zv.couches) im.setTint(this.fond.tintTopLeft);
        this.vistas.push(im);
      });
    }
    this.vista = this.vistas[0] || null;
    // Poissons de lumière sous la glace du lac
    this.creerPoissons();
    this.bandes = [-80, H_ECRAN].map((y) => this.add.rectangle(0, y, L_ECRAN, 80, 0x07050d).setOrigin(0).setScrollFactor(0).setDepth(150).setData("y0", y));
    this.trierCameras();
  }

  // Chaque objet n'est dessiné que par sa caméra
  trierCameras() {
    if (!this.camFond) return;
    const main = this.cameras.main;
    const bitFond = this.camFond.id, bitMain = main.id, bitUI = this.camUI.id;
    this.children.list.forEach((o) => {
      const fixe = o.scrollFactorX === 0 && o.scrollFactorY === 0;
      if (!fixe) o.cameraFilter = bitFond | bitUI;
      else if (o.depth < 0) o.cameraFilter = bitMain | bitUI;
      else o.cameraFilter = bitMain | bitFond;
    });
  }

  majPanoramas() {
    if (!this.camFond) return;
    this.trierCameras();
    const cam = this.cameras.main;
    // Le paysage peint glisse doucement pendant la traversée
    if (this.vista && this.vista.alpha > 0 && this.vistaZone) {
      const z = this.vistaZone;
      const p = Phaser.Math.Clamp((cam.midPoint.x - z.de * CASE) / ((z.a - z.de) * CASE), -0.3, 1.3);
      // Plus un calque est proche, plus il glisse vite : c'est ça qui donne la profondeur
      this.vistas.forEach((v) => {
        const c = v.getData("couche");
        v.x = c.centre ? c.centre - p * c.amplitude : L_ECRAN / 2 + (0.5 - p) * c.amplitude;
        if (c.monte) v.y = c.y + (1 - Phaser.Math.Clamp(p, 0, 1)) * c.monte;
      });
    }
    const col = this.joueur.x / CASE;
    const zone = this.finie ? null : this.def.panoramas.find((z) => col >= z.de && col <= z.a);
    if (zone && this.panoActif !== zone) {
      this.panoActif = zone;
      // On laisse de la place au-dessus du monde : le recul montre le ciel, jamais le dessous du sol
      // ...et un peu en dessous, pour que l'eau du lac reste visible au-dessus de la bande noire
      cam.setBounds(0, -700, this.largeur, this.hauteur + 700 + 70);
      cam.zoomTo(zone.zoom || 0.7, 2200, "Sine.easeInOut", true);
      this.bandes.forEach((b) => this.tweens.add({ targets: b, y: b.getData("y0") + (b.getData("y0") < 0 ? 56 : -56), duration: 1200, ease: "Sine.easeInOut" }));
      // L'interface s'efface un peu : on regarde le paysage
      this.elementsInterface = this.children.list.filter((o) => o.scrollFactorX === 0 && o.depth >= 90 && o.depth < 150);
      this.tweens.add({ targets: this.elementsInterface, alpha: 0.2, duration: 800 });
      cam.setFollowOffset(-120, -10);
      // Le grand paysage peint (cascade gelée, aurore, village au loin) apparaît derrière le monde
      if (this.vistas.length) { this.tweens.killTweensOf(this.vistas); this.tweens.add({ targets: this.vistas, alpha: 1, duration: 2400, ease: "Sine.easeInOut" }); }
      if (zone.texte) this.textePanorama(zone.texte);
      this.animerPanorama(zone);
    } else if (!zone && this.panoActif) {
      this.panoActif = null;
      cam.zoomTo(1, 1600, "Sine.easeInOut", true, (c, t) => {
        if (t === 1 && !this.panoActif) cam.setBounds(0, 0, this.largeur, this.hauteur);
      });
      cam.setFollowOffset(0, 0);
      if (this.vistas.length) { this.tweens.killTweensOf(this.vistas); this.tweens.add({ targets: this.vistas, alpha: 0, duration: 2000, ease: "Sine.easeInOut" }); }
      (this.textesPano || []).filter((t) => t.active).forEach((t) => { this.tweens.killTweensOf(t); this.tweens.add({ targets: t, alpha: 0, duration: 500, onComplete: () => t.destroy() }); });
      this.textesPano = [];
      this.bandes.forEach((b) => this.tweens.add({ targets: b, y: b.getData("y0"), duration: 900, ease: "Sine.easeInOut" }));
      this.tweens.add({ targets: (this.elementsInterface || []).filter((o) => o.active), alpha: 1, duration: 800 });
    }
  }

  // Poissons de Lumière : des bancs qui nagent dans le lac, et des poissons qui sautent hors de l'eau.
  // On rebondit sur un poisson qui saute (il sauve même d'une chute dans l'eau) et il donne un éclat.
  creerPoissons() {
    this.poissonsSauteurs = null;
    if (!this.textures.exists("poissons") || !this.eaux) return;
    if (!this.anims.exists("poissons-nage")) this.anims.create({ key: "poissons-nage", frames: this.anims.generateFrameNumbers("poissons", { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    const alea = Phaser.Math.Between;
    this.lacs = this.eaux.filter((e) => e.width >= 6 * CASE);
    this.lacs.forEach((e) => {
      // fond plus sombre sous le lac quand la caméra recule
      this.add.rectangle(e.x, this.hauteur, e.width, 220, 0x0a1426).setOrigin(0).setDepth(20.9);
      const n = Math.max(1, Math.round(e.width / (6 * CASE)));
      for (let i = 0; i < n; i++) {
        const xa = e.x + 50, xb = e.x + e.width - 50;
        const x = xa + (xb - xa) * (i + 0.5) / n;
        const y = e.y + alea(30, 44);
        const halo = this.add.image(x, y, "lueur").setTint(0xffc860).setBlendMode(Phaser.BlendModes.ADD).setScale(0.35, 0.18).setAlpha(0.35).setDepth(21.1);
        const f = this.add.sprite(x, y, "poissons", 0).setScale(alea(40, 48) / 100).setDepth(21.2).setAlpha(0.8)
          .play({ key: "poissons-nage", startFrame: i % 4 });
        const nager = (versDroite) => {
          f.setFlipX(!versDroite);
          const cible = versDroite ? xb : xa;
          this.tweens.add({ targets: [f, halo], x: cible, duration: Math.abs(cible - f.x) / alea(45, 70) * 1000, ease: "Sine.easeInOut", onComplete: () => f.active && nager(!versDroite) });
        };
        nager(i % 2 === 0);
        this.tweens.add({ targets: f, y: y + 5, duration: alea(900, 1400), yoyo: true, repeat: -1, ease: "Sine.inOut" });
      }
    });
    if (!this.lacs.length || !this.textures.exists("poisson-seul")) return;
    this.poissonsSauteurs = this.physics.add.group();
    this.physics.add.overlap(this.joueur, this.poissonsSauteurs, (j, p) => this.toucherPoisson(j, p));
    this.aidePoissonVue = false;
    this.time.addEvent({ delay: 1700, loop: true, callback: () => this.sauterPoisson() });
  }

  sauterPoisson() {
    if (this.finie || !this.poissonsSauteurs) return;
    const j = this.joueur;
    const lac = this.lacs.find((e) => j.x > e.x - 700 && j.x < e.x + e.width + 300);
    if (!lac) return;
    // Le poisson saute plutôt près du héros, pour qu'il puisse s'en servir
    const x = Phaser.Math.Clamp(j.x + Phaser.Math.Between(-60, 420), lac.x + 40, lac.x + lac.width - 40);
    const sens = Math.random() < 0.5 ? -1 : 1;
    const p = this.poissonsSauteurs.create(x, lac.y + 30, "poisson-seul").setDepth(21.5).setScale(0.85);
    p.body.setSize(70, 34).setOffset(15, 8);
    p.setVelocity(sens * Phaser.Math.Between(60, 140), -Phaser.Math.Between(1050, 1200));
    p.setFlipX(sens < 0);
    p.halo = this.add.image(x, p.y, "lueur").setTint(0xffd27a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.35).setAlpha(0.6).setDepth(21.4);
    p.lacY = lac.y;
    this.eclabousser(x, lac.y + 4);
    if (!this.aidePoissonVue && Math.abs(x - j.x) < 700) {
      this.aidePoissonVue = true;
      this.bulle(x, lac.y - 330, "Les poissons de Lumière !\nRebondis dessus", 26, OR);
    }
  }

  eclabousser(x, y) {
    this.add.particles(x, y, "flocon", {
      speedX: { min: -120, max: 120 }, speedY: { min: -320, max: -120 }, gravityY: 900, scale: { start: 1.2, end: 0 },
      tint: [0xd8ecff, 0xffe0a0], lifespan: 600, quantity: 12, emitting: false,
    }).setDepth(21.6).explode(12);
  }

  majPoissons() {
    if (!this.poissonsSauteurs) return;
    this.poissonsSauteurs.getChildren().slice().forEach((p) => {
      // le poisson pique du nez en retombant
      p.setAngle(Phaser.Math.RadToDeg(Math.atan2(p.body.velocity.y, Math.abs(p.body.velocity.x) + 200)) * (p.flipX ? -1 : 1));
      if (p.halo) p.halo.setPosition(p.x, p.y);
      if (p.body.velocity.y > 0 && p.y > p.lacY + 30) {
        this.eclabousser(p.x, p.lacY + 4);
        if (p.halo) p.halo.destroy();
        p.destroy();
      }
    });
  }

  toucherPoisson(j, p) {
    if (p.touche || this.finie) return;
    p.touche = true;
    const dessus = j.body.velocity.y > 0 && j.body.bottom <= p.body.top + 30;
    if (dessus || this.pique) {
      // rebond : le poisson propulse le héros
      j.setVelocityY(-1000);
      this.pique = false;
      this.tempsSol = 0;
    }
    this.lumierePortee = (this.lumierePortee || 0) + 1;
    this.score += 20;
    this.majInterface();
    sons.jouer("eclat");
    this.fxOr.explode(14, p.x, p.y);
    const t = texte(this, p.x, p.y - 30, "+1 Lumière", 24, OR, POLICE_TITRE).setOrigin(0.5).setDepth(60);
    this.tweens.add({ targets: t, y: t.y - 60, alpha: 0, duration: 900, onComplete: () => t.destroy() });
    // il replonge en brillant
    p.body.enable = false;
    if (p.halo) p.halo.destroy();
    this.tweens.add({ targets: p, y: p.lacY + 40, angle: p.flipX ? -70 : 70, alpha: 0.4, duration: 500, ease: "Quad.in", onComplete: () => { this.eclabousser(p.x, p.lacY + 4); p.destroy(); } });
  }

  // Texte poétique : les lignes apparaissent l'une après l'autre en bas de l'écran, puis s'effacent
  textePanorama(lignes) {
    if (this.textePanoVu) return; // une seule fois par partie du niveau
    this.textePanoVu = true;
    // Une ligne à la fois, écrite lettre par lettre dans la bande du bas, comme un conte
    const t = texte(this, L_ECRAN / 2, H_ECRAN - 28, "", 28, CREME, POLICE_TITRE).setOrigin(0.5).setScrollFactor(0).setDepth(151);
    t.setShadow(0, 2, "#000000", 6);
    this.textesPano = [t];
    let i = 0;
    const ecrire = () => {
      if (!t.active || i >= lignes.length) {
        if (t.active) this.tweens.add({ targets: t, alpha: 0, duration: 1200, onComplete: () => t.destroy() });
        return;
      }
      const ligne = lignes[i++];
      t.setAlpha(1).setText("");
      let n = 0;
      this.time.addEvent({
        delay: 45, repeat: ligne.length - 1,
        callback: () => {
          if (!t.active) return;
          t.setText(ligne.slice(0, ++n));
          if (n === ligne.length) this.time.delayedCall(2600, () => {
            if (!t.active) return;
            this.tweens.add({ targets: t, alpha: 0, duration: 500, onComplete: ecrire });
          });
        },
      });
    };
    this.time.delayedCall(1600, ecrire);
  }

  // Le décor s'anime pendant le passage : aurore plus forte, lanternes célestes, rennes, étoile filante
  animerPanorama(zone) {
    const alea = Phaser.Math.Between;
    for (let i = 0; i < 4; i++) {
      this.time.delayedCall(800 + i * 1400, () => {
        const x = alea(150, L_ECRAN - 150);
        const l = this.add.image(x, H_ECRAN + 40, "lueur").setScrollFactor(0).setDepth(-9.1).setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc060).setScale(alea(10, 18) / 100);
        const coeur = this.textures.exists("lanterne-celeste")
          ? this.add.image(x, H_ECRAN + 40, "lanterne-celeste", 1).setScale(alea(14, 24) / 100).setScrollFactor(0).setDepth(-9.05)
          : null;
        const cibles = coeur ? [l, coeur] : [l];
        this.tweens.add({
          targets: cibles, y: alea(60, 260), x: x + alea(-160, 160), duration: alea(9000, 13000), ease: "Sine.out",
          onComplete: () => this.tweens.add({ targets: cibles, alpha: 0, duration: 1500, onComplete: () => cibles.forEach((c) => c.destroy()) })
        });
      });
    }
    // Une grande étoile filante traverse le ciel
    this.time.delayedCall(1800, () => {
      const e = this.add.image(200, 80, "etincelle").setScrollFactor(0).setDepth(-9.4).setBlendMode(Phaser.BlendModes.ADD).setScale(14, 0.6).setAngle(14).setAlpha(0);
      this.tweens.add({ targets: e, x: 1300, y: 360, alpha: { from: 1, to: 0 }, duration: 1600, onComplete: () => e.destroy() });
    });
    // Un troupeau de rennes passe au loin
    if (this.textures.exists("renne") && this.anims.exists("renne-marche")) {
      for (let k = 0; k < 4; k++) {
        const r = this.add.sprite(-80 - k * 80, alea(715, 745), "renne").setOrigin(0.5, 1).setScrollFactor(0).setDepth(-7.6)
          .setScale(alea(30, 38) / 100).setTint(0x2a2444).play({ key: "renne-marche", startFrame: k % 4 });
        this.tweens.add({ targets: r, x: L_ECRAN + 120, duration: 20000 + k * 900, onComplete: () => r.destroy() });
      }
    }
  }

  // ---------- Décor en couches (parallaxe) ----------
  creerDecor() {
    this.ciel = this.add.image(0, 0, "ciel").setOrigin(0).setScrollFactor(0).setDepth(-10);
    this.lointaine = this.add.tileSprite(0, 0, L_ECRAN, H_ECRAN, "couche-lointaine").setOrigin(0).setScrollFactor(0).setDepth(-9);
    this.proche = this.add.tileSprite(0, 0, L_ECRAN, H_ECRAN, "couche-proche").setOrigin(0).setScrollFactor(0).setDepth(-8);
    this.devant = this.add.tileSprite(0, 0, L_ECRAN, H_ECRAN, "premier-plan").setOrigin(0).setScrollFactor(0).setDepth(40);

    const amb = this.def.ambiance;
    // Atelier secret : chaînes qui pendent en haut, engrenages et enclume en bas, devant le jeu
    this.devantHaut = this.devantBas = null;
    if (this.def.atelier && this.textures.exists("atelier-devant-haut")) {
      this.devant.setVisible(false);
      this.devantHaut = this.add.tileSprite(0, -40, L_ECRAN, 520 * 0.8, "atelier-devant-haut").setOrigin(0).setScrollFactor(0).setDepth(40).setTileScale(0.8).setAlpha(0.92);
      this.devantBas = this.add.tileSprite(0, H_ECRAN - 150, L_ECRAN, 340 * 0.8, "atelier-devant-bas").setOrigin(0).setScrollFactor(0).setDepth(40).setTileScale(0.8);
    }
    // Niveau avec son propre fond panoramique : il remplace le ciel ET les couches du village
    this.fond = null;
    if (amb.fond) {
      // L'horizon de l'image est remonté pour que les montagnes dépassent du sol
      const hFond = this.textures.get(amb.fond).getSourceImage().height;
      this.fond = this.add.tileSprite(0, H_ECRAN - hFond, L_ECRAN, hFond, amb.fond).setOrigin(0).setScrollFactor(0).setDepth(-9.8);
      this.ciel.setVisible(false);
      this.lointaine.setVisible(false);
      this.proche.setVisible(false);
    }
    // Plan du milieu détouré (lac, barrières…) qui défile entre le fond et le jeu
    this.milieu = null;
    if (amb.milieu) {
      const m = amb.milieu;
      // L'image est réduite (echelle) et posée pour que son bas arrive à la hauteur "bas"
      const h = H_ECRAN * m.echelle;
      this.milieu = this.add.tileSprite(0, m.bas - h, L_ECRAN, h, m.cle).setOrigin(0).setScrollFactor(0).setDepth(-7.5);
      this.milieu.setTileScale(m.echelle);
      this.milieu.setData("vitesse", m.vitesse);
    }
    // Plan proche (devant la brume, derrière le jeu) : étals, poteaux…
    this.loin = null;
    if (amb.loin && this.textures.exists(amb.loin.cle)) {
      const m = amb.loin;
      const h = this.textures.get(m.cle).getSourceImage().height * m.echelle;
      this.loin = this.add.tileSprite(0, m.bas - h, L_ECRAN, h, m.cle).setOrigin(0).setScrollFactor(0).setDepth(-8.5);
      this.loin.setTileScale(m.echelle);
      this.loin.setData("vitesse", m.vitesse);
    }
    this.proche2 = null;
    if (amb.proche) {
      const m = amb.proche;
      const h = H_ECRAN * m.echelle;
      this.proche2 = this.add.tileSprite(0, m.bas - h, L_ECRAN, h, m.cle).setOrigin(0).setScrollFactor(0).setDepth(-6.8);
      this.proche2.setTileScale(m.echelle);
      this.proche2.setData("vitesse", m.vitesse);
    }
    // Le bas de l'écran s'assombrit : le dessous du sol recule
    this.add.image(0, H_ECRAN - 90, "degrade-bas").setOrigin(0).setDisplaySize(L_ECRAN, 90).setScrollFactor(0).setDepth(30);
    // Aurore dans le ciel (certains niveaux)
    if (amb.aurore) {
      const a = this.add.image(0, 0, "aurore").setOrigin(0).setScrollFactor(0).setDepth(-9.5);
      a.setTint(amb.aurore).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.5);
      this.tweens.add({ targets: a, alpha: 0.85, x: -60, duration: 5000, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    }
    // Brume colorée entre le décor et le jeu : le décor recule, les personnages ressortent
    this.add.rectangle(0, 0, L_ECRAN, H_ECRAN, amb.brume, amb.brumeAlpha).setOrigin(0).setScrollFactor(0).setDepth(-7);

    // Voile doré qui s'intensifie quand le village se rallume
    this.voileChaud = this.add
      .rectangle(0, 0, L_ECRAN, H_ECRAN, 0xff8a30, 0)
      .setOrigin(0)
      .setScrollFactor(0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(41);
    if (!amb.sansNeige) neige(this, 42, amb.vent);
  }

  appliquerChaleur(c) {
    this.chaleur = c;
    const melange = (froid, chaud) => {
      const r = Phaser.Display.Color.Interpolate.ColorWithColor(
        Phaser.Display.Color.ValueToColor(froid),
        Phaser.Display.Color.ValueToColor(chaud),
        100,
        c * 100
      );
      return Phaser.Display.Color.GetColor(r.r, r.g, r.b);
    };
    // Couleur propre au niveau, multipliée par la chaleur du village
    const amb = Phaser.Display.Color.ValueToColor(this.def.ambiance.ciel);
    const fois = (v) => {
      const c2 = Phaser.Display.Color.ValueToColor(v);
      return Phaser.Display.Color.GetColor((c2.red * amb.red) / 255, (c2.green * amb.green) / 255, (c2.blue * amb.blue) / 255);
    };
    this.ciel.setTint(fois(melange(0x8a8cc8, 0xf2e4f0)));
    this.lointaine.setTint(fois(melange(0x8486bc, 0xf4ecf2)));
    this.proche.setTint(fois(melange(0x9092c4, 0xfaf2f2)));
    if (this.fond) this.fond.setTint(melange(0xc4c6e4, 0xfff4ec));
    if (this.milieu) this.milieu.setTint(melange(0x6e6f9c, 0xb8b2d0));
    if (this.proche2) this.proche2.setTint(melange(0x8a88b0, 0xd8d0e4));
    if (this.loin) this.loin.setTint(melange(0x56588a, 0x9c98c4));
    this.voileChaud.setAlpha(0.06 * c);
  }

  rechaufferVillage(cible) {
    this.tweens.addCounter({
      from: this.chaleur,
      to: cible,
      duration: 1600,
      ease: "Sine.inOut",
      onUpdate: (tw) => this.appliquerChaleur(tw.getValue()),
    });
  }

  prendreJetpack(jp) {
    // Le contact peut être compté deux fois dans la même image : on ne le prend qu'une fois
    if (!jp.active || jp.getData("pris")) return;
    jp.setData("pris", true);
    const halo = jp.getData("halo"), nom = jp.getData("nom");
    if (halo) halo.destroy();
    if (nom) nom.destroy();
    jp.destroy();
    // Si la scène a été relancée, les objets de l'ancien jetpack n'existent plus
    if (this.sacJet && !this.sacJet.active) this.sacJet = null;
    this.jetpackFin = this.time.now + 8000;
    sons.jouer("ressort");
    this.bulle(this.joueur.x, this.joueur.y - 80, "Jetpack ! Reste appuyé sur Saut pour voler", 30);
    if (!this.sacJet) {
      this.sacJet = this.add.image(0, 0, "jetpack").setDepth(19).setScale(1.2);
      this.jaugeJet = this.add.rectangle(0, 0, 60, 7, 0xffd27a).setDepth(21);
      this.flammeJet = this.add.particles(0, 0, "etincelle", {
        speedY: { min: 160, max: 280 }, speedX: { min: -25, max: 25 },
        scale: { start: 1.3, end: 0 }, alpha: { start: 1, end: 0 },
        tint: [0xfff0a0, 0xffb040, 0xff6020], lifespan: 300, frequency: 20, blendMode: "ADD", emitting: false,
      }).setDepth(18.5);
    }
  }

  majJetpack(toucheSaut, auSol) {
    if (!this.sacJet) return;
    const j = this.joueur;
    const reste = this.jetpackFin - this.time.now;
    const actif = reste > 0 && !this.finie;
    this.sacJet.setVisible(actif);
    this.jaugeJet.setVisible(actif);
    if (!actif) {
      this.flammeJet.stop();
      return;
    }
    const dos = j.flipX ? 14 : -14;
    this.sacJet.setPosition(j.x + dos, j.y + 4).setFlipX(j.flipX);
    this.jaugeJet.setPosition(j.x, j.y - 52);
    this.jaugeJet.width = 60 * (reste / 8000);
    this.jaugeJet.setFillStyle(reste < 2000 && Math.floor(reste / 150) % 2 ? 0xff7a7a : 0xffd27a);
    this.flammeJet.setPosition(j.x + dos, j.y + 26);
    if (toucheSaut && !this.pique && !auSol) {
      j.setVelocityY(Math.max(j.body.velocity.y - 140, -480));
      this.sautEnCours = false;
      this.flammeJet.start();
    } else {
      this.flammeJet.stop();
    }
  }

  // Traîneau-fusée : on monte dessus, il décolle, file vers les éclats en hauteur, puis revient
  majFusee(t) {
    const now = this.time.now;
    const etat = t.getData("etat");
    const x0 = t.getData("x0");
    const y0 = t.getData("y0");
    const t0 = t.getData("t0");
    const flamme = t.getData("flamme");
    const fleche = t.getData("fleche");
    const dessus = this.traineauSous === t && now - this.tempsTraineau < 150;
    const changer = (e) => {
      t.setData({ etat: e, t0: now });
      // Image peinte : 0 éteint, 1 étincelles, 2 grande flamme
      if (t.getData("peint")) t.setFrame({ allumage: 1, monte: 2, avance: 2, descend: 1 }[e] || 0);
    };
    switch (etat) {
      case "attente":
        t.setVelocity(0, 0);
        if (dessus && now - t0 > 900) {
          changer("allumage");
          sons.jouer("fusee");
          flamme.start();
          if (fleche) fleche.setVisible(false);
          this.tweens.add({ targets: t, angle: { from: -2, to: 2 }, duration: 60, yoyo: true, repeat: 4, onComplete: () => t.setAngle(0) });
        }
        break;
      case "allumage":
        if (now - t0 > 550) changer("monte");
        break;
      case "monte":
        t.setVelocity(0, -240);
        if (t.y <= y0 - t.getData("montee") * CASE) { t.y = y0 - t.getData("montee") * CASE; changer("avance"); }
        break;
      case "avance":
        t.setVelocity(340, 0);
        if (t.x >= x0 + 10 * CASE) { t.x = x0 + 10 * CASE; changer("pause"); flamme.stop(); }
        break;
      case "pause":
        t.setVelocity(0, 0);
        if (now - t0 > 1500) { changer("retour"); t.getData("flammeRetour").start(); }
        break;
      case "retour":
        t.setVelocity(-260, 0);
        if (t.x <= x0) { t.x = x0; changer("descend"); t.getData("flammeRetour").stop(); flamme.start(); }
        break;
      case "descend":
        t.setVelocity(0, 150);
        if (t.y >= y0) {
          t.y = y0;
          t.setVelocity(0, 0);
          changer("attente");
          flamme.stop();
          if (fleche) fleche.setVisible(true);
        }
        break;
    }
  }

  // Câble de téléphérique au-dessus de chaque ravin, avec un poteau de chaque côté
  creerCables() {
    const solide = (col) => this.hautSol(col) !== null;
    const g = this.add.graphics().setDepth(-1);
    this.traineaux.children.each((t) => {
      const col = Math.floor(t.getData("departX") / CASE);
      let gauche = col - 1;
      while (gauche > 0 && !solide(gauche)) gauche--;
      let droite = col + 6;
      while (droite < this.carte[0].length - 1 && !solide(droite)) droite++;
      const xg = gauche * CASE + CASE / 2;
      const xd = droite * CASE + CASE / 2;
      const y = t.y - 46;
      g.lineStyle(6, 0x140f22).lineBetween(xg, y, xd, y);
      g.lineStyle(2, 0x9a96c0).lineBetween(xg, y - 2, xd, y - 2);
      [xg, xd].forEach((x) => {
        const bas = (this.hautSol(Math.floor(x / CASE)) ?? 12) * CASE;
        g.fillStyle(0x140f22).fillRect(x - 8, y - 14, 16, bas - y + 14);
        g.fillStyle(0x5a5680).fillRect(x - 8, y - 14, 4, bas - y + 14);
        g.fillStyle(0xdfe8ff).fillRect(x - 9, y - 20, 18, 7);
        const l = this.add.image(x, y - 22, "lueur").setScale(0.25).setDepth(-1).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
        this.tweens.add({ targets: l, alpha: 0.3, duration: 1200, yoyo: true, repeat: -1 });
      });
    });
  }

  // Lanternes de rue : éteintes au début, elles se rallument quand on livre des maisons
  creerLanternes() {
    this.lanternes = [];
    const largeur = this.carte[0].length;
    for (let col = 6; col < largeur - 6; col += Phaser.Math.Between(7, 11)) {
      const rs = this.hautSol(col);
      if (rs === null || rs < 10) continue;
      const libre = [1, 2, 3, 4].every((k) => this.carte[rs - k][col] === " ");
      if (!libre) continue;
      const x = col * CASE + CASE / 2;
      const haut = rs * CASE - 230;
      const g = this.add.graphics().setDepth(-3);
      g.fillStyle(0x140f22).fillRect(x - 5, haut, 10, 230).fillRect(x - 5, haut, 46, 8).fillCircle(x + 41, haut + 4, 6);
      const sprite = this.add.image(x + 40, haut + 6, "lanterne", 0).setOrigin(0.5, 0).setScale(0.55).setDepth(-3);
      const halo = this.add.image(x + 40, haut + 52, "lueur").setScale(0.9).setDepth(-3.1).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.55).setVisible(false);
      this.tweens.add({ targets: sprite, angle: { from: -3, to: 3 }, duration: 1600 + col * 7, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      this.lanternes.push({ sprite, halo, allumee: false });
    }
    // Des chouettes dorment sur certains lampadaires : elles se réveillent et s'envolent quand on approche
    this.chouettes = [];
    if (this.textures.exists("chouette") && !this.def.atelier) {
      this.lanternes.forEach((l, i) => {
        if (i % 3 !== 1) return;
        const o = this.add.sprite(l.sprite.x - 22, l.sprite.y - 6, "chouette", 0).setOrigin(0.5, 1).setScale(0.42).setDepth(-2.9);
        this.chouettes.push(o);
      });
    }
    // Chaque lampadaire dépend de la cheminée la plus proche : il s'allume quand cette maison est rallumée
    const cheminees = this.cheminees.getChildren();
    this.lanternes.forEach((l) => {
      let mieux = null;
      cheminees.forEach((c) => { if (!mieux || Math.abs(c.x - l.sprite.x) < Math.abs(mieux.x - l.sprite.x)) mieux = c; });
      l.cheminee = mieux;
    });
  }

  majChouettes() {
    if (!this.chouettes) return;
    const j = this.joueur;
    this.chouettes.forEach((o) => {
      if (!o.active || o.getData("partie")) return;
      const d = Phaser.Math.Distance.Between(o.x, o.y, j.x, j.y);
      if (d < 170) {
        o.setData("partie", true).setFrame(2);
        const sens = j.x > o.x ? -1 : 1;
        o.setFlipX(sens < 0);
        this.tweens.add({ targets: o, x: o.x + sens * 700, y: o.y - 520, duration: 2600, ease: "Sine.in", onComplete: () => o.destroy() });
        this.tweens.add({ targets: o, scaleY: 0.34, duration: 140, yoyo: true, repeat: 9 });
      } else o.setFrame(d < 420 ? 1 : 0);
    });
  }

  allumerLanternes(cheminee) {
    (this.lanternes || []).forEach((l) => {
      if (l.cheminee !== cheminee || l.allumee) return;
      l.allumee = true;
      // Les lampadaires s'allument en cascade depuis la maison
      const delai = 600 + Math.abs(l.sprite.x - cheminee.x) * 0.6;
      this.time.delayedCall(delai, () => {
        l.sprite.setFrame(1);
        l.halo.setVisible(true).setScale(0.2);
        this.tweens.add({ targets: l.halo, scale: 0.9, duration: 400, ease: "Back.out" });
        this.fxOr.explode(8, l.sprite.x, l.sprite.y + 40);
        if (sons) sons.jouer("clic");
      });
    });
  }

  // Rang du dessus du sol dans une colonne (null s'il y a un trou)
  hautSol(col) {
    for (let r = 9; r < this.carte.length; r++) {
      if ("#~".includes(this.carte[r][col] || " ")) return r;
    }
    return null;
  }

  // ---------- Sol vivant : eau, gouffres, bords de falaise, décors ----------
  creerSolVivant() {
    const carte = this.carte;
    const H = carte.length;
    const W = carte[0].length;
    const alea = Phaser.Math.Between;
    const solide = (r, c) => "#~".includes((carte[r] || "")[c] || " ");
    const bas = carte[H - 1];

    // 1) L'eau et les gouffres : on parcourt la dernière ligne par morceaux
    this.eaux = [];
    let c = 0;
    while (c < W) {
      if (solide(H - 1, c)) { c++; continue; }
      let fin = c;
      while (fin < W && !solide(H - 1, fin)) fin++;
      const x0 = c * CASE;
      const l = (fin - c) * CASE;
      if ("wb".includes(bas[c])) {
        const e = this.add.tileSprite(x0, (H - 1) * CASE + 2, l, 96, "eau").setOrigin(0).setDepth(21).setAlpha(0.94);
        this.eaux.push(e);
        // reflets dorés qui scintillent sur l'eau
        for (let k = 0; k < (fin - c); k += 2) {
          const lu = this.add.image(x0 + k * CASE + alea(10, 54), (H - 1) * CASE + alea(14, 40), "etincelle").setDepth(21.5);
          lu.setBlendMode(Phaser.BlendModes.ADD).setScale(alea(20, 40) / 10, 0.3).setAlpha(0);
          this.tweens.add({ targets: lu, alpha: 0.7, duration: alea(700, 1400), yoyo: true, repeat: -1, delay: alea(0, 2000) });
        }
      } else {
        this.add.image(x0, 10 * CASE, "abime").setOrigin(0).setDisplaySize(l, H * CASE - 10 * CASE + 40).setDepth(-4);
      }
      c = fin;
    }

    // 2) Bords de falaise : chapeau de neige qui déborde + glaçons qui pendent
    const g = this.add.graphics().setDepth(2);
    this.grapheFalaises = g;
    for (let r = 9; r < H; r++) {
      for (let col = 0; col < W; col++) {
        if (!solide(r, col)) continue;
        const x = col * CASE;
        const y = r * CASE;
        const dessusLibre = !solide(r - 1, col);
        [-1, 1].forEach((sens) => {
          if (solide(r, col + sens)) return;
          const bx = sens < 0 ? x : x + CASE;
          // liseré de lumière sur la tranche : la falaise se détache du fond
          g.fillStyle(0x4a4268, 0.9).fillRect(sens < 0 ? bx : bx - 4, y, 4, CASE);
          if (dessusLibre) {
            g.fillStyle(0xe8eefc).fillEllipse(bx + sens * 4, y + 6, 26, 14);
            this.add.image(bx + sens * 6, y + 10, "stalactites").setOrigin(0.5, 0).setScale(0.6, alea(70, 110) / 100).setDepth(2).setFlipX(sens > 0);
          }
        });
      }
    }

    // 3) Le dessous du sol, sobre : des racines juste sous la neige, quelques cailloux plus bas
    for (let r = 10; r < H; r++) {
      for (let col = 0; col < W; col++) {
        if (!solide(r, col) || !solide(r - 1, col)) continue;
        const premiere = !solide(r - 2, col);
        const x = col * CASE + alea(18, 46);
        if (premiere && Math.random() < 0.22) this.add.image(x, r * CASE - 2, "racine").setOrigin(0.5, 0).setDepth(1).setFlipX(Math.random() < 0.5).setAlpha(0.8);
        else if (!premiere && Math.random() < 0.12) this.add.image(x, r * CASE + alea(18, 46), "cailloux").setDepth(1).setAngle(alea(0, 360)).setAlpha(0.8);
      }
    }

    // 4) Décors posés sur le sol : seulement sur un sol plat assez large, jamais au bord d'un trou
    this.abris = [];
    const plat = (col, rs, rayon) => {
      for (let k = col - rayon; k <= col + rayon; k++) {
        if (this.hautSol(k) !== rs || (carte[rs - 1] || "")[k] !== " ") return false;
        if (!solide(rs, k - 1) || !solide(rs, k + 1)) return false;
      }
      return true;
    };
    for (let col = 2; col < W - 2; col++) {
      const rs = this.hautSol(col);
      if (rs === null || Math.random() > 0.3) continue;
      const x = col * CASE + CASE / 2;
      const y = rs * CASE + 8;
      const t = Math.random();
      if (this.def.atelier && this.textures.exists("atelier-cage") && Math.random() < 0.25 && plat(col, rs, 1)) {
        // Objets de l'atelier : cage de Lumière volée, caisse, jouets cassés, établi, robot éteint
        const n = Phaser.Utils.Array.GetRandom(["cage", "caisse", "jouets", "etabli", "robot"]);
        const o = this.add.image(x, y, "atelier-" + n).setOrigin(0.5, 1).setDepth(-2).setFlipX(Math.random() < 0.5).setTint(0xc8bcd8);
        if (n === "cage") {
          const h = this.add.image(x, y - 60, "lueur").setBlendMode(Phaser.BlendModes.ADD).setDepth(-2.1).setScale(0.5).setAlpha(0.5);
          this.tweens.add({ targets: h, alpha: 0.25, duration: 900, yoyo: true, repeat: -1 });
        }
        col += 3;
        continue;
      }
      if (!this.def.atelier && Math.random() < 0.2 && plat(col, rs, 1)) {
        // Objets du village : boîte aux lettres, panneau, banc, bonhomme, bûches, luge
        const n = Phaser.Utils.Array.GetRandom(["boite", "panneau", "banc", "bonhomme-deco", "buches", "luge"]);
        if (this.textures.exists("deco-" + n)) {
          this.add.image(x, y, "deco-" + n).setOrigin(0.5, 1).setScale(alea(85, 105) / 100).setDepth(-2).setFlipX(Math.random() < 0.5).setTint(0xb8b4d0);
          col += 3;
          continue;
        }
      }
      if (t < 0.35 && plat(col, rs, 1)) {
        this.add.image(x, y, "congere").setOrigin(0.5, 1).setScale(alea(110, 130) / 100, alea(90, 130) / 100).setDepth(Math.random() < 0.4 ? 19 : -2);
        col += 2;
      } else if (t < 0.6 && plat(col, rs, 1)) {
        const s = alea(110, 160) / 100;
        this.add.image(x, y, "rocher").setOrigin(0.5, 1).setScale(s).setDepth(-2).setFlipX(Math.random() < 0.5);
        if (s > 1.3) this.abris.push({ x, haut: y - 60 * s });
        col += 2;
      } else if (t < 0.85 && plat(col, rs, 1)) {
        this.add.image(x, y, "buisson").setOrigin(0.5, 1).setScale(alea(110, 150) / 100).setDepth(-2).setFlipX(Math.random() < 0.5);
        col += 2;
      } else if (plat(col, rs, 0)) {
        this.add.image(x, y, "piquet").setOrigin(0.5, 1).setScale(alea(110, 140) / 100).setDepth(-2).setAngle(alea(-6, 6));
        col += 1;
      }
    }
  }

  creerMaisons() {
    const est = (r, c) => (this.carte[r] || "")[c] === "^";
    const habillees = this.habillerMaisons();
    this.casesHabillees = habillees;
    // Cheminées peintes : on cache la cheminée du jeu, sa zone de livraison se pose sur la bouche du dessin
    this.cheminees.getChildren().forEach((c) => {
      const m = c.getData("maison");
      if (!m || !m.bouche) return;
      c.setVisible(false);
      const haut = c.y - c.displayHeight * c.originY;
      c.body.setSize(60, 70).setOffset(2, m.bouche.y - 8 - haut);
      // une braise qui couve dans la cheminée éteinte
      const braise = this.add.image(m.bouche.x, m.bouche.y + 6, "lueur").setTint(0xff9a4a).setBlendMode(Phaser.BlendModes.ADD).setScale(0.12).setAlpha(0.35).setDepth(-1.5);
      this.tweens.add({ targets: braise, alpha: 0.15, duration: 900, yoyo: true, repeat: -1 });
      c.setData("braise", braise);
    });
    this.toits.forEach(({ col, rang }) => {
      if (habillees.has(rang + "," + col)) return;
      const x = col * CASE + CASE / 2;
      const y = rang * CASE;
      // Bout d'un avant-toit (rien dessous) : pointe en spirale vers l'extérieur
      const dessousLibre = !"^|fd!k".includes((this.carte[rang + 1] || "")[col] || " ");
      if (dessousLibre && !est(rang, col - 1)) this.add.image(x - 30, y + 40, "pointe").setOrigin(1, 1).setFlipX(true).setDepth(-0.4);
      if (dessousLibre && !est(rang, col + 1)) this.add.image(x + 30, y + 40, "pointe").setOrigin(0, 1).setDepth(-0.4);
      if (dessousLibre && !this.def.glacons && (col + rang) % 2 === 0) {
        this.add.image(x, y + CASE - 2, "stalactites").setOrigin(0.5, 0).setScale(0.7, 0.8).setDepth(-0.4);
      }
    });
  }

  // Les maisons construites en cases reçoivent l'image d'une maison peinte (Gemini) :
  // on garde les toits à paliers (on marche dessus) et les façades secrètes, mais on ne voit plus les cases.
  // Kit de maison Gemini (H1) : chaque case de la maison reçoit sa pièce peinte.
  // Les toits enneigés tombent pile sur les cases où l'on marche : les étages sont propres.
  habillerMaisonsKit() {
    const carte = this.carte;
    const car = (r, c) => (carte[r] || "")[c] || " ";
    const toit = (r, c) => car(r, c) === "^";
    const mur = (r, c) => "|fd!k".includes(car(r, c));
    const teinte = 0xc4c0da;
    this.tuilesMaison.forEach((t) => {
      const { rang: r, col: c, sprite } = t;
      const ch = car(r, c);
      if (t.toit) {
        // Toit : bord gauche (avant-toit), milieu, bord droit
        const g = !toit(r, c - 1), d = !toit(r, c + 1);
        let f = g && !d ? 0 : d && !g ? 3 : 1;
        // Une petite cheminée de brique de temps en temps sur le toit le plus haut
        if (f === 1 && !toit(r - 1, c) && !mur(r - 1, c) && car(r - 1, c) === " " && (c * 7 + r) % 9 === 0) f = 2;
        sprite.setVisible(false);
        this.add.image(sprite.x, sprite.y - 8, "kit-toit", f).setDepth(-0.5).setTint(teinte);
        return;
      }
      // Murs : pierre au rez-de-chaussée, planches aux étages
      let bas = !mur(r + 1, c) && !toit(r + 1, c);
      let f;
      if (ch === "d") f = 4;
      else if (ch === "f") f = 1;
      else if (bas) f = !mur(r, c - 1) ? 6 : !mur(r, c + 1) ? 7 : 5;
      else f = (c + r) % 4 === 0 ? 3 : 0;
      sprite.setTexture("kit-mur", f).setTint(teinte);
      if (ch === "k" || ch === "!") sprite.setFrame((c + r) % 3 === 0 ? 1 : 0);
    });
    return new Set();
  }

  // Plateforme invisible posée sur un toit ou un balcon peint
  planchePeinte(x, y, l) {
    const ch = (this.carte[Math.floor((y + 4) / CASE)] || "")[Math.floor(x / CASE)] || " ";
    if ("#~".includes(ch)) return;
    const p = this.plateformes.create(x, y + 6, "plateforme").setVisible(false);
    p.setDisplaySize(l, 12).refreshBody();
    p.body.checkCollision.down = false;
    p.body.checkCollision.left = false;
    p.body.checkCollision.right = false;
  }

  habillerMaisons() {
    const habillees = new Set();
    if (!this.textures.exists("maison-d1")) {
      if (this.textures.exists("kit-toit") && this.textures.exists("kit-mur")) return this.habillerMaisonsKit();
      return habillees;
    }
    const carte = this.carte;
    const estMaison = (r, c) => "^|fd!k".includes((carte[r] || "")[c] || " ");
    const vu = new Set();
    const tuiles = new Map();
    this.tuilesMaison.forEach((t) => tuiles.set(t.rang + "," + t.col, t));
    carte.forEach((ligne, r0) => [...ligne].forEach((ch, c0) => {
      if (!estMaison(r0, c0) || vu.has(r0 + "," + c0)) return;
      // On rassemble toutes les cases de cette maison
      const pile = [[r0, c0]], cases = [];
      vu.add(r0 + "," + c0);
      while (pile.length) {
        const [r, c] = pile.pop();
        cases.push([r, c]);
        [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([dr, dc]) => {
          const k = (r + dr) + "," + (c + dc);
          if (estMaison(r + dr, c + dc) && !vu.has(k)) { vu.add(k); pile.push([r + dr, c + dc]); }
        });
      }
      if (cases.length < 3) return;
      const rs = cases.map((x) => x[0]), cs = cases.map((x) => x[1]);
      const haut = Math.min(...rs), bas = Math.max(...rs), gauche = Math.min(...cs), droite = Math.max(...cs);
      const secrete = cases.some(([r, c]) => "!k".includes(carte[r][c]));
      const paliers = new Set(cases.filter(([r, c]) => carte[r][c] === "^").map(([r]) => r)).size;
      const largeur = (droite - gauche + 1) * CASE, hauteur = (bas - haut + 1) * CASE;
      // Une maison peinte différente à chaque fois (on évite de répéter la précédente).
      // On ne garde PAS les cases : on marche sur les vrais toits et balcons de l'image.
      const modeles = ["maison-d2", "maison-d3", "maison-d5", "maison-d1", "maison-d4"];
      this.nPeintes = (this.nPeintes || 0) + 1;
      let choix = modeles[(this.nPeintes + this.numero * 2) % modeles.length];
      const large = largeur / hauteur > 1.6;
      if (large && choix === "maison-d3") choix = "maison-d5"; // la tour ne va pas sur une maison très large
      const d = MAISONS[choix];
      const tex = this.textures.get(choix).get(0);
      const solY = (bas + 1) * CASE;
      // Une cheminée du jeu sur cette maison ? On cale la cheminée peinte dessous
      const chem = this.maisonsConstruites.find((mc) => mc.col >= gauche - 1 && mc.col <= droite + 1 && mc.rang < bas);
      const surfaces = [...(d.toits || []), ...(d.rebords || [])];
      const yHaut = Math.min(...surfaces.map((t) => t[2]));
      let e, ancreX, mx;
      if (chem) {
        const hautChem = chem.rang * CASE - 30; // haut de la cheminée du jeu
        chem.bouche = { x: chem.x, y: hautChem }; // la cheminée peinte devient la vraie
        e = (solY - hautChem) / (d.sol - d.haut);
        ancreX = d.cx;
        mx = chem.x;
      } else {
        e = (solY - haut * CASE) / (d.sol - yHaut);
        const t0 = d.toits[0];
        ancreX = (t0[0] + t0[1]) / 2;
        mx = (gauche + droite + 1) / 2 * CASE;
      }
      e = Phaser.Math.Clamp(e, 0.55, 1.6);
      const m = this.add.sprite(mx, solY + 6, choix, 0).setOrigin(ancreX / tex.width, d.sol / tex.height).setScale(e).setTint(0xa8a4c4);
      m.setDepth(secrete ? 24.9 : -1.6);
      if (secrete) this.facadesPeintes.push(m);
      // Les cases de la maison disparaissent (images et collisions)
      cases.forEach(([r, c]) => {
        habillees.add(r + "," + c);
        const t = tuiles.get(r + "," + c);
        if (!t) return;
        if (t.toit) t.sprite.disableBody(true, true);
        else t.sprite.setVisible(false);
      });
      // Toits enneigés et balcons de l'image = plateformes (on passe à travers par en dessous)
      const gx = (fx) => m.x + (fx - ancreX) * e;
      const gy = (fy) => m.y + (fy - d.sol) * e;
      const poses = [];
      surfaces.forEach(([x1, x2, y]) => {
        const px = (gx(x1) + gx(x2)) / 2, py = gy(y), l = (x2 - x1) * e;
        this.planchePeinte(px, py, l);
        poses.push([px - l / 2, px + l / 2, py]);
      });
      // Chaque palier doit être atteignable d'un saut depuis plus bas : sinon on ajoute un petit balcon (kit)
      const SAUT = 215;
      poses.sort((p, q) => q[2] - p[2]);
      const atteints = [[m.x - 2000, m.x + 2000, solY]];
      poses.forEach((pl) => {
        const proche = (a) => a[0] - 160 < pl[1] && a[1] + 160 > pl[0] && a[2] > pl[2];
        let base = atteints.filter(proche).sort((p, q) => p[2] - q[2])[0];
        let y0 = base ? base[2] : solY;
        while (y0 - pl[2] > SAUT) {
          // balcon intermédiaire, collé sous le palier, sur le côté de la maison
          const yb = y0 - Math.min(SAUT - 20, (y0 - pl[2]) / 2 + 20);
          const cote = (pl[0] + pl[1]) / 2 < m.x ? -1 : 1;
          const xb = cote < 0 ? pl[0] + 20 : pl[1] - 20;
          if (this.textures.exists("kit-balcon")) this.add.image(xb, yb + 26, "kit-balcon", 1).setDepth(-1.5).setTint(0xa8a4c4).setScale(1.4, 1);
          this.planchePeinte(xb, yb, 110);
          atteints.push([xb - 55, xb + 55, yb]);
          y0 = yb;
        }
        atteints.push(pl);
      });
      // La maison avec une cheminée dessus s'allumera à la livraison
      this.maisonsConstruites.forEach((mc) => {
        if (mc.col >= gauche - 1 && mc.col <= droite + 1 && mc.rang < bas) mc.peinte = m;
      });
    }));
    return habillees;
  }

  // ---------- Mécaniques propres à chaque niveau ----------
  creerMecaniques() {
    this.rafale = 0;
    if (this.def.rafales) {
      this.fxVent = this.add.particles(0, 0, "flocon", {
        x: L_ECRAN + 40, y: { min: 100, max: 860 },
        speedX: { min: -1300, max: -900 }, speedY: { min: -20, max: 40 },
        scaleX: { min: 3, max: 6 }, scaleY: 0.35, alpha: { start: 0.6, end: 0 },
        lifespan: 1800, frequency: 18, emitting: false,
      }).setScrollFactor(0).setDepth(43);
      this.time.addEvent({ delay: 7500, loop: true, callback: () => this.lancerRafale() });
    }

    if (this.def.ombre) {
      this.ombre = this.add.image(-1100, 0, "ombre").setOrigin(0).setDepth(44).setScale(1, 1);
      this.ombre.setDisplaySize(1100, this.hauteur + 200);
      this.oeil = this.add.image(-200, 380, "lueur").setTint(0xb48cff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.6).setDepth(44);
      this.tweens.add({ targets: this.oeil, scale: 0.8, alpha: 0.6, duration: 700, yoyo: true, repeat: -1 });
      this.ombreActive = false;
      this.time.delayedCall(7000, () => {
        this.ombreActive = true;
        this.bulle(this.joueur.x, this.joueur.y - 120, "L'ombre du Grand Éteigneur arrive !\nAvance !", 30, "#C9B8FF");
      });
    }
  }

  lancerRafale() {
    if (this.finie || this.enPause || this.panoActif) return;
    this.bulle(L_ECRAN / 2 + this.cameras.main.scrollX, 200, "← Rafale !", 40, CREME);
    this.time.delayedCall(700, () => {
      if (this.finie) return;
      this.rafale = -260;
      sons.jouer("vent");
      this.fxVent.start();
      this.time.delayedCall(2300, () => {
        this.rafale = 0;
        this.fxVent.stop();
      });
    });
  }

  // Glaçons pendus sous les avant-toits et les plateformes : on les voit avant qu'ils tombent
  creerGlacons() {
    if (!this.def.glacons) return;
    const libre = (r, c) => " o".includes((this.carte[r] || "")[c] || "#");
    const places = [];
    const habillees = this.casesHabillees || new Set();
    this.toits.forEach(({ col, rang }) => {
      // pas de glaçon sous un palier de maison peinte (l'avant-toit n'est plus dessiné)
      if (habillees.has(rang + "," + col)) return;
      // bout d'avant-toit : rien dessous, et de la place pour passer
      if (libre(rang + 1, col) && libre(rang + 2, col)) places.push({ col, rang });
    });
    this.carte.forEach((ligne, rang) => {
      [...ligne].forEach((ch, col) => {
        if ((ch === "=" || (ch === "#" && rang < 10)) && col % 3 === 0 && libre(rang + 1, col) && libre(rang + 2, col)) places.push({ col, rang, plateforme: ch === "=" });
      });
    });
    places.forEach(({ col, rang, plateforme }) => {
      const x = col * CASE + CASE / 2;
      const y = rang * CASE + (plateforme ? 30 : CASE);
      const sprite = this.add.image(x, y, "glacon").setOrigin(0.5, 0).setDepth(19).setScale(0.8);
      this.pieges.push({ x, y, sprite, fait: false });
    });
  }

  majPieges() {
    this.pieges.forEach((p) => {
      if (p.fait || !p.sprite) return;
      const dx = Math.abs(this.joueur.x - p.x);
      if (dx > 110 || this.joueur.y < p.y) return;
      p.fait = true;
      sons.jouer("craque");
      // Il tremble un instant (le temps de réagir), puis tombe
      this.tweens.add({ targets: p.sprite, x: p.x + 4, duration: 60, yoyo: true, repeat: 5 });
      this.time.delayedCall(600, () => {
        p.sprite.destroy();
        const g = this.glacons.create(p.x, p.y + 30, "glacon").setDepth(19).setScale(0.8);
        g.body.setSize(20, 60);
        g.setVelocityY(200);
      });
    });
  }

  briserGlacon(g) {
    this.fxGlace.explode(10, g.x, g.y + 30);
    sons.jouer("casse");
    g.destroy();
  }

  // Le vent souffle de la droite : un mur, un toit ou un gros rocher juste à droite protège
  aLAbri() {
    const j = this.joueur;
    const col = Math.floor(j.x / CASE);
    const rangs = [Math.floor((j.body.bottom - 8) / CASE), Math.floor(j.body.top / CASE)];
    for (let k = 1; k <= 3; k++) {
      if (rangs.some((r) => "#~|fd!kG".includes((this.carte[r] || "")[col + k] || " "))) return true;
    }
    return this.abris.some((a) => a.x > j.x && a.x - j.x < 150 && j.y > a.haut);
  }

  majBanquises(temps) {
    const j = this.joueur;
    this.banquises.children.each((f) => {
      const porte = j.body.touching.down && f.body.touching.up;
      const cible = f.getData("baseY") + Math.sin(temps / 500 + f.getData("phase")) * 4 + (porte ? 12 : 0);
      f.setVelocityY((cible - f.y) * 6);
    });
  }

  // Façades secrètes et gros décors : ils deviennent transparents quand le héros passe derrière
  majCaches() {
    const j = this.joueur;
    const proche = (o, rx, ry) => Math.abs(o.x - j.x) < rx && Math.abs(o.y - o.displayHeight / 2 - j.y) < ry;
    this.caches.forEach((c) => {
      const cible = proche(c, c.displayWidth * 0.5, c.displayHeight * 0.6 + 30) ? 0.3 : 1;
      c.setAlpha(c.alpha + (cible - c.alpha) * 0.15);
    });
    if (this.facadesAvant.length) {
      const dedans = this.facadesAvant.some((f) => Math.abs(f.x - j.x) < 100 && Math.abs(f.y - j.y) < 100);
      const cible = dedans ? 0.25 : 1;
      this.facadesAvant.forEach((f) => f.setAlpha(f.alpha + (cible - f.alpha) * 0.15));
      this.facadesPeintes.forEach((f) => f.setAlpha(f.alpha + (Math.max(cible, 0.35) - f.alpha) * 0.15));
    }
  }

  majOmbre(delta) {
    if (!this.ombre || !this.ombreActive) return;
    // Pendant la vue contemplative, l'ombre recule : on peut regarder le paysage tranquille
    if (this.panoActif) { this.ombre.x -= 120 * (delta / 1000); return; }
    this.ombre.x += 80 * (delta / 1000);
    // Elle ne traîne jamais trop loin : elle rattrape le joueur s'il a beaucoup d'avance
    this.ombre.x = Math.max(this.ombre.x, this.joueur.x - 2200);
    const bord = this.ombre.x + this.ombre.displayWidth;
    this.oeil.setPosition(bord - 380, 380 + Math.sin(this.time.now / 600) * 30);
    if (this.joueur.x < bord - 260 && !this.invincible && !this.finie) {
      this.perdreVie();
      this.ombre.x -= 1000;
    }
  }

  // ---------- Plans de profondeur ----------
  // Un objet avec scrollFactor 0.8 bouge moins vite que le jeu (il est derrière),
  // avec 1.35 il bouge plus vite (il passe devant la caméra).
  creerProfondeur() {
    const alea = Phaser.Math.Between;
    const etendue = (sf) => (this.largeur - L_ECRAN) * sf + L_ECRAN;
    const brume = this.def.ambiance.brume;

    // Plan du milieu : maisons et sapins du village, un peu dans la brume
    // Où l'objet semble se trouver dans le niveau quand le joueur passe devant (il bouge à 0.8)
    const xApparent = (x) => (x - 0.2 * L_ECRAN / 2) / 0.8;
    const ligneF = this.carte.find((l) => l.includes("F"));
    const xFin = ligneF ? ligneF.indexOf("F") * CASE : -9999;
    const fondCarte = this.carte[this.carte.length - 1];
    const surEau = (xa) => {
      const c = Math.floor(xa / CASE);
      for (let k = c - 2; k <= c + 2; k++) if ("wb".includes(fondCarte[k] || " ") || this.carte.some((l) => l[k] === "~")) return true;
      return false;
    };
    for (let x = alea(100, 400); x < etendue(0.8); x += alea(380, 700)) {
      const maison = !this.def.ambiance.fond && Math.random() < 0.6;
      const xa = xApparent(x);
      // Pas de sapin près du grand sapin de fin, ni plantés sur le lac ou la glace, et moins de sapins partout
      const dansPano = (this.def.panoramas || []).some((z) => xa > (z.de - 15) * CASE && xa < (z.a + 15) * CASE);
      if (!maison && !this.def.atelier && (Math.abs(xa - xFin) < 900 || surEau(xa) || dansPano || Math.random() < 0.65)) continue;
      if (this.def.atelier) {
        // Atelier secret : de grands engrenages qui tournent dans la pénombre
        const g = this.add.image(x, alea(250, 650), "engrenage").setScale(alea(25, 50) / 10).setScrollFactor(0.8).setDepth(-6.5).setTint(0x2a2040);
        this.tweens.add({ targets: g, angle: Math.random() < 0.5 ? 360 : -360, duration: alea(18000, 30000), repeat: -1 });
        continue;
      }
      const o = maison
        ? this.add.image(x, 790, "maison", 0).setScale(alea(80, 110) / 100)
        : this.add.image(x, 790, "sapin", 0).setScale(alea(80, 125) / 100);
      o.setOrigin(0.5, 1).setScrollFactor(0.8).setDepth(-6.5).setTint(0x77729e);
      if (maison && Math.random() < 0.35) {
        // Quelques fenêtres encore allumées au loin
        const l = this.add.image(x, 790 - o.displayHeight * 0.35, "lueur").setScrollFactor(0.8).setDepth(-6.4);
        l.setScale(0.35).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35);
        this.tweens.add({ targets: l, alpha: 0.12, duration: alea(1500, 3000), yoyo: true, repeat: -1 });
      }
    }
    // Voile de brume devant le plan du milieu
    this.add.rectangle(0, 0, L_ECRAN, H_ECRAN, brume, 0.25).setOrigin(0).setScrollFactor(0).setDepth(-6);

    // Premier plan : grandes silhouettes sombres et floues qui passent devant
    for (let x = alea(600, 1200); x < etendue(1.35); x += alea(1100, 1900)) {
      const choix = Math.random();
      let o;
      if (this.def.atelier && this.devantHaut) continue;
      if (this.def.atelier) o = this.add.image(x, 1000, "engrenage").setScale(alea(50, 70) / 10).setOrigin(0.5);
      else if (choix < 0.5) o = this.add.image(x, 990, "sapin", 0).setScale(alea(140, 190) / 100);
      else if (choix < 0.8) o = this.add.image(x, 960, "cheminee", 0).setScale(alea(220, 300) / 100).setAngle(alea(-8, 8));
      else o = this.add.image(x, 1000, "maison", 0).setScale(alea(110, 140) / 100);
      o.setOrigin(0.5, 1).setScrollFactor(1.35).setDepth(45).setTint(0x0a0714).setAlpha(0.96);
      // Flou calculé une seule fois dans une texture (un flou en direct sur une si grande image fait laguer)
      const flou = texFloue(this, o.texture.key, 0);
      if (flou) o.setTexture(flou).setOrigin(0.5, (o.originY * o.height + 24) / (o.height + 48));
    }
  }

  // ---------- Ciel vivant ----------
  creerCielVivant() {
    // En intérieur (atelier secret) : pas de ciel, donc ni étoiles filantes, ni traîneaux, ni lanternes
    if (this.def.atelier || this.secret || (this.def.ambiance || {}).sansNeige) return;
    const alea = Phaser.Math.Between;

    // Étoiles filantes
    this.time.addEvent({
      delay: 4500,
      loop: true,
      callback: () => {
        if (Math.random() < 0.4) return;
        const x = alea(200, 1400);
        const y = alea(60, 260);
        const e = this.add.image(x, y, "etincelle").setScrollFactor(0).setDepth(-9.4).setBlendMode(Phaser.BlendModes.ADD);
        e.setScale(7, 0.35).setAngle(20).setAlpha(0);
        this.tweens.add({ targets: e, x: x + 360, y: y + 130, alpha: { from: 1, to: 0 }, duration: 900, onComplete: () => e.destroy() });
      },
    });

    // Un traîneau minuscule traverse le ciel au loin, de temps en temps
    const traineauLointain = () => {
      const versDroite = Math.random() < 0.5;
      const t = this.add.image(versDroite ? -100 : L_ECRAN + 100, alea(120, 260), "traineau");
      t.setScale(0.3).setScrollFactor(0).setDepth(-9.3).setTint(0x1a1430).setFlipX(!versDroite);
      const lanterne = this.add.image(t.x, t.y, "lueur").setScale(0.12).setScrollFactor(0).setDepth(-9.2).setBlendMode(Phaser.BlendModes.ADD);
      this.tweens.add({
        targets: [t, lanterne],
        x: versDroite ? L_ECRAN + 100 : -100,
        duration: 16000,
        onUpdate: () => (lanterne.y = t.y),
        onComplete: () => { t.destroy(); lanterne.destroy(); },
      });
      this.tweens.add({ targets: t, y: t.y - 30, duration: 1800, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    };
    // Des lanternes célestes montent doucement du village : plus il est rallumé, plus il y en a
    const lanterneCeleste = () => {
      if (this.def.atelier || Math.random() > 0.35 + this.chaleur * 0.65) return;
      const x = alea(100, L_ECRAN - 100);
      const l = this.add.image(x, H_ECRAN + 40, "lueur").setScrollFactor(0).setDepth(-9.1).setBlendMode(Phaser.BlendModes.ADD);
      l.setScale(alea(6, 12) / 100).setTint(0xffc060).setAlpha(0.9);
      l.setScale(alea(10, 16) / 100);
      const coeur = this.textures.exists("lanterne-celeste")
        ? this.add.image(x, H_ECRAN + 40, "lanterne-celeste", 1).setScale(alea(12, 22) / 100).setScrollFactor(0).setDepth(-9.05)
        : this.add.rectangle(x, H_ECRAN + 40, 5, 7, 0xffe0a0).setScrollFactor(0).setDepth(-9.05);
      const duree = alea(14000, 20000);
      this.tweens.add({
        targets: [l, coeur], y: alea(40, 200), x: x + alea(-120, 120), duration: duree, ease: "Sine.out",
        onComplete: () => this.tweens.add({ targets: [l, coeur], alpha: 0, duration: 1500, onComplete: () => { l.destroy(); coeur.destroy(); } }),
      });
      this.tweens.add({ targets: l, alpha: 0.55, duration: 700, yoyo: true, repeat: -1 });
    };
    this.time.addEvent({ delay: 2600, loop: true, callback: lanterneCeleste });
    this.time.delayedCall(4000, traineauLointain);
    this.time.addEvent({ delay: 26000, loop: true, callback: traineauLointain });

    // Un petit troupeau de rennes traverse l'horizon de temps en temps
    if (this.textures.exists("renne") && !this.def.atelier) {
      if (!this.anims.exists("renne-marche")) this.anims.create({ key: "renne-marche", frames: this.anims.generateFrameNumbers("renne", { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
      const troupeau = () => {
        const versDroite = Math.random() < 0.5;
        const n = Phaser.Math.Between(2, 3);
        const sol = alea(700, 760);
        for (let k = 0; k < n; k++) {
          const r = this.add.sprite(versDroite ? -80 - k * 70 : L_ECRAN + 80 + k * 70, sol + alea(-6, 6), "renne").setOrigin(0.5, 1);
          r.setScale(alea(30, 38) / 100).setScrollFactor(0).setDepth(-7.6).setTint(0x2a2444).setFlipX(!versDroite).play({ key: "renne-marche", startFrame: k % 4 });
          this.tweens.add({ targets: r, x: versDroite ? L_ECRAN + 120 : -120, duration: 32000 + k * 1500, onComplete: () => r.destroy() });
        }
      };
      this.time.delayedCall(9000, troupeau);
      this.time.addEvent({ delay: 38000, loop: true, callback: troupeau });
    }

    // Des vols de corbeaux au loin
    this.time.addEvent({
      delay: 9000,
      loop: true,
      callback: () => {
        const y = alea(150, 380);
        for (let i = 0; i < 3; i++) {
          const c = this.add.sprite(L_ECRAN + 60 + i * 50, y + (i % 2) * 22, "corbeau").play("corbeau-vol");
          c.setScale(0.32).setScrollFactor(0).setDepth(-9.2).setTint(0x2a2244);
          this.tweens.add({ targets: c, x: -100, y: y - 60, duration: 11000 + i * 300, onComplete: () => c.destroy() });
        }
      },
    });
  }

  // Contour lumineux (seulement en WebGL) pour que les personnages ressortent du décor
  contour(objet, couleur, force = 4) {
    // Contour fin et doux : juste assez pour détacher le personnage du décor
    if (objet.preFX && !this.registry.get("qualite-basse")) {
      objet.preFX.addGlow(couleur, force * 0.55, 0, false, 0.1, 10);
      // Un contour coûte cher (une passe de rendu par objet) : on ne le calcule que près de l'écran
      (this.objetsFX = this.objetsFX || []).push(objet);
    }
    return objet;
  }

  // ---------- Lecture de la carte ----------
  creerNiveau() {
    this.objetsFX = [];
    this.physics.world.setBounds(0, 0, this.largeur, this.hauteur + 600);
    this.physics.world.setBoundsCollision(true, true, false, false);

    this.sol = this.physics.add.staticGroup();
    this.glaces = this.physics.add.staticGroup();
    this.plateformes = this.physics.add.staticGroup();
    this.blocs = this.physics.add.staticGroup();
    this.fragiles = this.physics.add.staticGroup();
    this.cadeaux = this.physics.add.staticGroup();
    this.tresors = this.physics.add.staticGroup();
    this.jetpacks = this.physics.add.staticGroup();
    this.jetpackFin = 0;
    this.eclatsGroupe = this.physics.add.staticGroup();
    this.cheminees = this.physics.add.staticGroup();
    this.ressorts = this.physics.add.staticGroup();
    this.ennemis = this.physics.add.group();
    this.traineaux = this.physics.add.group({ allowGravity: false, immovable: true });
    this.fusees = this.physics.add.group({ allowGravity: false, immovable: true });
    this.boules = this.physics.add.group();
    this.fleches = [];
    this.pieges = [];
    this.glacons = this.physics.add.group();
    this.banquises = this.physics.add.group({ allowGravity: false, immovable: true });
    this.fenetresMaisons = [];
    this.tuilesMaison = [];
    this.facadesPeintes = [];
    this.maisonsConstruites = [];
    this.sacJet = null;
    this.eclatsPerdus = null; // groupe de l'ancienne partie détruit au redémarrage de la scène (cause du gel)
    this.jetpackFin = 0;
    this.nMaisons = 0;
    this.facadesAvant = [];
    this.caches = [];
    this.toits = [];
    this.panneaux = [];
    this.depart = { x: 128, y: 600 };
    const v = this.def.vitesseEnnemis;

    this.carte.forEach((ligne, rang) => {
      [...ligne].forEach((car, col) => {
        const x = col * CASE + CASE / 2;
        const y = rang * CASE + CASE / 2;
        const dessus = (this.carte[rang - 1] || "")[col];

        switch (car) {
          case "#": {
            const dessous = "#~".includes(dessus || " ");
            const cle = dessous ? `terre${this.numero}-${(col + rang) % 2}` : `sol${this.numero}-${(col * 7 + rang) % 3}`;
            const t = this.sol.create(x, y, cle);
            // Plus on descend, plus la terre est sombre
            let prof = 0;
            while (prof < 4 && "#~".includes((this.carte[rang - prof - 1] || "")[col] || " ")) prof++;
            if (prof >= 2) t.setTint(prof >= 3 ? 0x6a6280 : 0x8c86a4);
            break;
          }
          case "b": {
            // Une banquise tous les 2 "b" : elle flotte au-dessus de l'eau et tangue
            if (ligne[col - 1] === "b") break;
            const f = this.banquises.create(x + CASE / 2, rang * CASE - 4, "banquise").setDepth(20.5);
            f.body.setSize(118, 18).setOffset(5, 4);
            f.body.checkCollision.down = false;
            f.body.checkCollision.left = false;
            f.body.checkCollision.right = false;
            f.setData({ baseY: f.y, phase: col });
            this.tweens.add({ targets: f, angle: { from: -2, to: 2 }, duration: 1700 + col * 13, yoyo: true, repeat: -1, ease: "Sine.inOut" });
            break;
          }
          case "^": {
            // Toit : on le traverse par dessous, on marche dessus
            const t = this.plateformes.create(x, y, "toit").setDepth(-0.5);
            this.tuilesMaison.push({ col, rang, sprite: t, toit: true });
            t.body.checkCollision.down = false;
            t.body.checkCollision.left = false;
            t.body.checkCollision.right = false;
            this.toits.push({ col, rang });
            break;
          }
          case "|":
          case "f":
          case "d": {
            const cle = car === "f" ? "fenetre-off" : car === "d" ? "porte" : "mur";
            const m = this.add.image(x, y, cle).setDepth(-1.5);
            this.tuilesMaison.push({ col, rang, sprite: m });
            if (car === "f") this.fenetresMaisons.push({ col, rang, sprite: m });
            break;
          }
          case "!":
          case "k": {
            // Mur de la maison secrète : il passe DEVANT le héros
            const m = this.add.image(x, y, (col + rang) % 3 === 0 ? "fenetre-off" : "mur").setDepth(25);
            this.tuilesMaison.push({ col, rang, sprite: m });
            this.facadesAvant.push(m);
            if (car === "k") {
              const k = this.cadeaux.create(x, y, "cadeau").setDepth(10);
              this.tweens.add({ targets: k, y: y - 8, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
            }
            break;
          }
          case "q": {
            // Cadeau caché derrière un gros décor du premier plan
            const k = this.cadeaux.create(x, y + 8, "cadeau").setDepth(10);
            const choix = (col + rang) % 3;
            const sol = (rang + 1) * CASE + 6;
            let cache;
            if (choix === 0) cache = this.add.image(x + 10, sol, "rocher").setScale(2.3);
            else if (choix === 1) cache = this.add.image(x, sol, "buisson").setScale(2.4);
            else cache = this.add.image(x, sol + 4, "sapin", 0).setScale(0.75);
            cache.setOrigin(0.5, 1).setDepth(25).setTint(0x2a2440);
            this.caches.push(cache);
            break;
          }
          case "~":
            this.glaces.create(x, y, "glace");
            break;
          case "=": {
            const p = this.plateformes.create(x, y - 20, "plateforme");
            p.body.checkCollision.down = false;
            p.body.checkCollision.left = false;
            p.body.checkCollision.right = false;
            break;
          }
          case "G":
            this.blocs.create(x, y, "bloc", 0);
            break;
          case "-": {
            const f = this.fragiles.create(x, y - 20, "plateforme").setTint(0xb8d8f0);
            f.body.checkCollision.down = false;
            f.body.checkCollision.left = false;
            f.body.checkCollision.right = false;
            break;
          }
          case "Z": {
            // Trésor du coffre de glace : petit coffre doré qui brille
            const t = this.tresors.create(x, y + 6, "cadeau").setTint(0xffd98a).setScale(1.15);
            this.contour(t, 0xffc46b, 2);
            this.tweens.add({ targets: t, angle: { from: -6, to: 6 }, duration: 700, yoyo: true, repeat: -1, ease: "Sine.inOut" });
            break;
          }
          case "K": {
            const k = this.cadeaux.create(x, y, "cadeau");
            this.contour(k, 0xffd27a, 1.5);
            this.tweens.add({ targets: k, y: y - 10, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
            break;
          }
          case "o":
            this.eclatsGroupe.create(x, y, "piece").play({ key: "eclat", startFrame: col % 4 });
            break;
          case "E": {
            const e = this.ennemis.create(x, y, "ennemi").play("robot");
            e.body.setSize(44, 48).setOffset(6, 8);
            e.setData({ type: "robot", vitesse: 160 * v }).setVelocityX(-160 * v);
            break;
          }
          case "L": {
            const e = this.ennemis.create(x, y, "lutin").play("lutin-saut");
            e.body.setSize(34, 46).setOffset(11, 10);
            e.setData({ type: "lutin", vitesse: 110 * v, prochainSaut: 1000 + Math.random() * 1000 }).setVelocityX(-110 * v);
            break;
          }
          case "V": {
            const e = this.ennemis.create(x, y, "corbeau").play("corbeau-vol");
            e.body.setAllowGravity(false).setSize(46, 32).setOffset(9, 18);
            e.setData({ type: "corbeau", phase: Math.random() * 6, amplitude: CASE * 3, vitesse: v });
            break;
          }
          case "B": {
            const e = this.ennemis.create(x, y - 10, "bonhomme", 0);
            e.body.setSize(44, 64).setOffset(10, 16);
            e.setData({ type: "bonhomme", prochainTir: 1500 + Math.random() * 1000, vitesse: v });
            break;
          }
          case "R": {
            const r = this.ressorts.create(x, y, "ressort", 0);
            r.body.setSize(52, 36).setOffset(6, 28);
            break;
          }
          case "C": {
            const c = this.cheminees.create(x, y - 32, "cheminee", 0);
            c.body.setSize(50, 116).setOffset(7, 12);
            c.setData("livree", false);
            // La maison derrière la cheminée : éteinte (image 0), rallumée (image 1)
            // Elle est toujours posée sur le sol de la rue (ligne 11), même si la cheminée est sur un toit :
            // le bloc de toit cache alors le bas de la maison. On l'agrandit pour que son toit rejoigne la cheminée.
            if ((this.carte[rang + 1] || "")[col] === "^") {
              let bas = rang + 1;
              while (bas < this.carte.length && !"#~".includes(this.carte[bas][col] || " ")) bas++;
              const maison = { x, y: bas * CASE, col, rang, bas, fenetres: [] };
              this.maisonsConstruites.push(maison);
              c.setData("maison", maison);
              const f = texte(this, x, c.body.top - 50, "↓", 44, OR).setOrigin(0.5).setDepth(16);
              this.tweens.add({ targets: f, y: f.y - 14, duration: 500, yoyo: true, repeat: -1, ease: "Sine.inOut" });
              c.setData("fleche", f);
              break;
            }
            let rangSol = rang + 1;
            while (rangSol < this.carte.length && !"#~".includes(this.carte[rangSol][col - 1] || " ")) rangSol++;
            if (rangSol >= this.carte.length) rangSol = rang + 1;
            const solRue = rangSol * CASE;
            const m = this.poserMaison(x, c.y, solRue, col);
            c.setData("maison", m);
            const f = texte(this, x, c.body.top - 50, "↓", 44, OR).setOrigin(0.5).setDepth(16);
            this.tweens.add({ targets: f, y: f.y - 14, duration: 500, yoyo: true, repeat: -1, ease: "Sine.inOut" });
            c.setData("fleche", f);
            break;
          }
          case "T": {
            const t = this.traineaux.create(x, y, "traineau");
            t.body.setSize(116, 16).setOffset(8, 66);
            t.body.checkCollision.down = false;
            t.body.checkCollision.left = false;
            t.body.checkCollision.right = false;
            t.setData("departX", x).setVelocityX(150);
            this.contour(t, 0xffe2a0, 1.4);
            break;
          }
          case "J": {
            creerTextureFusee(this);
            const t = this.fusees.create(x, y - 2, "traineau-fusee", 0);
            const L = t.width;
            const peint = t.texture.frameTotal > 2;
            if (peint) t.body.setSize(150, 16).setOffset(L - 166, 50);
            else t.body.setSize(116, 16).setOffset(L - 124, 66);
            t.setData("peint", peint);
            t.body.checkCollision.down = false;
            t.body.checkCollision.left = false;
            t.body.checkCollision.right = false;
            // Altitude du vol : assez haut pour passer au-dessus de tout ce qu'il y a sur le trajet
            let plusHaut = Infinity;
            for (let cc = col + 1; cc <= col + 11; cc++) {
              for (let r = 0; r < rang; r++) {
                const ch = (this.carte[r] || "")[cc] || " ";
                if ("#=^G-|fd!k~".includes(ch)) plusHaut = Math.min(plusHaut, r * CASE);
                if (ch === "C") plusHaut = Math.min(plusHaut, r * CASE - 52);
              }
            }
            const montee = Phaser.Math.Clamp(Math.ceil((y - (plusHaut - 26)) / CASE), 4, 6);
            t.setData({ x0: x, y0: y, etat: "attente", t0: 0, montee });
            this.contour(t, 0xffb060, 1.4);
            // Flamme du réacteur : une vers l'arrière (aller), une vers l'avant (retour)
            const flamme = (sens) =>
              this.add.particles(0, 0, "etincelle", {
                follow: t,
                followOffset: t.getData("peint")
                  ? { x: sens > 0 ? -L / 2 + 84 : L / 2 - 6, y: sens > 0 ? -18 : 6 }
                  : { x: (-sens * L) / 2 + sens * 6, y: sens > 0 ? 25 : 32 },
                speedX: { min: -sens * 260, max: -sens * 120 },
                speedY: { min: -30, max: 30 },
                scale: { start: 1.6, end: 0 },
                alpha: { start: 1, end: 0 },
                tint: [0xfff0a0, 0xffb040, 0xff6020],
                lifespan: 380,
                frequency: 18,
                blendMode: "ADD",
                emitting: false,
              }).setDepth(t.depth - 0.1);
            t.setData({ flamme: flamme(1), flammeRetour: flamme(-1) });
            // Petit panneau pour dire qu'on peut monter dessus
            const f = texte(this, x, y - 70, "↓", 36, OR).setOrigin(0.5).setDepth(16);
            this.tweens.add({ targets: f, y: f.y - 12, duration: 500, yoyo: true, repeat: -1, ease: "Sine.inOut" });
            t.setData("fleche", f);
            break;
          }
          case "Y": {
            // Jetpack à ramasser
            // Bien visible : grand, au-dessus de tout le décor, avec un halo doré et son nom
            const jp = this.jetpacks.create(x, y - 20, "jetpack").setScale(2).setDepth(47);
            jp.refreshBody();
            const h = this.add.image(x, y - 20, "lueur").setBlendMode(Phaser.BlendModes.ADD).setScale(0.8).setAlpha(0.85).setTint(0xffd27a).setDepth(46.5);
            const nom = texte(this, x, y - 90, "JETPACK", 22, OR, POLICE_TITRE).setOrigin(0.5).setDepth(47);
            jp.setData("halo", h);
            jp.setData("nom", nom);
            this.tweens.add({ targets: [jp, h, nom], y: "-=12", duration: 700, yoyo: true, repeat: -1, ease: "Sine.inOut" });
            this.tweens.add({ targets: h, scale: 1.1, duration: 600, yoyo: true, repeat: -1 });
            this.contour(jp, 0xffd27a, 1.2);
            break;
          }
          case "I":
            this.pieges.push({ x, fait: false });
            break;
          case "P":
            this.depart = { x, y };
            break;
          case "F":
            if (this.textures.exists("sapin-fin")) {
              // Grand sapin peint : ses guirlandes s'allument une à une à la victoire
              this.sapin = this.physics.add.staticSprite(x, rang * CASE + CASE - 170 + 6, "sapin-fin", 0).setDepth(5);
              this.sapin.body.setSize(90, 256).setOffset(35, 84);
              this.sapin.body.updateCenter();
            } else {
              this.sapin = this.physics.add.staticSprite(x, rang * CASE + CASE - 128, "sapin", 0).setDepth(5);
              this.sapin.body.setSize(90, 256);
            }
            break;
          default:
            if (this.def.aides[car]) {
              // Panneau d'aide : texte clair, touches dessinées, fond sombre bordé d'or
              const contenu = texteTouches(this, 0, 0, this.def.aides[car], 26);
              const fond = this.add.rectangle(0, 0, contenu.largeur + 48, contenu.hauteur + 20, 0x140f22, 0.85).setStrokeStyle(2, 0xf5c46b, 0.7);
              const panneau = this.add.container(x, y, [fond, contenu]).setDepth(15);
              this.panneaux.push(panneau);
            }
        }
      });
    });

    this.ennemis.setDepth(18);
    // Chaque maison construite récupère ses fenêtres
    this.maisonsConstruites.forEach((m) => {
      m.fenetres = this.fenetresMaisons.filter((f) => Math.abs(f.col - m.col) <= 3 && f.rang > m.rang && f.rang < m.bas).map((f) => f.sprite);
    });
    this.creerCables();
    this.creerLanternes();
    this.creerSolVivant();
    this.creerMaisons();
    // Fond sombre dans les terriers de glace : une petite grotte cachée sous le sol
    this.carte.forEach((ligne, r) => {
      let k = ligne.indexOf("#GGGG#");
      while (k >= 0) {
        const x = (k + 1) * CASE, y = (r + 1) * CASE;
        if (this.textures.exists("terrier-fond")) this.add.image(x, y, "terrier-fond").setOrigin(0).setDisplaySize(4 * CASE, CASE).setDepth(-0.95);
        else this.add.rectangle(x, y, 4 * CASE, CASE, 0x150f24, 0.96).setOrigin(0).setDepth(-0.95);
        if (this.textures.exists("cristal")) {
          [[0.2, 1, -10, 0.6], [3.8, 1, 12, 0.55], [2.6, 0, 180, 0.4]].forEach(([dx, dy, a, sc]) => {
            this.add.image(x + dx * CASE, y + dy * CASE, "cristal").setOrigin(0.5, 1).setAngle(a).setScale(sc).setTint(0x9fd8ff).setDepth(-0.8);
          });
        }
        const lueurC = this.add.image(x + 2 * CASE, y + CASE / 2, "lueur").setTint(0x8fd0ff).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.15).setScale(1.6, 0.8).setDepth(-0.85);
        this.tweens.add({ targets: lueurC, alpha: 0.32, duration: 1400, yoyo: true, repeat: -1, ease: "Sine.inOut" });
        // Le couvercle du terrier se brise d'un coup : on ressort facilement
        const id = r + "-" + k;
        this.blocs.getChildren().forEach((b) => {
          if (Math.abs(b.y - (r * CASE + CASE / 2)) < 4 && b.x > x && b.x < x + 4 * CASE) b.setData("couvercle", id);
        });
        // Plancher renforcé (invisible) : le terrier est sur la dernière rangée de la carte
        for (let cc = 0; cc < 4; cc++) this.sol.create(x + cc * CASE + CASE / 2, (r + 3) * CASE + CASE / 2, "plateforme").setVisible(false).setDisplaySize(CASE, CASE).refreshBody();
        k = ligne.indexOf("#GGGG#", k + 1);
      }
    });
    this.creerGlacons();
    const couleurs = { robot: 0xc9a4ff, lutin: 0xff5a8a, corbeau: 0xff7a3c, bonhomme: 0x8ee8ff };
    this.ennemis.children.each((e) => this.contour(e, couleurs[e.getData("type")], 1.8));
    this.totalEclats = this.eclatsGroupe.getLength();
    this.totalMaisons = this.cheminees.getLength();
    // Chaque maison demande un nombre d'éclats (assez peu pour qu'il en reste toujours en trop)
    const besoin = Phaser.Math.Clamp(Math.round((this.totalEclats / Math.max(1, this.totalMaisons)) * 0.45), 3, 12);
    this.cheminees.getChildren().forEach((c, i) => {
      const n = Phaser.Math.Clamp(besoin + (i % 3) - 1, 3, 12);
      c.setData("besoin", n);
      const icone = this.add.image(c.x - 22, c.body.top - 100, "piece", 0).setScale(0.7).setDepth(16);
      const t = texte(this, c.x + 4, c.body.top - 100, String(n), 30, OR, POLICE_TITRE).setOrigin(0, 0.5).setDepth(16);
      c.setData("etiquette", [icone, t]);
    });
    this.totalCadeaux = this.cadeaux.getLength();
    this.cadeauxTrouves = 0;
    this.checkpoint = { ...this.depart };
  }

  // ---------- Héros ----------
  creerJoueur() {
    // Halo de la Lumière que le héros transporte : il grandit avec les éclats ramassés
    this.lumierePortee = this.lumiereDepart || 0;
    this.aura = this.add.image(0, 0, "lueur").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffc860).setDepth(19.5).setAlpha(0);
    this.joueur = this.physics.add.sprite(this.depart.x, this.depart.y, "joueur", 0).setDepth(20);
    this.joueur.body.setSize(28, 48).setOffset(14, 7);
    this.contour(this.joueur, 0xfff2d8, 1.2);
    this.joueur.setCollideWorldBounds(true);
    this.joueur.play("attente");

    this.cameras.main.setBounds(0, 0, this.largeur, this.hauteur);
    this.cameras.main.startFollow(this.joueur, true, 0.12, 0.12);
  }

  creerCollisions() {
    const j = this.joueur;
    const p = this.physics.add;
    const solides = [this.sol, this.glaces, this.plateformes, this.blocs, this.cheminees, this.fragiles];

    p.collider(j, this.sol);
    p.collider(j, this.plateformes);
    p.collider(j, this.traineaux, (joueur, t) => {
      if (joueur.body.touching.down) {
        this.traineauSous = t;
        this.tempsTraineau = this.time.now;
      }
    });
    p.collider(j, this.fusees, (joueur, t) => {
      if (joueur.body.touching.down) {
        this.traineauSous = t;
        this.tempsTraineau = this.time.now;
      }
    });
    p.collider(j, this.banquises);
    p.collider(this.ennemis, this.banquises);
    p.collider(j, this.glaces, () => {
      if (j.body.blocked.down) this.surGlace = true;
    });
    p.overlap(j, this.tresors, this.trouverTresor, null, this);
    p.collider(j, this.blocs, null, this.casserBloc, this);
    p.collider(j, this.fragiles, (joueur, f) => this.ecrouler(f));
    p.overlap(j, this.cadeaux, this.trouverCadeau, null, this);
    p.overlap(j, this.jetpacks, (joueur, jp) => this.prendreJetpack(jp));
    p.collider(j, this.cheminees, this.toucherCheminee, null, this);

    solides.forEach((s) => p.collider(this.ennemis, s));
    solides.forEach((s) => p.collider(this.boules, s, (b) => this.eclaterBoule(b)));

    p.overlap(j, this.eclatsGroupe, this.ramasser, null, this);
    p.overlap(j, this.ennemis, this.toucherEnnemi, null, this);
    p.overlap(j, this.ressorts, this.rebondir, null, this);
    p.overlap(j, this.boules, (joueur, b) => {
      if (this.invincible) return;
      this.eclaterBoule(b);
      this.perdreVie();
    });
    if (this.sapin) p.overlap(j, this.sapin, this.finNiveau, null, this);
    p.overlap(j, this.glacons, (joueur, g) => {
      if (this.invincible) return;
      this.briserGlacon(g);
      this.perdreVie();
    });
    [this.sol, this.glaces, this.plateformes, this.blocs].forEach((s) => p.collider(this.glacons, s, (g) => this.briserGlacon(g)));
  }

  creerEffets() {
    this.fxOr = this.add.particles(0, 0, "etincelle", {
      speed: { min: 120, max: 420 },
      angle: { min: 200, max: 340 },
      lifespan: 800,
      gravityY: 500,
      scale: { start: 1, end: 0 },
      blendMode: "ADD",
      emitting: false,
    }).setDepth(30);
    this.fxNeige = this.add.particles(0, 0, "flocon", {
      speed: { min: 80, max: 260 },
      angle: { min: 190, max: 350 },
      lifespan: 500,
      gravityY: 900,
      scale: { start: 1.3, end: 0.2 },
      emitting: false,
    }).setDepth(30);
    this.fxGlace = this.add.particles(0, 0, "flocon", {
      speed: { min: 150, max: 450 },
      lifespan: 600,
      gravityY: 1200,
      scale: { start: 2, end: 0.3 },
      tint: [0x8fc3e6, 0xe6f6ff, 0xffffff],
      emitting: false,
    }).setDepth(30);
  }

  // ---------- Interface ----------
  creerInterface() {
    const hud = (o) => o.setScrollFactor(0).setDepth(100);
    hud(this.add.rectangle(0, 0, L_ECRAN, 84, 0x0d0a18, 0.5).setOrigin(0));

    this.iconesVies = [0, 1, 2].map((i) => hud(this.add.image(44 + i * 52, 42, "icones", 0)));
    this.texteViesBonus = hud(texte(this, 176, 42, "", 26, OR).setOrigin(0, 0.5));
    hud(this.add.image(240, 42, "icones", 2));
    this.texteEclats = hud(texte(this, 266, 34, "", 30).setOrigin(0, 0.5));
    this.texteEclatsTotal = hud(texte(this, 268, 66, "", 16, CREME).setOrigin(0, 0.5).setAlpha(0.75));
    hud(this.add.image(440, 42, "icones", 3));
    this.texteMaisons = hud(texte(this, 468, 42, "", 30).setOrigin(0, 0.5));
    hud(this.add.image(1150, 40, "cadeau").setScale(0.8));
    this.texteCadeaux = hud(texte(this, 1176, 42, "", 30).setOrigin(0, 0.5));
    hud(texte(this, L_ECRAN / 2, 42, this.secret ? `Niveau secret · ${this.def.nom}` : `Niveau ${this.numero + 1} · ${this.def.nom}`, 28, OR, POLICE_TITRE).setOrigin(0.5));
    this.texteScore = hud(texte(this, L_ECRAN - 32, 42, "", 30).setOrigin(1, 0.5));
    const rappel = texteTouches(this, 0, H_ECRAN - 30, "[Échap] pause   [M] musique", 16, "#B8B0D0").setAlpha(0.75);
    rappel.x = L_ECRAN - 20 - rappel.largeur / 2;
    hud(rappel);
    this.majInterface();
  }

  majInterface() {
    this.iconesVies.forEach((ic, i) => ic.setFrame(i < this.vies ? 0 : 1).setAlpha(i < this.vies ? 1 : 0.6));
    this.texteViesBonus.setText(this.vies > 3 ? `+${this.vies - 3}` : "");
    this.texteEclats.setText(`${this.lumierePortee || 0}`);
    if (this.texteEclatsTotal) this.texteEclatsTotal.setText(`${this.eclats} / ${this.totalEclats} trouvés`);
    this.texteMaisons.setText(`${this.maisons} / ${this.totalMaisons}`);
    this.texteCadeaux.setText(`${this.cadeauxTrouves} / ${this.totalCadeaux}`);
    this.texteScore.setText(`Score ${this.score}`);
  }

  afficherTitreNiveau() {
    const grand = texte(this, L_ECRAN / 2, 330, this.secret ? "Passage secret" : `Niveau ${this.numero + 1}`, 44, CREME, POLICE_TITRE).setOrigin(0.5);
    const nom = texte(this, L_ECRAN / 2, 410, this.def.nom, 84, OR, POLICE_TITRE).setOrigin(0.5);
    const sous = texte(this, L_ECRAN / 2, 490, this.def.sousTitre, 32).setOrigin(0.5);
    // Bandeau sombre derrière le titre, pour qu'il se lise sur n'importe quel décor
    const bandeau = this.add.rectangle(L_ECRAN / 2, 410, L_ECRAN, 260, 0x0d0a18, 0.7);
    const tout = [bandeau, grand, nom, sous];
    tout.forEach((t) => t.setScrollFactor(0).setDepth(110).setAlpha(0));
    this.tweens.add({ targets: tout, alpha: 1, duration: 500, hold: 1800, yoyo: true, onComplete: () => tout.forEach((t) => t.destroy()) });
    // Les panneaux d'aide n'apparaissent qu'une fois le titre parti
    this.panneaux.forEach((p) => p.setAlpha(0));
    this.tweens.add({ targets: this.panneaux, alpha: 1, duration: 400, delay: 2800 });
  }

  // Petit texte qui monte et disparaît (+10, messages…)
  bulle(x, y, contenu, taille = 28, couleur = OR) {
    const t = texte(this, x, y, contenu, taille, couleur).setOrigin(0.5).setDepth(60);
    this.tweens.add({ targets: t, y: y - 70, alpha: 0, duration: 1400, ease: "Sine.out", onComplete: () => t.destroy() });
  }

  // Gerbe de neige animée (atterrissage, ennemi écrasé)
  impact(x, y) {
    const s = this.add.sprite(x, y, "impact", 0).setOrigin(0.5, 1).setDepth(25);
    s.play("impact");
    s.once("animationcomplete", () => s.destroy());
  }

  creerTouches() {
    this.fleches = this.input.keyboard.createCursorKeys();
    this.lettres = this.input.keyboard.addKeys({ z: "Z", w: "W", q: "Q", a: "A", s: "S", d: "D" });
    this.input.keyboard.on("keydown-ESC", () => (this.enDialogue ? null : this.basculerPause()));
    this.input.keyboard.on("keydown-P", () => (this.enDialogue ? null : this.basculerPause()));
    this.input.keyboard.on("keydown-E", () => this.interagir());
    this.input.keyboard.on("keydown-SPACE", () => this.enDialogue && this.suiteDialogue());
    this.input.keyboard.on("keydown-ENTER", () => this.enDialogue && this.suiteDialogue());
    this.input.keyboard.on("keydown-M", () => sons.basculerMusique());
  }

  basculerPause() {
    if (this.finie) return;
    this.enPause = !this.enPause;
    if (this.enPause) {
      this.physics.pause();
      this.anims.pauseAll();
      this.ecranPause = this.creerMenuCarte();
      this.ecranPause.forEach((o) => o.setScrollFactor(0).setDepth(200));
    } else {
      this.physics.resume();
      this.anims.resumeAll();
      this.ecranPause.forEach((o) => o.destroy());
    }
  }

  // Menu de pause : la carte de Givrebourg (si on l'a trouvée), les quêtes et les pouvoirs
  creerMenuCarte() {
    texturesReliques(this);
    const o = [this.add.rectangle(0, 0, L_ECRAN, H_ECRAN, 0x0d0a18, 0.88).setOrigin(0)];
    o.push(texte(this, 600, 70, "Pause", 56, OR, POLICE_TITRE).setOrigin(0.5));
    const cx = 80, cy = 130, cl = 1040, ch = 620;
    if (this.registry.get("carte")) {
      if (this.textures.exists("carte-monde")) o.push(this.add.image(cx, cy, "carte-monde").setOrigin(0).setDisplaySize(cl, ch));
      else {
        // Carte dessinée par le code en attendant l'image Gemini
        o.push(this.add.rectangle(cx, cy, cl, ch, 0x1c1830).setOrigin(0).setStrokeStyle(3, 0xf5c46b, 0.8));
        const g = this.add.graphics();
        g.fillStyle(0x2a2444, 1);
        for (let i = 0; i < 13; i++) g.fillTriangle(cx + 40 + i * 75, cy + ch - 20, cx + 75 + i * 75, cy + ch - 90 - (i % 3) * 30, cx + 110 + i * 75, cy + ch - 20);
        o.push(g);
      }
      const pts = LIEUX_CARTE.map((l) => [cx + l.x * cl, cy + l.y * ch]);
      const chemin = this.add.graphics();
      chemin.fillStyle(0xf5c46b, 0.8);
      [0, 1, 2, 3, 5].reduce((a, b) => {
        const [x1, y1] = pts[a], [x2, y2] = pts[b];
        for (let t = 0; t <= 1; t += 0.04) chemin.fillCircle(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, 3);
        return b;
      });
      o.push(chemin);
      LIEUX_CARTE.forEach((l, i) => {
        const [x, y] = pts[i];
        const fini = l.secret ? this.registry.get("secret-vu") : this.registry.get("niveau-fini-" + l.niveau);
        const ici = l.secret ? this.secret : !this.secret && l.niveau === this.numero;
        const inconnu = l.secret && !this.registry.get("secret-vu") && !this.secret;
        o.push(this.add.circle(x, y, 22, fini ? 0xf5c46b : 0x3a3050).setStrokeStyle(3, ici ? 0xffffff : 0xf5c46b));
        o.push(texte(this, x, y, inconnu ? "?" : fini ? "★" : String(i + 1), 24, fini ? "#140f22" : CREME, POLICE_TITRE).setOrigin(0.5));
        o.push(texte(this, x, y + 40, inconnu ? "???" : l.nom, 20, CREME, POLICE_TITRE).setOrigin(0.5));
        if (ici) {
          const h = this.add.image(x, y - 46, "joueur", 0).setScale(1.2);
          this.tweens.add({ targets: h, y: y - 56, duration: 500, yoyo: true, repeat: -1 });
          o.push(h);
        }
      });
    } else {
      o.push(this.add.rectangle(cx, cy, cl, ch, 0x1c1830, 0.9).setOrigin(0).setStrokeStyle(2, 0xf5c46b, 0.4));
      o.push(texte(this, cx + cl / 2, cy + ch / 2 - 20, "Tu n'as pas encore la carte de Givrebourg…", 34, CREME, POLICE_TITRE).setOrigin(0.5));
      o.push(texte(this, cx + cl / 2, cy + ch / 2 + 30, "Le vieux Lampiste, au début du village, l'a peut-être ?", 26).setOrigin(0.5));
    }
    // Colonne de droite : quêtes, pouvoirs
    const x0 = 1170;
    o.push(texte(this, x0, 150, "Quêtes", 34, OR, POLICE_TITRE));
    let y = 200;
    Object.values(QUETES).forEach((q) => {
      const e = this.registry.get("quete-" + q.id) || 0;
      if (!e) return;
      const etat = e >= 3 ? "✓ terminée" : e === 2 ? "retourne le voir !" : `${q.nomObjet} à trouver`;
      o.push(texte(this, x0, y, `${q.pnj} : ${etat}`, 22, e >= 3 ? "#7CFC9A" : CREME).setWordWrapWidth(380));
      y += 60;
    });
    if (y === 200) { o.push(texte(this, x0, y, "Parle aux habitants ([E])", 22, CREME)); y += 60; }
    y += 30;
    o.push(texte(this, x0, y, "Pouvoirs", 34, OR, POLICE_TITRE));
    y += 50;
    const pouvoirs = RELIQUES.filter((r) => this.registry.get("pouvoir-" + r.cle));
    if (!pouvoirs.length) o.push(texte(this, x0, y, "Cachés dans l'atelier secret…", 22, CREME));
    pouvoirs.forEach((r) => {
      o.push(this.add.image(x0 + 22, y + 14, r.cle === "bonnet" && !this.textures.exists("relique-bonnet") ? "icones" : "relique-" + r.cle, 0).setScale(r.cle === "bonnet" ? 0.6 : 0.6));
      o.push(texte(this, x0 + 56, y, r.nom, 22, CREME));
      y += 46;
    });
    o.push(texteTouches(this, x0 + 180, 800, "[Échap] reprendre", 26));
    return o;
  }

  // ---------- Actions ----------
  ramasser(joueur, eclat) {
    this.fxOr.explode(10, eclat.x, eclat.y);
    eclat.destroy();
    this.eclats++;
    this.lumierePortee = (this.lumierePortee || 0) + 1;
    this.score += 10;
    sons.jouer("eclat");
    this.majInterface();
  }

  toucherEnnemi(joueur, ennemi) {
    if (this.invincible || ennemi.getData("mort") || this.finie) return;
    const type = ennemi.getData("type");
    const parDessus = joueur.body.velocity.y > 0 && joueur.body.bottom <= ennemi.body.top + 26;
    const plante = type === "corbeau" && ennemi.getData("etat") === "plante";
    if (plante && !parDessus && !this.pique) return;

    if (this.pique) {
      this.battre(ennemi);
      this.pique = false;
      joueur.setVelocityY(-750);
    } else if (parDessus && type === "bonhomme") {
      joueur.setVelocityY(-800);
      sons.jouer("atterrissage");
      this.tweens.add({ targets: ennemi, scaleX: 1.2, scaleY: 0.85, duration: 90, yoyo: true });
      if (!this.astuceBonhomme) {
        this.astuceBonhomme = true;
        this.bulle(ennemi.x, ennemi.y - 90, "Trop solide !\nEssaie le saut piqué (↓)", 26, CREME);
      }
    } else if (parDessus) {
      this.battre(ennemi);
      const saut = this.fleches.up.isDown || this.fleches.space.isDown || this.lettres.z.isDown || this.lettres.w.isDown;
      joueur.setVelocityY(saut ? -950 : -620);
    } else {
      this.perdreVie();
    }
  }

  battre(ennemi) {
    const type = ennemi.getData("type");
    ennemi.setData("mort", true);
    ennemi.body.enable = false;
    ennemi.anims.stop();
    sons.jouer("ecrase");
    this.impact(ennemi.x, ennemi.body.bottom);
    const points = type === "bonhomme" ? 50 : type === "corbeau" ? 30 : 20;
    this.score += points;
    this.bulle(ennemi.x, ennemi.y - 40, `+${points}`);
    this.majInterface();

    if (type === "corbeau") {
      this.tweens.add({ targets: ennemi, y: ennemi.y + 500, angle: 200, alpha: 0, duration: 900, onComplete: () => ennemi.destroy() });
    } else {
      ennemi.setOrigin(0.5, 1).setY(ennemi.y + ennemi.height / 2);
      this.tweens.add({ targets: ennemi, scaleY: 0.2, scaleX: 1.3, alpha: 0, duration: 350, onComplete: () => ennemi.destroy() });
    }
  }

  // Plateforme fragile : elle tremble, tombe, puis revient
  ecrouler(f) {
    if (f.getData("tremble") || !this.joueur.body.touching.down) return;
    f.setData("tremble", true);
    this.tweens.add({ targets: f, x: f.x + 3, duration: 50, yoyo: true, repeat: 5 });
    this.time.delayedCall(450, () => {
      f.body.enable = false;
      sons.jouer("casse");
      const y0 = f.y;
      this.tweens.add({
        targets: f, y: y0 + 300, alpha: 0, duration: 500, ease: "Quad.in",
        onComplete: () => {
          this.time.delayedCall(2500, () => {
            f.setPosition(f.x, y0).setAlpha(0);
            this.tweens.add({ targets: f, alpha: 1, duration: 300 });
            f.body.enable = true;
            f.refreshBody();
            f.setData("tremble", false);
          });
        },
      });
    });
  }

  trouverTresor(joueur, t) {
    if (!t.active) return;
    this.fxOr.explode(40, t.x, t.y);
    t.destroy();
    this.vies = Math.min(this.vies + 1, viesMax(this));
    this.score += 300;
    sons.jouer("victoire");
    this.cameras.main.flash(200, 255, 210, 140);
    this.bulle(t.x, t.y - 60, "Trésor du coffre !\nUn bonnet en plus", 32);
    this.majInterface();
  }

  trouverCadeau(joueur, cadeau) {
    this.fxOr.explode(30, cadeau.x, cadeau.y);
    cadeau.destroy();
    this.cadeauxTrouves++;
    this.score += 200;
    sons.jouer("livrer");
    if (this.cadeauxTrouves === this.totalCadeaux) {
      // Tous les cadeaux du niveau : un bonnet en plus, et on s'en souvient pour le passage secret
      this.vies = Math.min(this.vies + 1, viesMax(this));
      this.registry.set(`cadeaux-niveau-${this.numero}`, true);
      sons.jouer("victoire");
      this.bulle(cadeau.x, cadeau.y - 40, this.secret || this.registry.get("secret-vu") ? "Tous les cadeaux !\nUn bonnet en plus" : "Tous les cadeaux ! Un bonnet en plus\net un passage secret à la fin du niveau !", 32);
    } else {
      this.bulle(cadeau.x, cadeau.y - 40, `Cadeau caché ! ${this.cadeauxTrouves} / ${this.totalCadeaux}`, 30);
    }
    this.majInterface();
  }

  casserBloc(joueur, bloc) {
    const auDessus = joueur.body.bottom <= bloc.body.top + 30;
    if (this.pique && auDessus) {
      this.fxGlace.explode(18, bloc.x, bloc.y);
      const eclats = this.add.image(bloc.x, bloc.y, "bloc", 2).setDepth(25);
      this.tweens.add({ targets: eclats, scale: 1.6, alpha: 0, duration: 350, onComplete: () => eclats.destroy() });
      const couvercle = bloc.getData("couvercle");
      bloc.destroy();
      if (couvercle) {
        this.blocs.getChildren().filter((b) => b.getData("couvercle") === couvercle).forEach((b, i) => {
          b.setData("couvercle", null);
          this.time.delayedCall(80 + i * 70, () => {
            if (!b.active) return;
            this.fxGlace.explode(12, b.x, b.y);
            b.destroy();
          });
        });
      }
      sons.jouer("casse");
      this.cameras.main.shake(90, 0.004);
      this.score += 5;
      this.majInterface();
      joueur.setVelocityY(PIQUE);
      return false; // on traverse le bloc
    }
    return true;
  }

  toucherCheminee(joueur, cheminee) {
    if (cheminee.getData("livree")) return;
    const dessus = joueur.body.bottom <= cheminee.body.top + 8;
    const bas = this.fleches.down.isDown || this.lettres.s.isDown;
    if (!dessus || !(this.pique || bas)) return;
    const besoin = cheminee.getData("besoin") || 0;
    if (this.lumierePortee < besoin) {
      // Pas assez de Lumière : on le dit clairement, avec le calcul
      if (this.time.now - (this.dernierRefus || 0) > 1500) {
        this.dernierRefus = this.time.now;
        sons.jouer("aie");
        this.bulle(cheminee.x, cheminee.body.top - 150, `Il faut ${besoin} éclats. Tu en as ${this.lumierePortee} : il en manque ${besoin - this.lumierePortee} !`, 28, "#FFB0B0");
      }
      return;
    }
    this.livrer(cheminee);
  }

  livrer(cheminee) {
    cheminee.setData("livree", true);
    if (this.registry.get("pouvoir-bouclier") && !this.bouclierPret) { this.bouclierPret = true; this.majBouclier(); }
    // La Lumière portée par le héros coule dans la cheminée
    const n = Phaser.Math.Clamp(this.lumierePortee || 0, 6, 24);
    const haut = cheminee.body.top;
    for (let i = 0; i < n; i++) {
      const e = this.add.image(this.joueur.x + Phaser.Math.Between(-20, 20), this.joueur.y + Phaser.Math.Between(-30, 10), "piece", 0).setDepth(30).setScale(0.8);
      this.tweens.add({
        targets: e, x: cheminee.x, y: haut, scale: 0.3, duration: 450, delay: i * 35, ease: "Quad.in",
        onComplete: () => { e.destroy(); this.fxOr.explode(3, cheminee.x, haut); },
      });
    }
    const besoin = cheminee.getData("besoin") || 0;
    const avant = this.lumierePortee || 0;
    this.lumierePortee = Math.max(0, avant - besoin);
    this.bulle(cheminee.x, haut - 110, besoin ? `${besoin} éclats rendus à la maison ! (${avant} - ${besoin} = ${this.lumierePortee})` : "La Lumière rentre dans la maison !", 30);
    (cheminee.getData("etiquette") || []).forEach((o) => this.tweens.add({ targets: o, alpha: 0, y: o.y - 40, duration: 500, onComplete: () => o.destroy() }));
    // Bonus de hauteur : plus le saut piqué part de haut, plus ça rapporte
    if (this.pique && this.yPique !== undefined) {
      const hauteur = Math.floor((haut - this.yPique) / CASE);
      if (hauteur >= 3) {
        const bonusHaut = hauteur * 25;
        this.score += bonusHaut;
        this.time.delayedCall(700, () => this.bulle(cheminee.x, haut - 60, `Saut piqué de très haut ! +${bonusHaut}`, 28, "#FFE7A0"));
      }
    }
    // (enfant à la fenêtre retiré : la fenêtre ajoutée ne collait pas aux maisons peintes)
    // Colonne de lumière qui sort de la cheminée
    const colonne = this.add.rectangle(cheminee.x, haut, 40, 10, 0xffd27a, 0.8).setOrigin(0.5, 1).setDepth(5).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: colonne, scaleY: 70, alpha: 0, duration: 1300, delay: 450, ease: "Sine.out", onComplete: () => colonne.destroy() });
    this.allumerLanternes(cheminee);
    cheminee.getData("fleche").destroy();
    cheminee.play("cheminee-allume");
    const maison = cheminee.getData("maison");
    if (maison && maison.bouche) {
      // La cheminée peinte s'embrase : lueur dorée à la bouche, puis fumée chaude qui monte
      const { x: bx, y: by } = maison.bouche;
      const braise = cheminee.getData("braise");
      if (braise) { this.tweens.killTweensOf(braise); braise.destroy(); }
      const feu = this.add.image(bx, by, "lueur").setTint(0xffc860).setBlendMode(Phaser.BlendModes.ADD).setDepth(-1.4).setScale(0.05);
      this.tweens.add({ targets: feu, scale: 0.55, duration: 500, ease: "Back.out", onComplete: () => this.tweens.add({ targets: feu, scale: 0.42, alpha: 0.8, duration: 700, yoyo: true, repeat: -1 }) });
      this.add.particles(bx, by - 6, "flocon", {
        speedY: { min: -70, max: -40 }, speedX: { min: -10, max: 25 }, scale: { start: 1.6, end: 4.5 }, alpha: { start: 0.35, end: 0 },
        tint: 0xd8cce8, lifespan: 2600, frequency: 260,
      }).setDepth(-1.45);
      this.add.particles(bx, by, "etincelle", {
        speedY: { min: -160, max: -60 }, speedX: { min: -30, max: 30 }, scale: { start: 0.8, end: 0 }, tint: [0xffd27a, 0xff9a4a],
        lifespan: 900, frequency: 140, blendMode: "ADD",
      }).setDepth(-1.4);
    }
    if (maison.peinte) maison.peinte.setFrame(1).setTint(0xffffff);
    if (maison.peinte) {
      // rien de plus : l'image allumée a ses propres fenêtres
    } else if (maison.fenetres) {
      // Maison construite : toutes ses fenêtres s'allument, avec un halo chaud
      maison.fenetres.forEach((f, i) => {
        this.time.delayedCall(150 * i, () => {
          if (f.texture.key === "kit-mur") f.setFrame(2).clearTint(); else f.setTexture("fenetre-on");
          const h = this.add.image(f.x, f.y, "lueur").setBlendMode(Phaser.BlendModes.ADD).setDepth(-1.4).setScale(0.1).setAlpha(0.7);
          this.tweens.add({ targets: h, scale: 0.6, duration: 500, ease: "Back.out" });
        });
      });
    } else {
      maison.setFrame(1).setTint(0xffffff);
      const g = maison.getData && maison.getData("guirlande");
      if (g) {
        this.time.delayedCall(500, () => {
          g.setFrame(1);
          const h = this.add.image(g.x, g.y + 10, "lueur").setBlendMode(Phaser.BlendModes.ADD).setDepth(-4.95).setTint(0xffc060).setAlpha(0.5).setScale(0.1);
          this.tweens.add({ targets: h, scaleX: g.displayWidth / 160, scaleY: 0.5, duration: 600 });
        });
      }
    }
    const lueurMaison = this.add.image(maison.x, maison.y - 90, "lueur").setBlendMode(Phaser.BlendModes.ADD).setDepth(-6).setScale(0.2).setAlpha(0.8);
    this.tweens.add({ targets: lueurMaison, scale: 1.6, duration: 900, ease: "Sine.out" });
    // Fumée qui sort de nouveau de la cheminée, et lucioles de Lumière autour de la maison
    this.add.particles(0, 0, "flocon", {
      x: cheminee.x, y: cheminee.body.top - 10,
      speedY: { min: -70, max: -40 }, speedX: { min: -10, max: 25 },
      scale: { start: 1.2, end: 4 }, alpha: { start: 0.35, end: 0 },
      tint: 0xd8d4e8, lifespan: 2600, frequency: 160,
    }).setDepth(-4);
    this.add.particles(0, 0, "etincelle", {
      x: { min: maison.x - 120, max: maison.x + 120 }, y: { min: maison.y - 200, max: maison.y - 20 },
      speedY: { min: -30, max: -10 }, speedX: { min: -15, max: 15 },
      scale: { start: 0.6, end: 0 }, alpha: { start: 0.9, end: 0 },
      blendMode: "ADD", lifespan: 2200, frequency: 220,
    }).setDepth(-4);
    cheminee.once("animationcomplete", () => cheminee.play("cheminee-brille"));

    const halo = this.add.image(cheminee.x, cheminee.body.top, "lueur").setBlendMode(Phaser.BlendModes.ADD).setDepth(4).setScale(0.2);
    this.tweens.add({ targets: halo, scale: 1.3, duration: 700, ease: "Back.out" });
    this.tweens.add({ targets: halo, alpha: 0.55, duration: 1400, yoyo: true, repeat: -1, delay: 700 });

    this.fxOr.explode(40, cheminee.x, cheminee.body.top);
    sons.jouer("livrer");
    this.cameras.main.flash(250, 255, 200, 120);

    this.maisons++;
    this.score += 100;
    // Première maison du niveau : on descend par la cheminée, chez l'enfant (mini-jeu de partage)
    if (!this.secret && !this.miniJeuFait) {
      this.miniJeuFait = true;
      // On annonce clairement ce qui se passe : les enfants invitent le héros, la caméra plonge dans la cheminée
      this.time.delayedCall(1300, () => {
        if (this.finie) return;
        this.bulle(cheminee.x, cheminee.body.top - 120, "Les enfants t'invitent à entrer !", 34, OR);
        this.joueur.body.enable = false;
        this.joueur.setVisible(false);
        const cam = this.cameras.main;
        cam.stopFollow();
        cam.pan(cheminee.x, cheminee.y, 700, "Sine.easeInOut");
        cam.zoomTo(2.2, 1300, "Sine.easeIn");
        this.time.delayedCall(900, () => cam.fadeOut(500, 0, 0, 0));
        this.time.delayedCall(1450, () => {
          this.scene.pause();
          this.scene.launch("maison", { niveau: this.numero });
        });
      });
    }
    this.checkpoint = { x: cheminee.x, y: cheminee.body.top - 50 };
    this.majInterface();
    this.rechaufferVillage(this.maisons / this.totalMaisons);
  }

  rebondir(joueur, ressort) {
    if (joueur.body.velocity.y <= 0 || joueur.body.bottom > ressort.body.top + 24) return;
    joueur.setVelocityY(RESSORT);
    this.pique = false;
    this.sautEnCours = false;
    ressort.play("ressort-detente");
    sons.jouer("ressort");
  }

  eclaterBoule(boule) {
    this.fxNeige.explode(8, boule.x, boule.y);
    boule.destroy();
  }

  lancerBoule(bonhomme) {
    if (!bonhomme.active || bonhomme.getData("mort")) return;
    const sens = this.joueur.x < bonhomme.x ? -1 : 1;
    const b = this.boules.create(bonhomme.x + sens * 30, bonhomme.y - 20, "boule").setScale(1.6).setDepth(19);
    b.body.setGravityY(-1300);
    b.setVelocity(sens * 430 * bonhomme.getData("vitesse"), -420);
    sons.jouer("lancer");
  }

  // Touché : quelques éclats s'échappent, on peut les rattraper
  lacherLumiere() {
    const k = Math.min(5, this.lumierePortee || 0);
    if (!k) return;
    this.lumierePortee -= k;
    if (!this.eclatsPerdus || !this.eclatsPerdus.scene) {
      this.eclatsPerdus = this.physics.add.group({ allowGravity: false });
      this.physics.add.overlap(this.joueur, this.eclatsPerdus, (j, e) => {
        if (!e.getData("pret")) return;
        e.destroy();
        this.lumierePortee++;
        sons.jouer("eclat");
      });
    }
    for (let i = 0; i < k; i++) {
      const a = -Math.PI / 2 + (i - (k - 1) / 2) * 0.45;
      const e = this.eclatsPerdus.create(this.joueur.x, this.joueur.y - 30, "piece", 0).setDepth(18);
      e.setVelocity(Math.cos(a) * 260, Math.sin(a) * 260);
      e.setDrag(300, 300);
      this.time.delayedCall(500, () => e.active && e.setData("pret", true));
      this.tweens.add({ targets: e, alpha: 0.3, duration: 150, yoyo: true, repeat: -1, delay: 4000 });
      this.time.delayedCall(6000, () => e.active && e.destroy());
    }
    this.bulle(this.joueur.x, this.joueur.y - 90, `-${k} éclats ! Rattrape-les !`, 26, "#FFB0B0");
  }

  // Les enfants apparaissent aux fenêtres de la maison rallumée et font coucou
  // Maison peinte derrière une cheminée : on choisit un modèle selon la hauteur à atteindre,
  // on aligne sa cheminée peinte derrière la vraie, et ses balcons deviennent des plateformes.
  poserMaison(x, yCheminee, solRue, col) {
    // Chaque cheminée a son modèle : chaumière, maison à balcons, tour, maison sur pilotis, rangée
    const modeles = ["maison-d1", "maison-d2", "maison-d4", "maison-d3", "maison-d5"];
    this.nMaisons = (this.nMaisons || 0) + 1;
    const choix = modeles[(this.nMaisons + this.numero) % modeles.length];
    if (!this.textures.exists(choix)) {
      return this.add.sprite(x - 60, solRue, "maison", 0).setOrigin(0.5, 1).setDepth(-5);
    }
    const d = MAISONS[choix];
    const W = this.textures.get(choix).get(0).width;
    const Hc = this.textures.get(choix).get(0).height;
    const H = solRue - (yCheminee - 40);
    let e = H / (d.sol - d.haut);
    let px = x;
    if (e < d.echelle) {
      // Cheminée posée au sol : la maison se tient juste à côté, à sa vraie taille
      e = d.echelle;
      px = x - 40 - (W - d.cx) * e;
      // La maison doit toucher le sol sous TOUTE sa largeur (sinon elle flotte) :
      // on la pose sur le sol le plus bas trouvé sous elle (les trous sans fond sont ignorés)
      const gauche = Math.floor((px - d.cx * e) / CASE), droite = Math.floor((px - d.cx * e + W * e) / CASE);
      let plusBas = solRue;
      for (let c = Math.max(0, gauche + 1); c <= droite - 1; c++) {
        let r = 0;
        while (r < this.carte.length && !"#~".includes(this.carte[r][c] || " ")) r++;
        if (r < this.carte.length) plusBas = Math.max(plusBas, r * CASE);
      }
      solRue = plusBas;
    }
    e = Math.min(e, 1.5);
    const m = this.add.sprite(px, solRue + 6, choix, 0).setOrigin(d.cx / W, d.sol / Hc).setDepth(-5).setScale(e).setTint(0xa8a4c4);
    // Guirlande accrochée à la façade : elle s'allume avec la maison
    if (this.textures.exists("guirlande")) {
      const largeur = Math.min(W * e * 0.7, 360);
      const g = this.add.image(m.x - d.cx * e + (W * e) / 2, m.y - (d.sol - d.haut) * e * 0.42, "guirlande", 0)
        .setDepth(-4.9).setScale(largeur / 640);
      m.setData("guirlande", g);
    }
    // Rebords, balcons, perrons : on peut monter dessus (par en dessous, on passe à travers)
    (d.rebords || []).forEach(([x1, x2, y]) => {
      const bx = m.x + (x1 + x2) / 2 * e - d.cx * e;
      const py = m.y + (y - d.sol) * e;
      const ch = (this.carte[Math.floor(py / CASE)] || "")[Math.floor(bx / CASE)] || " ";
      if (ch !== " ") return;
      const p = this.plateformes.create(bx, py + 6, "plateforme").setVisible(false);
      p.setDisplaySize((x2 - x1) * e, 12).refreshBody();
      p.body.checkCollision.down = false;
      p.body.checkCollision.left = false;
      p.body.checkCollision.right = false;
    });
    return m;
  }

  // Un enfant apparaît à une fenêtre de la maison rallumée et fait coucou (image Gemini)
  enfantsAuxFenetres(maison) {
    const m = maison && (maison.peinte || (maison.getBounds ? maison : null));
    if (!m || !this.textures.exists("fenetre-enfant")) return;
    if (!this.anims.exists("coucou")) {
      this.anims.create({ key: "coucou", frames: this.anims.generateFrameNumbers("fenetre-enfant", { frames: [1, 2, 1, 2] }), frameRate: 3, repeat: -1 });
    }
    const r = m.getBounds();
    const x = r.centerX + (r.width * 0.12) * (Math.random() < 0.5 ? -1 : 1);
    const y = r.bottom - r.height * 0.3;
    const f = this.add.sprite(x, y, "fenetre-enfant", 0).setDepth(m.depth + 0.2).setScale(0.1).setAlpha(0);
    const halo = this.add.image(x, y, "lueur").setBlendMode(Phaser.BlendModes.ADD).setDepth(m.depth + 0.1).setTint(0xffc060).setAlpha(0).setScale(0.7);
    this.tweens.add({ targets: f, scale: 0.72, alpha: 1, duration: 450, delay: 900, ease: "Back.out", onComplete: () => this.time.delayedCall(600, () => f.play("coucou")) });
    this.tweens.add({ targets: halo, alpha: 0.45, duration: 600, delay: 900 });
  }

  perdreVie(chute = false) {
    if (this.finie || (this.invincible && !chute)) return;
    // Bouclier de Lumière : il prend le coup à ta place
    if (!chute && this.bouclierPret) {
      this.bouclierPret = false;
      this.majBouclier();
      sons.jouer("atterrissage");
      this.cameras.main.flash(150, 255, 220, 150);
      this.bulle(this.joueur.x, this.joueur.y - 70, "Bouclier !", 30);
      this.invincible = true;
      this.joueur.setVelocity((this.joueur.flipX ? 1 : -1) * 300, -450);
      this.time.delayedCall(900, () => { this.invincible = false; });
      return;
    }
    this.vies--;
    this.pique = false;
    sons.jouer("aie");
    this.cameras.main.shake(200, 0.01);
    this.cameras.main.flash(200, 180, 40, 60);
    this.majInterface();

    if (this.vies <= 0) return this.perdu();

    if (chute) {
      this.joueur.setPosition(this.checkpoint.x, this.checkpoint.y).setVelocity(0, 0);
      if (this.ombre) this.ombre.x = Math.min(this.ombre.x, this.checkpoint.x - this.ombre.displayWidth - 500);
    } else {
      const sens = this.joueur.flipX ? 1 : -1;
      this.joueur.setVelocity(sens * 350, -550);
      this.lacherLumiere();
    }
    this.invincible = true;
    this.joueur.setTint(0xff8080);
    this.tweens.add({
      targets: this.joueur,
      alpha: 0.25,
      duration: 110,
      yoyo: true,
      repeat: 7,
      onComplete: () => {
        this.joueur.setAlpha(1).clearTint();
        this.invincible = false;
      },
    });
  }

  perdu() {
    this.finie = true;
    this.physics.pause();
    this.joueur.setTint(0x5a5470);
    sons.jouer("perdu");
    const objets = [
      this.add.rectangle(0, 0, L_ECRAN, H_ECRAN, 0x0d0a18, 0.75).setOrigin(0),
      texte(this, L_ECRAN / 2, 380, "Les lumières se sont éteintes…", 64, OR, POLICE_TITRE).setOrigin(0.5),
      texte(this, L_ECRAN / 2, 480, "Pas de panique, les enfants comptent sur toi !", 32).setOrigin(0.5),
      texte(this, L_ECRAN / 2, 560, "Espace pour réessayer le niveau", 30, OR).setOrigin(0.5),
    ];
    objets.forEach((o) => o.setScrollFactor(0).setDepth(200));
    this.time.delayedCall(600, () =>
      this.input.keyboard.once("keydown-SPACE", () => this.scene.restart({ niveau: this.numero, secret: this.secret, vies: 3, score: this.scoreDepart, lumiere: this.lumiereDepart }))
    );
  }

  finNiveau(joueur, sapin) {
    if (this.finie) return;
    this.finie = true;
    if (!this.secret) this.registry.set("niveau-fini-" + this.numero, true);
    this.pique = false;
    joueur.setVelocity(0, 0);
    joueur.body.enable = false;
    joueur.play("attente");

    if (sapin.texture.key === "sapin-fin") {
      if (!this.anims.exists("sapin-fin-allume")) this.anims.create({ key: "sapin-fin-allume", frames: this.anims.generateFrameNumbers("sapin-fin", { start: 0, end: 5 }), frameRate: 3.2 });
      sapin.play("sapin-fin-allume");
    } else sapin.play("sapin-allume");
    const halo = this.add.image(sapin.x, sapin.y - 40, "lueur").setBlendMode(Phaser.BlendModes.ADD).setDepth(4).setScale(0.3);
    this.tweens.add({ targets: halo, scale: 2.6, duration: 900, ease: "Back.out" });
    this.fxOr.explode(60, sapin.x, sapin.y - 100);
    sons.jouer("victoire");
    this.rechaufferVillage(1);

    // Animation de victoire : la caméra s'approche, le héros saute de joie,
    // l'étoile du sapin brille, une onde de Lumière et des feux d'artifice dorés partent du sapin
    const cam = this.cameras.main;
    cam.stopFollow();
    cam.pan(sapin.x - 60, sapin.y - 40, 900, "Sine.easeInOut");
    cam.zoomTo(1.35, 900, "Sine.easeInOut");
    if (this.textures.exists("heros-victoire")) {
      // Le héros fête la victoire (6 poses peintes) puis tient une petite Lumière
      joueur.setVisible(false);
      const v = this.add.sprite(joueur.x, joueur.y + 27, "heros-victoire", 0).setOrigin(0.5, 1).setScale(0.46).setDepth(joueur.depth);
      const y0 = v.y;
      [0, 1, 2, 3, 4, 5].forEach((f, i) => this.time.delayedCall(250 + i * 340, () => {
        if (!v.active) return;
        v.setFrame(f);
        if (f === 2) this.tweens.add({ targets: v, y: y0 - 60, duration: 170, yoyo: true, ease: "Quad.out" });
      }));
      this.time.delayedCall(250 + 6 * 340, () => {
        if (!v.active) return;
        const l = this.add.image(v.x + 6, v.y - 30, "lueur").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffd27a).setDepth(v.depth + 0.1).setScale(0.05);
        this.tweens.add({ targets: l, scale: 0.32, duration: 500, ease: "Back.out", onComplete: () => this.tweens.add({ targets: l, scale: 0.24, duration: 600, yoyo: true, repeat: -1 }) });
      });
    } else this.tweens.add({ targets: joueur, y: joueur.y - 70, duration: 260, yoyo: true, repeat: 2, delay: 500, ease: "Quad.out" });
    const etoile = this.add.image(sapin.x, sapin.y - (sapin.texture.key === "sapin-fin" ? 150 : 120), "lueur").setBlendMode(Phaser.BlendModes.ADD).setTint(0xffe8a0).setDepth(6).setScale(0.05);
    this.tweens.add({ targets: etoile, scale: 0.9, duration: 600, delay: 600, ease: "Back.out", onComplete: () => this.tweens.add({ targets: etoile, scale: 0.6, duration: 400, yoyo: true, repeat: -1 }) });
    const onde = this.add.circle(sapin.x, sapin.y - 40, 40).setStrokeStyle(10, 0xffd27a, 0.9).setDepth(6).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: onde, scale: 30, alpha: 0, duration: 1600, delay: 700, ease: "Sine.out", onComplete: () => onde.destroy() });
    [900, 1300, 1700, 2100].forEach((t, i) => this.time.delayedCall(t, () => {
      const fx = sapin.x + (i % 2 ? 1 : -1) * (80 + i * 30);
      const fy = sapin.y - 260 - i * 30;
      this.fxOr.explode(35, fx, fy);
      const eclat = this.add.image(fx, fy, "lueur").setBlendMode(Phaser.BlendModes.ADD).setDepth(6).setTint(i % 2 ? 0xffb060 : 0xfff0c0).setScale(0.1);
      this.tweens.add({ targets: eclat, scale: 1.2, alpha: 0, duration: 700, onComplete: () => eclat.destroy() });
      sons.jouer("eclat");
    }));
    const bravo = texte(this, sapin.x, sapin.y - 330, "Givrebourg brille !", 54, OR, POLICE_TITRE).setOrigin(0.5).setDepth(7).setAlpha(0).setScale(0.6);
    this.tweens.add({ targets: bravo, alpha: 1, scale: 1, duration: 600, delay: 1100, ease: "Back.out" });
    this.time.delayedCall(3300, () => {
      cam.zoomTo(1, 500, "Sine.easeInOut");
      this.tweens.add({ targets: bravo, alpha: 0, duration: 400 });
    });

    const bonus = this.maisons * 50;
    this.score += bonus;
    this.majInterface();

    this.time.delayedCall(3900, () => {
      const dernier = this.numero + 1 >= NIVEAUX.length;
      // Tous les cadeaux trouvés : un passage secret s'ouvre (une fois par partie)
      const versSecret = !this.secret && this.cadeauxTrouves >= this.totalCadeaux && this.totalCadeaux > 0 && !this.registry.get("secret-vu");
      const lignes = [
        `Maisons rallumées : ${this.maisons} / ${this.totalMaisons}`,
        `Éclats de Lumière : ${this.eclats} / ${this.totalEclats}`,
        `Cadeaux cachés : ${this.cadeauxTrouves} / ${this.totalCadeaux}`,
        `Bonus maisons : +${bonus}`,
        `Score : ${this.score}`,
      ];
      const objets = [
        this.add.rectangle(L_ECRAN / 2, H_ECRAN / 2, 900, 520, 0x140f22, 0.92).setStrokeStyle(3, 0xf5c46b),
        texte(this, L_ECRAN / 2, 260, "Niveau terminé !", 72, OR, POLICE_TITRE).setOrigin(0.5),
        texte(this, L_ECRAN / 2, 450, lignes.join("\n"), 34).setOrigin(0.5).setLineSpacing(10),
        texte(this, L_ECRAN / 2, 640, versSecret ? "Tous les cadeaux ! Espace : entrer dans l'ATELIER SECRET (des pouvoirs t'y attendent)" : dernier ? "Espace pour continuer" : "Espace : niveau suivant", 30, OR).setOrigin(0.5),
      ];
      objets.forEach((o) => o.setScrollFactor(0).setDepth(200));
      const partir = () => {
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.cameras.main.once("camerafadeoutcomplete", () => {
          const suite = { vies: this.vies, score: this.score, lumiere: this.lumierePortee || 0 };
          if (versSecret) {
            this.registry.set("secret-vu", true);
            this.scene.start("jeu", { ...suite, niveau: this.numero, secret: true });
          } else if (dernier) this.scene.start("boss", suite);
          else this.scene.start("jeu", { ...suite, niveau: this.numero + 1 });
        });
      };
      this.input.keyboard.once("keydown-SPACE", () => {
        objets.forEach((o) => o.destroy());
        this.boutique(partir);
      });
    });
  }

  // ---------- La boutique du Lampiste : entre deux niveaux, on dépense sa Lumière ----------
  boutique(partir) {
    texturesPnj(this);
    texturesReliques(this);
    const articles = [
      {
        touche: "1", nom: "Un bonnet de laine", detail: "+1 bonnet", prix: 15, image: "icones",
        possible: () => this.vies < viesMax(this), refus: "Tu as déjà tous tes bonnets !", acheter: () => { this.vies++; }
      },
      {
        touche: "2", nom: "Bouclier pour le niveau suivant", detail: "il prend un coup à ta place", prix: 12, image: "relique-bouclier",
        possible: () => !this.registry.get("bouclier-temp"), refus: "Tu en as déjà un !", acheter: () => this.registry.set("bouclier-temp", true)
      },
      {
        touche: "3", nom: "Boussole à cadeaux", detail: "une flèche montre le cadeau caché le plus proche", prix: 10, image: "cadeau",
        possible: () => !this.registry.get("boussole"), refus: "Tu en as déjà une !", acheter: () => this.registry.set("boussole", true)
      },
    ];
    const o = [];
    const fixe = (x) => { x.setScrollFactor(0).setDepth(210); o.push(x); return x; };
    fixe(this.add.rectangle(L_ECRAN / 2, H_ECRAN / 2, 1100, 640, 0x140f22, 0.95).setStrokeStyle(3, 0xf5c46b));
    fixe(texte(this, L_ECRAN / 2, 165, "La boutique du Lampiste", 56, OR, POLICE_TITRE).setOrigin(0.5));
    fixe(this.add.image(300, 250, "pnj-lampiste").setScale(1));
    const bourse = fixe(texte(this, L_ECRAN / 2, 235, "", 32, CREME).setOrigin(0.5));
    const message = fixe(texte(this, L_ECRAN / 2, 640, "", 28, OR).setOrigin(0.5));
    const lignes = articles.map((a, i) => {
      const y = 330 + i * 95;
      fixe(this.add.rectangle(L_ECRAN / 2, y, 960, 80, 0x1f1a33).setStrokeStyle(2, 0xf5c46b, 0.4));
      fixe(texteTouches(this, 430, y, `[${a.touche}]`, 30));
      fixe(this.add.image(510, y, a.image, 0).setScale(a.image === "cadeau" ? 1 : 0.7));
      fixe(texte(this, 560, y - 14, a.nom, 30, CREME, POLICE_TITRE).setOrigin(0, 0.5));
      fixe(texte(this, 560, y + 18, a.detail, 20, CREME).setOrigin(0, 0.5).setAlpha(0.8));
      const prix = fixe(texte(this, 1130, y, `${a.prix} éclats`, 30, OR, POLICE_TITRE).setOrigin(1, 0.5));
      return prix;
    });
    fixe(texteTouches(this, L_ECRAN / 2, 700, "[Espace] continuer", 28));
    const maj = () => {
      bourse.setText(`Ta Lumière : ${this.lumierePortee || 0} éclats   •   Bonnets : ${this.vies}`);
      articles.forEach((a, i) => lignes[i].setColor(a.possible() && (this.lumierePortee || 0) >= a.prix ? "#7CFC9A" : OR));
    };
    maj();
    const acheter = (a) => {
      const avant = this.lumierePortee || 0;
      if (!a.possible()) { message.setText(a.refus); return; }
      if (avant < a.prix) { sons.jouer("aie"); message.setText(`Il te manque ${a.prix - avant} éclats.`); return; }
      this.lumierePortee = avant - a.prix;
      a.acheter();
      sons.jouer("livrer");
      message.setText(`Merci ! ${avant} - ${a.prix} = ${this.lumierePortee} éclats`);
      maj();
    };
    const ecoute = (e) => {
      const a = articles.find((x) => x.touche === e.key);
      if (a) acheter(a);
    };
    this.input.keyboard.on("keydown", ecoute);
    this.time.delayedCall(300, () => this.input.keyboard.once("keydown-SPACE", () => {
      this.input.keyboard.off("keydown", ecoute);
      partir();
    }));
  }

  // Boussole : une flèche au-dessus du héros montre le cadeau caché le plus proche
  majBoussole() {
    if (!this.fleche) return;
    const j = this.joueur;
    const k = this.cadeaux.getChildren().filter((c) => c.active).sort((a, b) => Phaser.Math.Distance.Between(j.x, j.y, a.x, a.y) - Phaser.Math.Distance.Between(j.x, j.y, b.x, b.y))[0];
    if (!k) { this.fleche.setVisible(false); return; }
    const a = Phaser.Math.Angle.Between(j.x, j.y, k.x, k.y);
    this.fleche.setVisible(true).setPosition(j.x + Math.cos(a) * 60, j.y - 20 + Math.sin(a) * 60).setRotation(a);
  }

  // Atelier sombre : la Lumière portée sert de lampe (plus on a d'éclats, plus on voit loin)
  creerObscurite() {
    this.nuit = null;
    if (!this.def.atelier) return;
    if (!this.textures.exists("trou-lumiere")) {
      const t = this.textures.createCanvas("trou-lumiere", 256, 256);
      const c = t.getContext();
      const g = c.createRadialGradient(128, 128, 10, 128, 128, 128);
      g.addColorStop(0, "rgba(0,0,0,1)"); g.addColorStop(0.55, "rgba(0,0,0,0.85)"); g.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = g; c.fillRect(0, 0, 256, 256); t.refresh();
    }
    this.nuit = this.add.renderTexture(0, 0, L_ECRAN, H_ECRAN).setOrigin(0).setScrollFactor(0).setDepth(39);
    this.brosse = this.make.image({ key: "trou-lumiere", add: false });
    this.rayonLampe = 220;
  }

  majObscurite() {
    if (!this.nuit) return;
    const cam = this.cameras.main;
    const cible = Math.min(480, 220 + 12 * (this.lumierePortee || 0));
    this.rayonLampe += (cible - this.rayonLampe) * 0.08;
    this.nuit.clear().fill(0x05030a, 0.9);
    const vacille = 1 + Math.sin(this.time.now / 140) * 0.03;
    this.brosse.setScale((this.rayonLampe * 2 * vacille) / 256);
    this.nuit.erase(this.brosse, this.joueur.x - cam.scrollX, this.joueur.y - cam.scrollY);
    // Les éclats brillent un peu dans le noir : ils montrent le chemin
    this.brosse.setScale(0.35);
    this.eclatsGroupe.getChildren().forEach((e) => {
      const sx = e.x - cam.scrollX, sy = e.y - cam.scrollY;
      if (e.active && sx > -50 && sx < L_ECRAN + 50 && sy > -50 && sy < H_ECRAN + 50) this.nuit.erase(this.brosse, sx, sy);
    });
    // Les reliques brillent dans le noir
    this.brosse.setScale(1.1);
    (this.reliques ? this.reliques.getChildren() : []).forEach((r) => r.active && this.nuit.erase(this.brosse, r.x - cam.scrollX, r.y - cam.scrollY));
  }

  // ---------- Ennemis ----------
  solEn(col, rang) {
    const c = (this.carte[rang] || "")[col];
    return c === "#" || c === "=" || c === "~" || c === "G" || c === "^";
  }

  majCorbeau(e, temps) {
    const j = this.joueur;
    const etat = e.getData("etat") || "vol";
    if (!e.getData("baseY")) e.setData({ baseY: e.y, prochainePique: temps + 2500 + Math.random() * 2000 });
    if (etat === "vol") {
      const ph = e.getData("phase");
      const vit = e.getData("vitesse");
      const vx = Math.cos((temps * vit) / 900 + ph) * (e.getData("amplitude") / 900) * 1000 * vit;
      const vy = Math.cos(temps / 300 + ph) * (24 / 300) * 1000 + (e.getData("baseY") - e.y) * 2;
      e.setVelocity(vx, vy);
      e.setFlipX(vx > 0);
      const dx = j.x - e.x;
      const visible = this.cameras.main.worldView.contains(e.x, e.y);
      if (visible && Math.abs(dx) < 420 && j.y > e.y + 80 && temps > e.getData("prochainePique")) {
        // Il vise : on le voit venir
        e.setData({ etat: "vise", fin: temps + 650 });
        e.setVelocity(0, -60);
        e.setFlipX(dx > 0);
        const alerte = texte(this, e.x, e.y - 50, "!", 46, "#FF9A6B").setOrigin(0.5).setDepth(30);
        this.tweens.add({ targets: alerte, y: alerte.y - 16, alpha: 0, duration: 650, onComplete: () => alerte.destroy() });
        sons.jouer("clic");
      }
    } else if (etat === "vise") {
      if (temps > e.getData("fin")) {
        const angle = Phaser.Math.Angle.Between(e.x, e.y, j.x, j.y + 30);
        e.setData("etat", "pique");
        e.setVelocity(Math.cos(angle) * 780, Math.sin(angle) * 780);
        e.setAngle(Phaser.Math.RadToDeg(angle) + (e.flipX ? 0 : 180));
        sons.jouer("pique");
      }
    } else if (etat === "pique") {
      const b = e.body;
      if (b.blocked.down || b.blocked.left || b.blocked.right || b.touching.down) {
        // Bec planté dans la neige : il est coincé, c'est le moment de lui sauter dessus
        e.setData({ etat: "plante", fin: temps + 1700 });
        e.setVelocity(0, 0).setAngle(e.flipX ? 40 : -40);
        this.impact(e.x, b.bottom);
        sons.jouer("atterrissage");
        this.tweens.add({ targets: e, x: e.x + 3, duration: 70, yoyo: true, repeat: 10 });
      } else if (e.y > this.hauteur - 40 || e.y > e.getData("baseY") + 900) {
        e.setData("etat", "remonte");
      }
    } else if (etat === "plante") {
      if (temps > e.getData("fin")) e.setData("etat", "remonte");
    } else if (etat === "remonte") {
      e.setAngle(0);
      const haut = e.getData("baseY");
      e.setVelocity(0, -320);
      if (e.y <= haut) {
        e.setData({ etat: "vol", prochainePique: temps + 3200 + Math.random() * 2500 });
      }
    }
  }

  patrouiller(ennemi) {
    if (!ennemi.body.blocked.down) return;
    const sens = ennemi.body.velocity.x < 0 ? -1 : 1;
    const devant = Math.floor((ennemi.x + sens * 32) / CASE);
    const dessous = Math.floor(ennemi.body.bottom / CASE);
    const vide = !this.solEn(devant, dessous);
    if (vide || ennemi.body.blocked.left || ennemi.body.blocked.right) {
      ennemi.setVelocityX(-sens * ennemi.getData("vitesse"));
    }
  }

  majEnnemis(temps) {
    this.ennemis.children.each((e) => {
      if (!e.active || e.getData("mort")) return;
      const type = e.getData("type");

      if (type === "robot" || type === "lutin") {
        this.patrouiller(e);
        if (e.body.velocity.x === 0 && e.body.blocked.down) e.setVelocityX(-e.getData("vitesse"));
        e.setFlipX(e.body.velocity.x > 0);
        if (type === "lutin" && e.body.blocked.down && temps > e.getData("prochainSaut")) {
          e.setVelocityY(-760);
          e.setData("prochainSaut", temps + 1300 + Math.random() * 900);
        }
      } else if (type === "corbeau") {
        this.majCorbeau(e, temps);
      } else if (type === "bonhomme") {
        const dx = this.joueur.x - e.x;
        e.setFlipX(dx > 0);
        if (Math.abs(dx) < 900 && temps > e.getData("prochainTir")) {
          e.setData("prochainTir", temps + 2600 / e.getData("vitesse"));
          e.play("bonhomme-lancer");
          e.once("animationcomplete", () => e.active && e.setFrame(0));
          this.time.delayedCall(330, () => this.lancerBoule(e));
        }
      }
    });

    this.traineaux.children.each((t) => {
      if (t.x > t.getData("departX") + 6 * CASE) t.setVelocityX(-150);
      else if (t.x < t.getData("departX")) t.setVelocityX(150);
    });

    this.fusees.children.each((t) => this.majFusee(t));
    this.majChouettes();

    this.boules.children.each((b) => {
      if (b.y > this.hauteur + 200) b.destroy();
    });
  }

  // ---------- Boucle de jeu ----------
  // Remplace un dessin « graphics » (recalculé à chaque image) par des images figées, par tranches
  cuireGraphics(g, y0, y1) {
    const LT = 2048, h = Math.ceil(y1 - y0);
    for (let x0 = 0; x0 < this.largeur; x0 += LT) {
      const l = Math.min(LT, this.largeur - x0);
      const rt = this.add.renderTexture(x0, y0, l, h).setOrigin(0).setDepth(g.depth);
      rt.draw(g, -x0, -y0);
    }
    g.destroy();
  }

  // Les contours lumineux ne sont calculés que pour ce qui est à l'écran (gros gain de fluidité)
  majFX() {
    if (!this.objetsFX || !this.objetsFX.length) return;
    this.compteurFX = ((this.compteurFX || 0) + 1) % 12;
    if (this.compteurFX) return;
    // Ordinateur qui peine (moins de 40 images/s pendant 3 s) : on passe en qualité allégée pour toute la partie
    const fps = this.game.loop.actualFps;
    this.tempsLent = fps < 40 ? (this.tempsLent || 0) + 12 : 0;
    if (this.tempsLent > 180) this.registry.set("qualite-basse", true);
    if (this.registry.get("qualite-basse")) {
      this.objetsFX.forEach((o) => { if (o.active && o.preFX) { o.preFX.clear(); o.resetPipeline(); } });
      this.objetsFX = [];
      this.children.list.forEach((o) => { if (o.type === "ParticleEmitter" && o.frequency > 0 && o.frequency < 200) o.frequency *= 2; });
      return;
    }
    const v = this.cameras.main.worldView;
    this.objetsFX = this.objetsFX.filter((o) => o.active);
    this.objetsFX.forEach((o) => {
      const proche = o.visible && o.x > v.x - 200 && o.x < v.right + 200 && o.y > v.y - 300 && o.y < v.bottom + 300;
      if (proche && !o.preFX.enabled) o.preFX.enable();
      else if (!proche && o.preFX.enabled) { o.resetPipeline(); o.preFX.enabled = false; }
    });
  }

  // Filet de sécurité : si le héros se retrouve coincé dans le sol, on le remonte à la surface
  desincruster() {
    const j = this.joueur;
    if (!j || !j.body || !j.body.enable || this.finie) return;
    const plein = (x, y) => "#~".includes((this.carte[Math.floor(y / CASE)] || "")[Math.floor(x / CASE)] || " ");
    const cx = j.body.center.x, cy = j.body.center.y;
    if (!plein(cx, cy) || !plein(cx, j.body.top + 4)) return;
    let y = cy;
    while (y > 0 && plein(cx, y)) y -= CASE;
    j.setPosition(j.x, Math.floor(y / CASE) * CASE + CASE - j.body.height / 2 - 8).setVelocityY(0);
  }

  // Aimant : les éclats proches filent vers le héros ; le bouclier suit le héros
  majPouvoirs() {
    const j = this.joueur;
    if (!j) return;
    if (this.lumiereAffichee !== this.lumierePortee) { this.lumiereAffichee = this.lumierePortee; this.majInterface(); }
    if (this.anneauBouclier) this.anneauBouclier.setPosition(j.x, j.y + 2).setVisible(!!this.bouclierPret && j.visible);
    if (!this.registry.get("pouvoir-aimant") || !this.eclatsGroupe) return;
    this.eclatsGroupe.getChildren().forEach((e) => {
      if (!e.active) return;
      const dx = j.x - e.x, dy = j.y - e.y;
      if (dx * dx + dy * dy > 230 * 230) return;
      e.x += dx * 0.12;
      e.y += dy * 0.12;
      if (e.body) e.body.updateFromGameObject ? e.body.updateFromGameObject() : e.body.reset(e.x, e.y);
    });
  }

  majBouclier() {
    if (!this.anneauBouclier) return;
    this.tweens.add({ targets: this.anneauBouclier, scale: this.bouclierPret ? { from: 1.6, to: 1 } : 2, alpha: this.bouclierPret ? { from: 0, to: 0.8 } : 0, duration: 300 });
  }

  // Les reliques de l'atelier secret : 4 pouvoirs, posés sur des socles le long du niveau
  poserReliques() {
    this.reliques = this.physics.add.staticGroup();
    if (!this.secret) return;
    texturesReliques(this);
    const W = this.carte[0].length;
    RELIQUES.forEach((r, i) => {
      if (this.registry.get("pouvoir-" + r.cle)) return;
      let col = Math.floor(W * (0.18 + i * 0.21));
      let rs = null;
      for (let k = 0; k < 12 && rs === null; k++) { rs = this.hautSol(col + k); if (rs !== null) col += k; }
      if (rs === null) return;
      const x = col * CASE + CASE / 2, sol = rs * CASE;
      const socle = "relique-" + r.cle + "-socle";
      if (this.textures.exists(socle)) {
        // Relique peinte posée sur son piédestal de pierre
        const halo = this.add.image(x, sol - 80, "lueur").setTint(0xffc860).setBlendMode(Phaser.BlendModes.ADD).setScale(0.75).setAlpha(0.55).setDepth(4.5);
        this.tweens.add({ targets: halo, alpha: 0.25, scale: 0.6, duration: 1100, yoyo: true, repeat: -1 });
        const o = this.reliques.create(x, sol + 4, socle).setOrigin(0.5, 1).setDepth(5).setScale(1.05).refreshBody();
        o.setData({ relique: r, halo });
        const nom = texte(this, x, sol - o.displayHeight - 24, r.nom, 22, OR, POLICE_TITRE).setOrigin(0.5).setDepth(5);
        o.setData("nom", nom);
        return;
      }
      this.add.rectangle(x, sol, 70, 26, 0x2a2140).setOrigin(0.5, 1).setStrokeStyle(2, 0xf5c46b, 0.6).setDepth(4);
      const halo = this.add.image(x, sol - 70, "lueur").setTint(0xffc860).setBlendMode(Phaser.BlendModes.ADD).setScale(0.6).setAlpha(0.6).setDepth(4.5);
      this.tweens.add({ targets: halo, alpha: 0.3, scale: 0.5, duration: 900, yoyo: true, repeat: -1 });
      const cleImage = r.cle === "bonnet" && !this.textures.exists("relique-bonnet") ? "icones" : "relique-" + r.cle;
      const o = this.reliques.create(x, sol - 70, cleImage, 0).setDepth(5).setScale(1.1);
      if (r.cle === "bonnet") o.setTint(0xffd27a);
      o.setData({ relique: r, halo });
      this.tweens.add({ targets: o, y: o.y - 12, duration: 1000, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      const nom = texte(this, x, sol - 140, r.nom, 22, OR, POLICE_TITRE).setOrigin(0.5).setDepth(5);
      o.setData("nom", nom);
    });
    this.physics.add.overlap(this.joueur, this.reliques, (j, o) => this.prendreRelique(o));
  }

  prendreRelique(o) {
    if (!o.active) return;
    const r = o.getData("relique");
    this.registry.set("pouvoir-" + r.cle, true);
    o.getData("halo").destroy();
    o.getData("nom").destroy();
    this.fxOr.explode(50, o.x, o.y);
    o.destroy();
    sons.jouer("victoire");
    this.cameras.main.flash(250, 255, 220, 150);
    if (r.cle === "bonnet") this.vies = viesMax(this);
    if (r.cle === "bouclier") { this.bouclierPret = true; this.majBouclier(); }
    this.majInterface();
    this.afficherPouvoirs();
    // Grand panneau qui explique le pouvoir
    const fond = this.add.rectangle(L_ECRAN / 2, 300, 820, 190, 0x140f22, 0.92).setStrokeStyle(3, 0xf5c46b);
    const t1 = texte(this, L_ECRAN / 2, 245, "Nouveau pouvoir : " + r.nom, 40, OR, POLICE_TITRE).setOrigin(0.5);
    const t2 = texte(this, L_ECRAN / 2, 325, r.texte, 30).setOrigin(0.5).setAlign("center");
    const tout = [fond, t1, t2];
    tout.forEach((x) => x.setScrollFactor(0).setDepth(120).setAlpha(0));
    this.tweens.add({ targets: tout, alpha: 1, duration: 300, hold: 3200, yoyo: true, onComplete: () => tout.forEach((x) => x.destroy()) });
  }

  // Petites icônes des pouvoirs gagnés, sous les bonnets
  afficherPouvoirs() {
    texturesReliques(this);
    (this.iconesPouvoirs || []).forEach((i) => i.destroy());
    this.iconesPouvoirs = [];
    RELIQUES.filter((r) => r.cle !== "bonnet" && this.registry.get("pouvoir-" + r.cle)).forEach((r, i) => {
      const ic = this.add.image(40 + i * 44, 104, "relique-" + r.cle).setScale(0.6).setScrollFactor(0).setDepth(101);
      this.iconesPouvoirs.push(ic);
    });
  }

  // ---------- Personnages, quêtes et dialogues ----------
  poserQuete() {
    this.pnj = null;
    this.objetsQuete = null;
    const q = !this.secret && QUETES[this.numero];
    if (!q) return;
    texturesPnj(this);
    const etat = this.registry.get("quete-" + q.id) || 0;
    const W = this.carte[0].length;
    // Le personnage attend sur un sol plat, près de la position prévue
    let col = Math.floor(W * q.position), rs = null;
    for (let k = 0; k < 20 && rs === null; k++) { const c = col + (k % 2 ? -1 : 1) * Math.ceil(k / 2); rs = this.hautSol(c); if (rs !== null) col = c; }
    if (rs === null) return;
    const x = col * CASE + CASE / 2, y = rs * CASE;
    const peint = this.textures.get(q.image).frameTotal > 2;
    const pnj = this.add.sprite(x, y + 2, q.image, peint && etat >= 3 ? 3 : 0).setOrigin(0.5, 1).setDepth(6)
      .setScale(peint ? 1 : q.image === "pnj-lina" ? 1.25 : 1.15);
    // Les personnages peints regardent vers la droite : on les tourne vers le joueur qui arrive de la gauche
    pnj.setFlipX(peint || q.image === "pnj-lina" || q.image === "pnj-lampiste");
    pnj.setData("peint", peint);
    this.tweens.add({ targets: pnj, scaleY: pnj.scaleY * 1.03, duration: 1100, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    const nom = texte(this, x, y - pnj.displayHeight - 22, q.pnj, 22, CREME, POLICE_TITRE).setOrigin(0.5).setDepth(6);
    const marque = texte(this, x, y - pnj.displayHeight - 58, etat >= 3 ? "" : etat === 0 ? "!" : "?", 46, OR, POLICE_TITRE).setOrigin(0.5).setDepth(6);
    this.tweens.add({ targets: marque, y: marque.y - 10, duration: 500, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    const indice = texteTouches(this, x, y - pnj.displayHeight - 100, "[E] Parler", 22).setDepth(30).setAlpha(0);
    this.pnj = { q, sprite: pnj, marque, indice };
    // Objets de la quête : on remplace des éclats déjà placés (donc toujours atteignables)
    this.objetsQuete = this.physics.add.staticGroup();
    this.trouvesQuete = 0;
    if (etat >= 2) { this.trouvesQuete = q.objets.length; return; }
    const eclats = this.eclatsGroupe.getChildren().slice();
    q.objets.forEach((f) => {
      const cible = W * CASE * f;
      const e = eclats.filter((o) => o.active && !o.pris).sort((a, b) => Math.abs(a.x - cible) - Math.abs(b.x - cible))[0];
      if (!e) return;
      e.pris = true;
      const o = this.objetsQuete.create(e.x, e.y - 6, q.objet).setDepth(9);
      this.contour(o, 0xffd27a, 1.6);
      this.tweens.add({ targets: o, y: o.y - 10, duration: 800, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      o.setVisible(etat >= 1);
      if (o.body) o.body.enable = etat >= 1;
      e.destroy();
      this.totalEclats = Math.max(0, (this.totalEclats || 0) - 1);
    });
    this.physics.add.overlap(this.joueur, this.objetsQuete, (j, o) => this.ramasserObjetQuete(o));
  }

  ramasserObjetQuete(o) {
    if (!o.active || !o.visible) return;
    const q = this.pnj.q;
    this.fxOr.explode(25, o.x, o.y);
    o.destroy();
    this.trouvesQuete++;
    sons.jouer("livrer");
    const t = q.objets.length;
    if (this.trouvesQuete >= t) {
      this.registry.set("quete-" + q.id, 2);
      this.pnj.marque.setText("?").setColor("#7CFC9A");
      this.bulle(this.joueur.x, this.joueur.y - 80, `${t > 1 ? `Les ${t} ${q.nomObjet}` : `Les ${q.nomObjet}`} !\nRetourne voir ${q.pnj}`, 30);
    } else this.bulle(this.joueur.x, this.joueur.y - 80, `${q.nomObjet} : ${this.trouvesQuete} / ${t}`, 30);
  }

  // ---------- Ponts de Lumière : on dépense ses éclats pour faire apparaître un pont doré ----------
  poserPonts() {
    this.socles = [];
    if (this.secret) return;
    const W = this.carte[0].length;
    const departs = this.traineaux ? this.traineaux.getChildren().map((t) => Math.floor(t.getData("departX") / CASE)) : [];
    let col = 6, n = 0;
    while (col < W - 6 && n < 2) {
      if (this.hautSol(col) !== null || this.hautSol(col - 1) === null) { col++; continue; }
      let fin = col;
      while (fin < W && this.hautSol(fin) === null) fin++;
      const largeur = fin - col, rg = this.hautSol(col - 1), rd = this.hautSol(fin);
      const libre = !departs.some((d) => d >= col - 4 && d <= fin + 2) && !(this.pnj && Math.abs(this.pnj.sprite.x / CASE - col) < 6);
      if (largeur >= 3 && largeur <= 9 && rd !== null && Math.abs(rg - rd) <= 1 && libre && fin < W - 4) {
        this.creerSocle(col - 1, rg, col, fin, Math.min(rg, rd));
        n++;
      }
      col = fin + 1;
    }
  }

  creerSocle(colSocle, rangSol, deb, fin, rangPont) {
    const x = colSocle * CASE + CASE / 2 - 10, y = rangSol * CASE;
    const prix = fin - deb; // une planche de Lumière = un éclat
    const pied = this.add.rectangle(x, y, 34, 56, 0x2a2140).setOrigin(0.5, 1).setStrokeStyle(2, 0xf5c46b, 0.7).setDepth(5);
    const flamme = this.add.image(x, y - 66, "lueur").setTint(0xffc860).setBlendMode(Phaser.BlendModes.ADD).setScale(0.25).setAlpha(0.5).setDepth(5.1);
    this.tweens.add({ targets: flamme, alpha: 0.25, duration: 700, yoyo: true, repeat: -1 });
    const etiquette = texte(this, x, y - 110, `${prix} éclats`, 24, OR, POLICE_TITRE).setOrigin(0.5).setDepth(16);
    const indice = texteTouches(this, x, y - 145, "[E] Pont de Lumière", 20).setDepth(30).setAlpha(0);
    this.socles.push({ x, y, prix, deb, fin, rangPont, pied, flamme, etiquette, indice, fait: false });
  }

  payerPont(s) {
    const porte = this.lumierePortee || 0;
    if (porte < s.prix) {
      sons.jouer("aie");
      this.bulle(s.x, s.y - 190, `Il faut ${s.prix} éclats. Tu en as ${porte} : il en manque ${s.prix - porte} !`, 26, "#FFB0B0");
      return;
    }
    s.fait = true;
    this.lumierePortee = porte - s.prix;
    this.majInterface();
    s.etiquette.destroy();
    s.indice.destroy();
    this.tweens.add({ targets: s.flamme, scale: 0.6, alpha: 0.8, duration: 400 });
    this.bulle(s.x, s.y - 160, `${porte} - ${s.prix} = ${this.lumierePortee}`, 28);
    // Les planches apparaissent une à une, on compte avec elles
    for (let i = 0; i < s.prix; i++) {
      this.time.delayedCall(150 + i * 160, () => {
        const px = (s.deb + i) * CASE + CASE / 2, py = s.rangPont * CASE;
        const planche = this.plateformes.create(px, py + 6, "plateforme").setTint(0xffd27a).setDepth(4);
        planche.setDisplaySize(CASE, 12).refreshBody();
        planche.body.checkCollision.down = false;
        planche.body.checkCollision.left = false;
        planche.body.checkCollision.right = false;
        const lu = this.add.image(px, py + 6, "lueur").setTint(0xffc860).setBlendMode(Phaser.BlendModes.ADD).setScale(0.35, 0.12).setAlpha(0.7).setDepth(3.9);
        this.tweens.add({ targets: lu, alpha: 0.35, duration: 900, yoyo: true, repeat: -1 });
        this.fxOr.explode(6, px, py);
        const num = texte(this, px, py - 30, String(i + 1), 26, OR, POLICE_TITRE).setOrigin(0.5).setDepth(16);
        this.tweens.add({ targets: num, y: num.y - 40, alpha: 0, duration: 800, onComplete: () => num.destroy() });
        sons.jouer("eclat");
      });
    }
    // Au milieu du pont, un trésor de Lumière : un bonnet en plus
    this.time.delayedCall(300 + s.prix * 160, () => {
      const mx = (s.deb + s.prix / 2) * CASE, my = s.rangPont * CASE - 34;
      const t = this.tresors.create(mx, my, "cadeau").setTint(0xffd98a).setScale(1.15).setDepth(9);
      this.contour(t, 0xffc46b, 2);
      this.tweens.add({ targets: t, angle: { from: -6, to: 6 }, duration: 700, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    });
  }

  majSocles() {
    (this.socles || []).forEach((s) => {
      if (s.fait) return;
      const pres = Math.abs(this.joueur.x - s.x) < 100 && Math.abs(this.joueur.y - s.y) < 140;
      s.indice.setAlpha(s.indice.alpha + ((pres ? 1 : 0) - s.indice.alpha) * 0.2);
      s.etiquette.setColor((this.lumierePortee || 0) >= s.prix ? "#7CFC9A" : OR);
    });
  }

  interagir() {
    if (this.enDialogue) return this.suiteDialogue();
    const socle = (this.socles || []).find((s) => !s.fait && Math.abs(this.joueur.x - s.x) < 100 && Math.abs(this.joueur.y - s.y) < 140);
    if (socle && !this.enPause && !this.finie) return this.payerPont(socle);
    if (!this.pnj || this.enPause || this.finie || this.time.now - (this.finDialogueT || -9999) < 500) return;
    const { q, sprite } = this.pnj;
    if (Math.abs(this.joueur.x - sprite.x) > 110 || Math.abs(this.joueur.y - (sprite.y - 40)) > 140) return;
    const etat = this.registry.get("quete-" + q.id) || 0;
    if (etat === 0) {
      this.dialogue(q.pnj, q.debut, () => {
        this.registry.set("quete-" + q.id, 1);
        this.pnj.marque.setText("?");
        this.objetsQuete.getChildren().forEach((o) => { o.setVisible(true); o.body.enable = true; this.fxOr.explode(8, o.x, o.y); });
      });
    } else if (etat === 1) this.dialogue(q.pnj, q.rappel(this.trouvesQuete, q.objets.length));
    else if (etat === 2) {
      this.dialogue(q.pnj, q.fin, () => {
        this.registry.set("quete-" + q.id, 3);
        this.pnj.marque.setText("");
        this.vies = Math.min(this.vies + 1, viesMax(this));
        this.score += 500;
        if (q.recompense === "carte") this.registry.set("carte", true);
        if (q.recompense === "eclats") this.lumierePortee = (this.lumierePortee || 0) + 8;
        sons.jouer("victoire");
        this.fxOr.explode(60, sprite.x, sprite.y - 60);
        this.cameras.main.flash(200, 255, 220, 150);
        this.majInterface();
        this.bulle(sprite.x, sprite.y - 170, q.recompense === "carte" ? "+1 bonnet  •  Carte de Givrebourg !" : "+1 bonnet  •  +8 Lumière", 30);
      });
    } else this.dialogue(q.pnj, ["Merci encore, petit porteur de Lumière !"]);
  }

  // Boîte de dialogue en bas de l'écran, texte écrit lettre par lettre
  dialogue(nom, lignes, fin) {
    this.enDialogue = true;
    this.physics.pause();
    this.joueur.anims.play("attente", true);
    const fond = this.add.rectangle(L_ECRAN / 2, H_ECRAN - 130, 1320, 200, 0x140f22, 0.94).setStrokeStyle(3, 0xf5c46b);
    const tNom = texte(this, 190, H_ECRAN - 215, nom, 30, OR, POLICE_TITRE).setOrigin(0, 0.5);
    const tTexte = texte(this, 190, H_ECRAN - 175, "", 30).setOrigin(0, 0).setWordWrapWidth(1220);
    const tSuite = texteTouches(this, L_ECRAN - 210, H_ECRAN - 52, "[E] suite", 22);
    this.boiteDialogue = [fond, tNom, tTexte, tSuite];
    this.boiteDialogue.forEach((o) => o.setScrollFactor(0).setDepth(160));
    this.dlg = { lignes, i: -1, tTexte, fin, ecrit: true };
    this.suiteDialogue();
  }

  suiteDialogue() {
    const d = this.dlg;
    if (!d) return;
    if (!d.ecrit) { // un appui pendant l'écriture affiche toute la ligne
      d.minuteur.remove(); d.tTexte.setText(d.lignes[d.i]); d.ecrit = true; return;
    }
    d.i++;
    if (d.i >= d.lignes.length) {
      this.boiteDialogue.forEach((o) => o.destroy());
      this.dlg = null;
      this.finDialogueT = this.time.now;
      this.physics.resume();
      this.time.delayedCall(150, () => {
        this.enDialogue = false;
        [this.fleches.space, this.fleches.up].forEach((k) => Phaser.Input.Keyboard.JustDown(k));
      });
      if (d.fin) d.fin();
      return;
    }
    const ligne = d.lignes[d.i];
    let n = 0;
    d.ecrit = false;
    d.tTexte.setText("");
    sons.jouer("eclat");
    d.minuteur = this.time.addEvent({
      delay: 28, repeat: ligne.length - 1, callback: () => {
        d.tTexte.setText(ligne.slice(0, ++n));
        if (n >= ligne.length) d.ecrit = true;
      }
    });
  }

  majPnj() {
    if (!this.pnj) return;
    // Pose du personnage : 0 attend, 1 parle, 2 montre le chemin, 3 heureux (quête finie)
    const sp = this.pnj.sprite;
    if (sp.getData("peint")) {
      const etat = this.registry.get("quete-" + this.pnj.q.id) || 0;
      const pose = this.enDialogue ? (etat >= 2 ? 3 : etat === 1 ? 2 : 1) : etat >= 3 ? 3 : 0;
      if (sp.frame.name !== pose) sp.setFrame(pose);
    }
    const { sprite, indice } = this.pnj;
    const pres = Math.abs(this.joueur.x - sprite.x) < 110 && Math.abs(this.joueur.y - (sprite.y - 40)) < 140 && !this.enDialogue;
    indice.setAlpha(indice.alpha + ((pres ? 1 : 0) - indice.alpha) * 0.2);
    sprite.setFlipX(this.joueur.x < sprite.x);
  }

  update(temps) {
    this.majPnj();
    this.majSocles();
    this.majObscurite();
    this.majBoussole();
    if (this.enDialogue) { this.joueur.setVelocityX(0); return; }
    this.majPouvoirs();
    this.desincruster();
    this.majFX();
    this.majPanoramas();
    this.majPoissons();
    // Parallaxe : plus c'est loin, moins ça bouge
    const camX = this.cameras.main.scrollX;
    this.lointaine.tilePositionX = camX * 0.25;
    this.proche.tilePositionX = camX * 0.5;
    if (this.fond) this.fond.tilePositionX = camX * 0.15;
    if (this.milieu) this.milieu.tilePositionX = (camX * this.milieu.getData("vitesse")) / this.milieu.tileScaleX;
    if (this.proche2) this.proche2.tilePositionX = (camX * this.proche2.getData("vitesse")) / this.proche2.tileScaleX;
    if (this.loin) this.loin.tilePositionX = (camX * this.loin.getData("vitesse")) / this.loin.tileScaleX;
    if (this.eaux) this.eaux.forEach((e) => (e.tilePositionX += 0.4));
    this.devant.tilePositionX = camX * 1.25;
    if (this.devantHaut) {
      this.devantHaut.tilePositionX = (camX * 1.25) / 0.8;
      this.devantBas.tilePositionX = (camX * 1.35) / 0.8;
    }

    if (this.finie || this.enPause) return;

    const j = this.joueur;
    const corps = j.body;
    const gauche = this.fleches.left.isDown || this.lettres.q.isDown || this.lettres.a.isDown;
    const droite = this.fleches.right.isDown || this.lettres.d.isDown;
    const toucheSaut = this.fleches.up.isDown || this.fleches.space.isDown || this.lettres.z.isDown || this.lettres.w.isDown;
    const appuiSaut =
      Phaser.Input.Keyboard.JustDown(this.fleches.up) ||
      Phaser.Input.Keyboard.JustDown(this.fleches.space) ||
      Phaser.Input.Keyboard.JustDown(this.lettres.z) ||
      Phaser.Input.Keyboard.JustDown(this.lettres.w);
    const appuiBas = Phaser.Input.Keyboard.JustDown(this.fleches.down) || Phaser.Input.Keyboard.JustDown(this.lettres.s);
    const auSol = corps.blocked.down || corps.touching.down;

    if (auSol) this.tempsSol = temps;
    if (appuiSaut) this.tempsAppuiSaut = temps;

    // Fin du saut piqué : on touche le sol
    if (this.pique && auSol) {
      this.pique = false;
      sons.jouer("atterrissage");
      this.cameras.main.shake(110, 0.006);
      this.impact(j.x, corps.bottom);
      // (pas d'écrasement vertical : changer la hauteur du corps le faisait passer à travers le sol)
      this.tweens.add({ targets: j, scaleX: 1.15, duration: 80, yoyo: true });
    }

    // Courir (sur la glace, on accélère et on freine lentement)
    const cible = (droite ? VITESSE : 0) - (gauche ? VITESSE : 0);
    if (this.pique) {
      j.setVelocityX(0);
    } else if (this.surGlace) {
      j.setVelocityX(corps.velocity.x + (cible - corps.velocity.x) * 0.035);
    } else {
      j.setVelocityX(cible);
    }
    if (this.rafale && !this.pique && !this.surGlace && !this.aLAbri() && !(this.traineauSous && this.time.now - this.tempsTraineau < 120)) j.setVelocityX(corps.velocity.x + this.rafale * (auSol ? 0.45 : 1));
    // Élan du traîneau : debout dessus on avance avec lui, et on garde son élan en sautant
    const surTraineau = this.traineauSous && this.time.now - this.tempsTraineau < 120;
    if (surTraineau) this.elan = this.traineauSous.body.velocity.x;
    else if (auSol) this.elan = 0;
    else if (this.elan) this.elan *= 0.985;
    if (this.elan && !this.pique) j.setVelocityX(corps.velocity.x + this.elan);
    if (cible < 0) j.setFlipX(true);
    if (cible > 0) j.setFlipX(false);

    // Sauter (petite tolérance juste après avoir quitté le bord)
    const peutSauter = temps - this.tempsSol < 110;
    if (temps - this.tempsAppuiSaut < 120 && peutSauter && !this.pique) {
      j.setVelocityY(SAUT);
      this.sautEnCours = true;
      this.tempsSol = -1000;
      this.tempsAppuiSaut = -1000;
      sons.jouer("saut");
    }
    // Bottes de givre : un deuxième saut en l'air
    if (auSol) this.doubleFait = false;
    else if (appuiSaut && !peutSauter && !this.pique && !this.doubleFait && this.registry.get("pouvoir-bottes") && !(this.jetpackFin > this.time.now)) {
      this.doubleFait = true;
      j.setVelocityY(SAUT * 0.88);
      this.sautEnCours = true;
      this.tempsAppuiSaut = -1000;
      sons.jouer("saut");
      this.add.particles(j.x, j.y + 26, "flocon", {
        speedX: { min: -160, max: 160 }, speedY: { min: 20, max: 120 }, scale: { start: 1.4, end: 0 }, tint: [0xd8ecff, 0xffffff],
        lifespan: 450, quantity: 14, emitting: false,
      }).setDepth(19).explode(14);
    }
    // Lâcher la touche tôt = saut plus court
    if (this.sautEnCours && !toucheSaut && corps.velocity.y < SAUT_COURT) j.setVelocityY(SAUT_COURT);
    if (corps.velocity.y >= 0) this.sautEnCours = false;

    // Jetpack : rester appuyé sur Saut pour voler (quelques secondes)
    this.majJetpack(toucheSaut, auSol);
    if (this.aura) {
      const p = Math.min(this.lumierePortee, 25);
      this.aura.setPosition(j.x, j.y).setScale(0.15 + p * 0.022).setAlpha(p ? 0.25 + p * 0.012 + Math.sin(temps / 250) * 0.05 : 0);
    }
    // Le nombre au-dessus des cheminées passe au vert quand on porte assez de Lumière
    if (temps - (this.dernierMajEtiquettes || 0) > 200) {
      this.dernierMajEtiquettes = temps;
      this.cheminees.getChildren().forEach((c) => {
        const et = c.getData("etiquette");
        if (et && et[1].active) et[1].setColor(this.lumierePortee >= c.getData("besoin") ? "#9BE58A" : OR);
      });
    }

    // Saut piqué
    if (appuiBas && !auSol && !this.pique) {
      this.pique = true;
      this.yPique = j.y;
      this.sautEnCours = false;
      j.setVelocity(0, PIQUE);
      sons.jouer("pique");
    }

    // Animations du héros
    if (this.pique) {
      j.anims.stop();
      j.setTexture("joueur", 2);
    } else if (!auSol) {
      j.play(corps.velocity.y < 0 ? "monte" : "tombe", true);
    } else if (Math.abs(corps.velocity.x) > 20) {
      j.play("course", true);
      j.anims.timeScale = Math.max(0.5, Math.abs(corps.velocity.x) / VITESSE);
    } else {
      j.play("attente", true);
      j.anims.timeScale = 1;
    }

    this.majEnnemis(temps);
    this.majPieges();
    this.majBanquises(temps);
    this.majCaches();
    this.majOmbre(this.game.loop.delta);

    // Chute dans un trou
    if (j.y > this.hauteur + 100) this.perdreVie(true);
    // Plouf ! Dans l'eau glacée, on repart du dernier point de reprise
    const fond = this.carte[this.carte.length - 1];
    if (!this.finie && "wb".includes(fond[Math.floor(j.x / CASE)] || " ") && corps.bottom > (this.carte.length - 1) * CASE + 30) {
      this.add.sprite(j.x, (this.carte.length - 1) * CASE + 4, "impact").setTint(0x9fe8ff).setDepth(23).setScale(1.4).play("impact");
      sons.jouer("craque");
      this.perdreVie(true);
    }

    this.surGlace = false;
  }
}

// =====================================================================
//  LE BOSS : le Grand Éteigneur, dans son atelier sous la ville
//  Phase 1 : les lanternes-réponses (calcul mental)
//  Phase 2 : les étoiles à attraper dans l'ordre croissant
//  Phase 3 : le compte juste (remplir son chapeau-chaudron)
//  On ne perd jamais tout : si on n'a plus de bonnets, on recommence la phase.
// =====================================================================

// Dessin du boss géant mécanique (silhouette de théâtre d'ombres)
function creerTexturesBoss(scene) {
  if (scene.textures.exists("boss-geant")) return;
  const t = scene.textures.createCanvas("boss-geant", 420, 620);
  const c = t.getContext();
  const sombre = "#120d1e";
  const bord = "#4a3878";
  c.lineCap = "round";
  c.lineJoin = "round";
  // Jambes longues articulées
  c.strokeStyle = sombre;
  c.lineWidth = 26;
  c.beginPath(); c.moveTo(180, 430); c.lineTo(130, 520); c.lineTo(150, 610); c.stroke();
  c.beginPath(); c.moveTo(240, 430); c.lineTo(295, 520); c.lineTo(275, 610); c.stroke();
  c.fillStyle = sombre;
  c.fillRect(118, 598, 60, 16);
  c.fillRect(252, 598, 60, 16);
  // Manteau
  c.beginPath();
  c.moveTo(150, 250); c.lineTo(270, 250); c.lineTo(310, 450); c.lineTo(110, 450); c.closePath();
  c.fill();
  // Bras qui pendent jusqu'aux genoux
  c.lineWidth = 18;
  c.beginPath(); c.moveTo(155, 270); c.lineTo(95, 380); c.lineTo(70, 500); c.stroke();
  c.beginPath(); c.moveTo(265, 270); c.lineTo(330, 380); c.lineTo(350, 500); c.stroke();
  c.lineWidth = 7;
  [[70, 500, -1], [350, 500, 1]].forEach(([x, y, s]) => {
    for (let k = -1; k <= 1; k++) { c.beginPath(); c.moveTo(x, y); c.lineTo(x + s * 10 + k * 12, y + 34); c.stroke(); }
  });
  // Tête-chapeau pointue terminée en spirale
  c.beginPath();
  c.moveTo(140, 258); c.lineTo(285, 258); c.quadraticCurveTo(250, 120, 232, 60);
  c.quadraticCurveTo(226, 30, 250, 22);
  c.arc(250, 40, 18, -Math.PI / 2, Math.PI * 1.3, false);
  c.quadraticCurveTo(205, 120, 140, 258);
  c.fill();
  c.fillRect(120, 246, 185, 18); // bord du chapeau
  // Liserés violets (lumière froide qui découpe la silhouette)
  c.strokeStyle = bord;
  c.lineWidth = 3;
  c.beginPath(); c.moveTo(150, 252); c.lineTo(110, 450); c.stroke();
  c.beginPath(); c.moveTo(285, 258); c.quadraticCurveTo(250, 120, 232, 60); c.stroke();
  c.beginPath(); c.moveTo(120, 246); c.lineTo(305, 246); c.stroke();
  // Boutons-rouages sur le manteau
  c.strokeStyle = "#2c2244";
  c.lineWidth = 4;
  [300, 350, 400].forEach((y) => { c.beginPath(); c.arc(210, y, 9, 0, Math.PI * 2); c.stroke(); });
  // L'œil unique en spirale
  c.strokeStyle = "#b48cff";
  c.lineWidth = 4;
  c.beginPath();
  for (let a = 0; a < Math.PI * 5; a += 0.2) {
    const rr = 2 + a * 1.6;
    const x = 212 + Math.cos(a) * rr;
    const y = 200 + Math.sin(a) * rr;
    a === 0 ? c.moveTo(x, y) : c.lineTo(x, y);
  }
  c.stroke();
  t.refresh();

  // Clé de remontoir (dans son dos, elle tourne)
  const k = scene.textures.createCanvas("cle-boss", 120, 60);
  const ck = k.getContext();
  ck.fillStyle = "#2a2140";
  ck.fillRect(0, 26, 60, 8);
  ck.beginPath(); ck.ellipse(80, 30, 26, 22, 0, 0, Math.PI * 2); ck.fill();
  ck.fillStyle = "#120d1e";
  ck.beginPath(); ck.ellipse(80, 30, 10, 8, 0, 0, Math.PI * 2); ck.fill();
  k.refresh();

  // Onde de choc qui court sur le sol
  const o = scene.textures.createCanvas("onde", 120, 70);
  const co = o.getContext();
  const d = co.createLinearGradient(0, 0, 120, 0);
  d.addColorStop(0, "rgba(180,140,255,0)");
  d.addColorStop(1, "rgba(200,170,255,0.95)");
  co.fillStyle = d;
  co.beginPath(); co.moveTo(0, 70); co.quadraticCurveTo(80, 60, 110, 0); co.lineTo(120, 70); co.closePath(); co.fill();
  o.refresh();
}

// =====================================================================
//  MINI-JEU DANS LA MAISON : partager la bûche en parts égales (fractions)
// =====================================================================
class Maison extends Phaser.Scene {
  constructor() {
    super("maison");
  }

  init(data) {
    this.niveau = data.niveau || 0;
    this.enfants = [2, 3, 4, 6][this.niveau] || 4;
    this.coupes = [];
    this.etape = "intro";
    this.choix = 0;
    this.bonus = 0;
  }

  create() {
    const L = L_ECRAN, H = H_ECRAN;
    this.cameras.main.fadeIn(400);
    // ---- La pièce ----
    // Image Gemini de la pièce si elle est là ; sinon la pièce dessinée par code
    this.piece = this.textures.exists("piece-maison");
    this.dy = this.piece ? 150 : 0;
    const g = this.add.graphics();
    if (this.piece) {
      this.add.image(L / 2, H / 2, "piece-maison").setDisplaySize(L, H);
      const feu = this.add.image(330, 600, "lueur").setTint(0xff9a3c).setBlendMode(Phaser.BlendModes.ADD).setScale(1.6).setAlpha(0.5);
      this.tweens.add({ targets: feu, scale: 1.4, alpha: 0.35, duration: 300, yoyo: true, repeat: -1 });
    } else {
      g.fillStyle(0x241a36).fillRect(0, 0, L, H);
      g.fillStyle(0x2c2140).fillRect(0, 0, L, 360);
      g.fillStyle(0x140f1e).fillRect(0, 720, L, 180); // plancher
      g.lineStyle(2, 0x241b32);
      for (let x = 0; x < L; x += 120) g.lineBetween(x, 720, x - 60, H);
      // fenêtre sur la nuit enneigée
      g.fillStyle(0x0d0a1e).fillRect(640, 110, 320, 230);
      g.fillStyle(0xdfe8ff);
      for (let i = 0; i < 40; i++) g.fillCircle(645 + Math.random() * 310, 115 + Math.random() * 220, Math.random() * 2 + 0.5);
      g.lineStyle(10, 0x3a2c50).strokeRect(640, 110, 320, 230).lineBetween(800, 110, 800, 340).lineBetween(640, 225, 960, 225);
      // cheminée avec un feu (la Lumière rapportée !)
      g.fillStyle(0x3a2c50).fillRect(60, 380, 300, 340);
      g.fillStyle(0x0d0a14).fillRect(110, 480, 200, 240);
      g.fillStyle(0x4a3a64).fillRect(40, 360, 340, 30);
      const feu = this.add.image(210, 650, "lueur").setTint(0xff9a3c).setBlendMode(Phaser.BlendModes.ADD).setScale(1.3);
      this.tweens.add({ targets: feu, scale: 1.1, alpha: 0.7, duration: 300, yoyo: true, repeat: -1 });
      this.add.particles(0, 0, "etincelle", {
        x: { min: 160, max: 260 }, y: 700, speedY: { min: -120, max: -60 }, speedX: { min: -20, max: 20 },
        scale: { start: 1.2, end: 0 }, tint: [0xfff0a0, 0xffb040, 0xff6020], lifespan: 700, frequency: 40, blendMode: "ADD",
      });
      // le sapin allumé
      this.add.image(1440, 730, "sapin", 3).setOrigin(0.5, 1).setScale(1.5);
      this.add.image(1440, 520, "lueur").setBlendMode(Phaser.BlendModes.ADD).setScale(2).setAlpha(0.35);

    }

    // ---- Les enfants, derrière la table ----
    const debut = 800 - (this.enfants - 1) * 85;
    this.places = [];
    const echarpes = [0xd94040, 0x4fa3d9, 0x7bc96a, 0xe0b040, 0xc070d0, 0xf08a50];
    this.spritesEnfants = [];
    const peints = this.textures.exists("enfants");
    for (let i = 0; i < this.enfants; i++) {
      const x = debut + i * 170;
      if (peints) {
        // Enfants dessinés (Gemini) : 0-5 ils attendent, 6-11 ils sont contents avec leur part
        const e = this.add.sprite(x, (this.piece ? 562 : 470) + this.dy, "enfants", i).setOrigin(0.5, 1).setScale(0.95);
        this.tweens.add({ targets: e, y: e.y - 6, duration: 500 + i * 60, yoyo: true, repeat: -1, ease: "Sine.inOut" });
        this.spritesEnfants.push(e);
        this.places.push(x);
        continue;
      }
      const e = this.add.graphics();
      e.fillStyle(0x0d0a14).fillCircle(x, 430, 34).fillRoundedRect(x - 40, 455, 80, 110, 24);
      e.fillStyle(echarpes[i % echarpes.length]).fillRect(x - 36, 458, 72, 14);
      e.fillStyle(0xfff4d8).fillCircle(x - 11, 426, 4).fillCircle(x + 11, 426, 4);
      this.tweens.add({ targets: e, y: -6, duration: 500 + i * 60, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      this.places.push(x);
    }

    // ---- La table et la bûche ----
    if (!this.piece) {
      g.fillStyle(0x3a2a20).fillRect(260, 560, 1080, 40);
      g.fillStyle(0x24180f).fillRect(300, 600, 30, 120).fillRect(1270, 600, 30, 120);
    }
    this.X0 = 350;
    this.LARG = 900;
    this.buche = this.add.graphics();
    this.bucheImg = null;
    if (this.textures.exists("buche")) {
      this.bucheImg = this.add.image(this.X0, 585 + this.dy, "buche").setOrigin(0, 1).setDisplaySize(this.LARG, 190);
    } else this.dessinerBuche(this.buche, this.X0, this.LARG);

    // ---- Le couteau qui va et vient ----
    this.couteau = this.add.container(this.X0, 430);
    if (this.textures.exists("couteau")) {
      this.couteau.add(this.add.image(0, 20, "couteau").setOrigin(0.5, 1));
      this.couteau.y = 400 + this.dy;
    } else {
      const lame = this.add.graphics();
      lame.fillStyle(0xdfe8ff).fillTriangle(-8, 0, 8, 0, 0, 70);
      lame.fillStyle(0x5a3a20).fillRect(-7, -46, 14, 46);
      lame.fillStyle(0xf5c46b).fillRect(-12, -4, 24, 6);
      this.couteau.add(lame);
    }
    this.vitesse = [260, 300, 340, 380][this.niveau] || 340;
    this.sens = 1;

    // ---- Textes ----
    this.panneau = this.add.rectangle(L / 2, 70, 1300, 110, 0x0d0a18, 0.85).setStrokeStyle(2, 0xf5c46b);
    this.consigne = texteTouches(this, L / 2, 70, `Partage la bûche en ${this.enfants} parts ÉGALES pour les ${this.enfants} enfants.\nAppuie sur [Espace] pour couper quand le couteau est au bon endroit.`, 26);
    this.compteur = texte(this, L / 2, this.piece ? 862 : 770, `Coupes : 0 / ${this.enfants - 1}`, 32, OR, POLICE_TITRE).setOrigin(0.5);

    this.touches = this.input.keyboard.addKeys("SPACE,DOWN,LEFT,RIGHT,ENTER,Q,D,S");

    // ---- Écran d'explication avant de commencer ----
    this.couteau.setVisible(false);
    this.panneau.setVisible(false);
    this.consigne.setVisible(false);
    this.compteur.setVisible(false);
    const n = this.enfants;
    const voile = this.add.rectangle(L / 2, H / 2, L, H, 0x0d0a18, 0.72).setDepth(50);
    const cadre = this.add.rectangle(L / 2, H / 2, 1100, 520, 0x140f22, 0.96).setStrokeStyle(3, 0xf5c46b).setDepth(51);
    const titre = texte(this, L / 2, H / 2 - 200, "Le goûter des enfants", 64, OR, POLICE_TITRE).setOrigin(0.5).setDepth(52);
    const corps = texte(this, L / 2, H / 2 - 20,
      `Tu as rallumé leur maison !\nPour te remercier, les ${n} enfants partagent la bûche de Noël.\n\n` +
      `Aide-les à la couper en ${n} parts ÉGALES :\nchacun doit avoir exactement autant que les autres.`, 32).setOrigin(0.5).setAlign("center").setLineSpacing(8).setDepth(52);
    const go = texteTouches(this, L / 2, H / 2 + 170, "Le couteau va et vient : appuie sur [Espace] pour couper.\n[Espace] pour commencer", 28);
    [].concat(go).forEach((o) => o && o.setDepth && o.setDepth(52));
    this.tweens.add({ targets: titre, scale: 1.05, duration: 800, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    this.intro = [voile, cadre, titre, corps].concat(go);
  }

  commencer() {
    this.intro.forEach((o) => o && o.destroy && o.destroy());
    this.couteau.setVisible(true);
    this.panneau.setVisible(true);
    this.consigne.setVisible(true);
    this.compteur.setVisible(true);
    this.etape = "couper";
  }

  dessinerBuche(g, x, l) {
    g.clear();
    g.fillStyle(0x5a3420).fillRoundedRect(x, 500, l, 64, 22);
    g.lineStyle(3, 0x3a2010);
    for (let i = 30; i < l; i += 46) g.lineBetween(x + i, 512, x + i + 18, 556);
    g.fillStyle(0xf4eedd).fillRoundedRect(x, 494, l, 18, 9);
    for (let i = 20; i < l; i += 60) g.fillCircle(x + i, 512, 7);
    g.fillStyle(0x3f7a3a).fillCircle(x + 40, 494, 10).fillCircle(x + l - 40, 494, 10);
    g.fillStyle(0xd94040).fillCircle(x + 52, 490, 5).fillCircle(x + l - 52, 490, 5);
  }

  update(temps, delta) {
    const k = this.touches;
    const appui = (t) => Phaser.Input.Keyboard.JustDown(t);
    if (this.etape === "intro") {
      if (appui(k.SPACE) || appui(k.ENTER)) this.commencer();
      return;
    }
    if (this.etape === "couper") {
      this.couteau.x += this.sens * this.vitesse * (delta / 1000);
      if (this.couteau.x > this.X0 + this.LARG - 10) this.sens = -1;
      if (this.couteau.x < this.X0 + 10) this.sens = 1;
      if (appui(k.SPACE) || appui(k.DOWN) || appui(k.S)) this.couper();
    } else if (this.etape === "question") {
      if (appui(k.LEFT) || appui(k.Q)) this.choisir(-1);
      if (appui(k.RIGHT) || appui(k.D)) this.choisir(1);
      if (appui(k.ENTER) || appui(k.SPACE)) this.repondre();
    } else if (this.etape === "fin") {
      if (appui(k.ENTER) || appui(k.SPACE)) this.sortir();
    }
  }

  couper() {
    const x = this.couteau.x;
    this.coupes.push(x);
    sons.jouer("casse");
    const yC = this.couteau.y;
    this.tweens.add({ targets: this.couteau, y: yC + 50, duration: 80, yoyo: true });
    const trait = this.add.graphics();
    if (this.bucheImg) trait.lineStyle(5, 0x1a0f08).lineBetween(x, 412 + this.dy, x, 582 + this.dy);
    else trait.lineStyle(4, 0x1a0f08).lineBetween(x, 492, x, 566);
    this.traits = (this.traits || []).concat(trait);
    this.compteur.setText(`Coupes : ${this.coupes.length} / ${this.enfants - 1}`);
    if (this.coupes.length >= this.enfants - 1) {
      this.etape = "attente";
      this.time.delayedCall(500, () => this.verifier());
    }
  }

  verifier() {
    this.couteau.setVisible(false);
    const part = this.LARG / this.enfants;
    const ideales = [];
    for (let i = 1; i < this.enfants; i++) ideales.push(this.X0 + i * part);
    const coupes = this.coupes.slice().sort((a, b) => a - b);
    const ecart = coupes.reduce((t, c, i) => t + Math.abs(c - ideales[i]), 0) / coupes.length;
    // Les bonnes places des coupes, en or
    const g = this.add.graphics();
    ideales.forEach((x) => {
      g.lineStyle(5, 0xf5c46b, 0.95).lineBetween(x, this.bucheImg ? 395 + this.dy : 470, x, 600 + this.dy);
    });
    let message, couleur;
    if (ecart < 25) { message = "Parfait ! Les parts sont bien égales"; couleur = OR; this.bonus += 150; sons.jouer("victoire"); }
    else if (ecart < 60) { message = "Presque ! Les traits dorés montrent les parts égales"; couleur = CREME; this.bonus += 80; sons.jouer("eclat"); }
    else { message = "Oh, les parts ne sont pas égales…\nLes traits dorés montrent où couper"; couleur = "#FFB0B0"; this.bonus += 30; sons.jouer("aie"); }
    this.compteur.setText(message).setColor(couleur);
    // Chaque enfant reçoit une part égale (on montre les vraies parts égales)
    this.time.delayedCall(2200, () => {
      this.compteur.setText("");
      g.destroy();
      this.buche.clear();
      (this.traits || []).forEach((t) => t.destroy());
      if (this.bucheImg) {
        // La bûche se sépare en parts égales, chacune glisse sur l'assiette d'un enfant
        const src = this.textures.get("buche").getSourceImage();
        const k = src.width / this.LARG;
        this.bucheImg.setVisible(false);
        for (let i = 0; i < this.enfants; i++) {
          const tx = this.places[i];
          if (this.textures.exists("assiette")) this.add.image(tx, 600 + this.dy, "assiette").setScale(Math.min(1, 150 / 130 * (part / 160))).setDepth(1);
          const p = this.add.image(this.X0, 585 + this.dy, "buche").setOrigin(0, 1).setDisplaySize(this.LARG, 190).setDepth(2);
          p.setCrop(i * part * k + 3, 0, part * k - 6, src.height);
          this.tweens.add({
            targets: p, x: this.X0 + (tx - (this.X0 + i * part + part / 2)), y: 600 + this.dy, duration: 700, delay: i * 120, ease: "Back.out",
            onComplete: () => {
              const e = this.spritesEnfants[i];
              if (e) {
                // La part reste dans l'assiette : l'enfant saute de joie (pose d'attente, mains libres)
                this.tweens.killTweensOf(e);
                e.setFrame(i + 6); // bras levés, mains vides : la part reste dans l'assiette
                // La grosse tranche est remplacée par une petite part posée dans l'assiette
                if (this.textures.exists("part-buche")) {
                  const pb = this.add.image(tx, 612 + this.dy, "part-buche").setOrigin(0.5, 1).setDepth(2).setAlpha(0);
                  pb.setScale(Math.min(0.9, 70 / pb.height));
                  this.tweens.add({ targets: pb, alpha: 1, duration: 200 });
                  this.tweens.add({ targets: p, alpha: 0, duration: 200, onComplete: () => p.destroy() });
                }
                const y0 = (this.piece ? 562 : 470) + this.dy;
                e.y = y0;
                this.tweens.add({ targets: e, y: y0 - 26, duration: 180, yoyo: true, repeat: 2, ease: "Quad.out" });
                const etoile = this.add.text(tx, y0 - 150, "★", { fontSize: "40px", color: "#ffd77a" }).setOrigin(0.5).setDepth(5).setAlpha(0);
                this.tweens.add({ targets: etoile, alpha: 1, y: y0 - 190, duration: 400, yoyo: true, hold: 300, onComplete: () => etoile.destroy() });
              }
            },
          });
        }
      } else {
        for (let i = 0; i < this.enfants; i++) {
          const p = this.add.graphics();
          this.dessinerBuche(p, this.X0 + i * part + 4, part - 8);
          this.tweens.add({ targets: p, x: this.places[i] - (this.X0 + i * part + part / 2), y: -10, duration: 700, delay: i * 120, ease: "Back.out" });
        }
      }
      this.time.delayedCall(900 + this.enfants * 120, () => this.poserQuestion());
    });
  }

  poserQuestion() {
    this.etape = "question";
    const n = this.enfants;
    const juste = `1/${n}`;
    const faux = [`1/${n + 1}`, `${n}/1`, `1/${n - 1}`].filter((f) => f !== juste && f !== "1/1");
    this.reponses = Phaser.Utils.Array.Shuffle([juste, faux[0], faux[1]]);
    this.juste = juste;
    this.consigne.destroy();
    this.consigne = texteTouches(this, L_ECRAN / 2, 70, `Quelle part de la bûche a chaque enfant ?\n[←] [→] pour choisir   ·   [Entrée] pour valider`, 26);
    this.boutons = this.reponses.map((r, i) => {
      const x = L_ECRAN / 2 + (i - 1) * 260;
      const yB = this.piece ? 280 : 680;
      const fond = this.add.rectangle(x, yB, 200, 110, 0x140f22, 0.92).setStrokeStyle(3, 0x5a5680);
      const t = texte(this, x, yB, r, 56, CREME, POLICE_TITRE).setOrigin(0.5);
      return { fond, t };
    });
    this.choix = 0;
    this.choisir(0);
  }

  choisir(d) {
    this.choix = (this.choix + d + 3) % 3;
    this.boutons.forEach((b, i) => {
      b.fond.setStrokeStyle(3, i === this.choix ? 0xf5c46b : 0x5a5680);
      b.t.setColor(i === this.choix ? OR : CREME);
      b.fond.setScale(i === this.choix ? 1.08 : 1);
    });
    if (d) sons.jouer("clic");
  }

  repondre() {
    this.etape = "fin";
    const n = this.enfants;
    const bon = this.reponses[this.choix] === this.juste;
    this.boutons.forEach((b, i) => {
      if (this.reponses[i] === this.juste) b.fond.setStrokeStyle(4, 0x7bc96a);
      else if (i === this.choix) b.fond.setStrokeStyle(4, 0xd94040);
    });
    let message;
    if (bon) {
      this.bonus += 100;
      sons.jouer("livrer");
      message = `Bravo ! La bûche est coupée en ${n} parts égales :\nchaque enfant a 1/${n} de la bûche.`;
    } else {
      sons.jouer("aie");
      message = `Pas tout à fait… La bûche est coupée en ${n} parts égales,\ndonc chaque enfant a 1/${n} (une part sur ${n}).`;
    }
    this.add.rectangle(L_ECRAN / 2, 820, 1300, 120, 0x0d0a18, 0.9).setStrokeStyle(2, 0xf5c46b);
    texte(this, L_ECRAN / 2, 805, message, 30, bon ? OR : CREME).setOrigin(0.5).setAlign("center");
    texteTouches(this, L_ECRAN / 2, 862, `Bonus : +${this.bonus}   ·   [Entrée] pour repartir`, 22, OR);
  }

  sortir() {
    this.etape = "sortie";
    this.cameras.main.fadeOut(400);
    this.cameras.main.once("camerafadeoutcomplete", () => {
      const jeu = this.scene.get("jeu");
      jeu.score += this.bonus;
      jeu.majInterface();
      // Retour dans la rue : le héros ressort de la cheminée
      const cam = jeu.cameras.main;
      cam.setZoom(1);
      jeu.joueur.setVisible(true);
      jeu.joueur.body.enable = true;
      jeu.joueur.setPosition(jeu.checkpoint.x, jeu.checkpoint.y - 40).setVelocity(0, -500);
      cam.startFollow(jeu.joueur, true, 0.12, 0.12);
      cam.fadeIn(500);
      jeu.bulle(jeu.joueur.x, jeu.joueur.y - 80, `Merci ! +${this.bonus}`, 34);
      this.scene.resume("jeu");
      this.scene.stop();
    });
  }
}

class Boss extends Phaser.Scene {
  constructor() {
    super("boss");
  }

  init(data) {
    this.vies = Math.max(3, data.vies || 3);
    this.score = data.score || 0;
    this.phase = data.phase || 1;
    // La scène peut redémarrer : on remet tout à zéro
    this.fini = false;
    this.enAttaque = false;
    this.etourdi = false;
    this.pique = false;
    this.porte = null;
    this.lanternes = null;
    this.etoiles = null;
    this.boules = null;
    this.grace = 0;
  }

  create() {
    creerTexturesBoss(this);
    creerTexturesSol(this, 4);
    if (sons) sons.changerStyle(5);
    this.SOL = 760;
    const LARGE = 1780;
    this.LARGE = LARGE;
    this.physics.world.setBounds(0, 0, LARGE, H_ECRAN);
    this.cameras.main.setBounds(0, 0, LARGE, H_ECRAN);

    // ---- Plan 1 : le fond de l'atelier (bouge peu) ----
    this.add.image(LARGE / 2, H_ECRAN / 2 - 20, "atelier-complet").setDisplaySize(1880, 1060).setScrollFactor(0.35).setTint(0x6e6890).setDepth(-20);
    this.lumiere = this.add.image(LARGE / 2, 330, "lueur").setBlendMode(Phaser.BlendModes.ADD).setScale(1.8).setAlpha(0.45).setScrollFactor(0.35).setDepth(-19);
    this.tweens.add({ targets: this.lumiere, alpha: 0.25, duration: 1400, yoyo: true, repeat: -1 });
    // brume violette entre le fond et le milieu
    this.add.rectangle(LARGE / 2, H_ECRAN / 2, LARGE * 2, H_ECRAN, 0x1a1430, 0.45).setScrollFactor(0).setDepth(-15);

    // ---- Plan 2 : engrenages géants et chaînes (vitesse moyenne) ----
    [[180, 220, 4.2, 1], [620, 110, 2.6, -1], [1250, 180, 3.6, 1], [1760, 300, 2.8, -1]].forEach(([x, y, e, sens]) => {
      const g = this.add.image(x, y, "engrenage").setScale(e).setTint(0x221a38).setScrollFactor(0.65).setDepth(-12).setAlpha(0.95);
      this.tweens.add({ targets: g, angle: 360 * sens, duration: 26000 / (4.5 - e + 1), repeat: -1 });
    });
    const chaines = this.add.graphics().setScrollFactor(0.8).setDepth(-11);
    [120, 420, 860, 1320, 1700].forEach((x, i) => {
      chaines.fillStyle(0x140f22);
      for (let y = 0; y < 220 + (i % 3) * 90; y += 22) chaines.fillEllipse(x, y, i % 2 ? 10 : 14, 18);
    });
    // vapeur qui sort des tuyaux
    this.add.particles(0, 0, "flocon", {
      x: { min: 0, max: LARGE }, y: 640,
      speedY: { min: -60, max: -30 }, scale: { start: 2, end: 6 }, alpha: { start: 0.12, end: 0 },
      tint: 0xb8b0d8, lifespan: 4000, frequency: 260,
    }).setScrollFactor(0.8).setDepth(-10);

    // ---- Plan 3 : le sol et les passerelles où l'on joue ----
    this.solides = this.physics.add.staticGroup();
    this.add.tileSprite(LARGE / 2, this.SOL + 32, LARGE, 64, "sol4-0").setDepth(2);
    this.add.tileSprite(LARGE / 2, this.SOL + 64 + 80, LARGE, 160, "terre4-0").setDepth(2).setTint(0x8a84a8);
    const sol = this.add.zone(LARGE / 2, this.SOL + 100, LARGE, 200);
    this.physics.add.existing(sol, true);
    this.solides.add(sol);
    const passerelles = this.add.graphics().setDepth(1);
    [[330, 560], [720, 470], [1110, 560]].forEach(([x, y]) => {
      // chaînes qui tiennent la passerelle au plafond
      passerelles.lineStyle(5, 0x140f22).lineBetween(x - 80, 0, x - 80, y).lineBetween(x + 80, 0, x + 80, y);
      passerelles.lineStyle(2, 0x5a5680).lineBetween(x - 82, 0, x - 82, y).lineBetween(x + 78, 0, x + 78, y);
      // passerelle épaisse avec un liseré doré : on voit tout de suite où marcher
      passerelles.fillStyle(0x140f22).fillRect(x - 116, y - 4, 232, 30);
      passerelles.fillStyle(0xf5c46b, 0.85).fillRect(x - 116, y - 13, 232, 3);
      const p = this.add.tileSprite(x, y, 224, 24, "plateforme").setDepth(2);
      this.physics.add.existing(p, true);
      p.body.checkCollision.down = false;
      p.body.checkCollision.left = false;
      p.body.checkCollision.right = false;
      this.solides.add(p);
    });

    // ---- Plan 4 : silhouettes du premier plan (bougent plus vite que nous) ----
    [[-40, 900, 5.5], [LARGE + 40, 880, 6], [LARGE / 2, 1000, 4]].forEach(([x, y, e]) => {
      const g = this.add.image(x, y, "engrenage").setScale(e).setTint(0x07050d).setScrollFactor(1.25).setDepth(40);
      this.tweens.add({ targets: g, angle: -360, duration: 30000, repeat: -1 });
    });
    this.add.particles(0, 0, "etincelle", {
      x: { min: 0, max: LARGE }, y: 920,
      speedY: { min: -90, max: -40 }, speedX: { min: -20, max: 20 },
      scale: { start: 0.5, end: 0 }, alpha: { start: 0.9, end: 0 },
      tint: [0xffb040, 0xff7a3c], blendMode: "ADD", lifespan: 5000, frequency: 220,
    }).setDepth(41);

    // ---- Le Grand Éteigneur (ton dessin) ----
    this.bossX = 1460;
    this.boss = this.add.container(this.bossX, this.SOL);
    const contreJour = this.add.image(0, -300, "lueur").setTint(0x8a6cff).setBlendMode(Phaser.BlendModes.ADD).setScale(2.6, 3.4).setAlpha(0.3);
    this.corpsBoss = this.add.sprite(0, 4, "boss-combat", 0).setOrigin(0.5, 1);
    if (!this.anims.exists("boss-attente")) this.anims.create({ key: "boss-attente", frames: this.anims.generateFrameNumbers("boss-combat", { frames: [0, 1] }), frameRate: 3, repeat: -1 });
    // Vraie marche (feuille Gemini) si elle est là, sinon la respiration sur place
    if (this.textures.exists("boss-marche") && !this.anims.exists("boss-marche")) this.anims.create({ key: "boss-marche", frames: this.anims.generateFrameNumbers("boss-marche", { start: 0, end: 5 }), frameRate: 7, repeat: -1 });
    this.animBoss = this.anims.exists("boss-marche") ? "boss-marche" : "boss-attente";
    this.corpsBoss.play(this.animBoss);
    this.oeil = this.add.image(-56, -415, "lueur").setTint(0xb48cff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.55);
    this.boss.add([contreJour, this.corpsBoss, this.oeil]).setDepth(5);
    this.tweens.add({ targets: this.oeil, alpha: 0.5, duration: 600, yoyo: true, repeat: -1 });
    if (this.animBoss === "boss-attente") this.respiration = this.tweens.add({ targets: this.corpsBoss, scaleY: 0.97, scaleX: 1.02, duration: 900, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    // il fait les cent pas sur la droite de l'atelier
    this.marche = this.tweens.add({
      targets: this.boss, x: { from: 1560, to: 1360 }, duration: 3000, yoyo: true, repeat: -1, ease: this.animBoss === "boss-marche" ? "Linear" : "Sine.inOut",
      onUpdate: () => { this.bossX = this.boss.x; },
      onYoyo: () => { this.corpsBoss.setFlipX(true); this.oeil.x = 56; },
      onRepeat: () => { this.corpsBoss.setFlipX(false); this.oeil.x = -56; },
    });
    // Zone de la tête (pour le saut dessus) et du chapeau (pour les boules)
    this.tete = this.add.zone(this.bossX, this.SOL - 330, 190, 150);
    this.physics.add.existing(this.tete, true);
    this.etourdi = false;
    this.pvMax = 7;
    this.pv = this.pvMax - [0, 0, 3, 5][this.phase];

    // Héros
    this.joueur = this.physics.add.sprite(200, this.SOL - 60, "joueur", 0).setDepth(20);
    this.joueur.body.setSize(28, 48).setOffset(14, 7);
    this.joueur.setCollideWorldBounds(true);
    this.physics.add.collider(this.joueur, this.solides);
    this.cameras.main.startFollow(this.joueur, true, 0.08, 0.08);
    this.tempsSol = 0;
    this.tempsAppuiSaut = -1000;
    this.invincible = false;
    this.porte = null;

    this.fleches = this.input.keyboard.createCursorKeys();
    this.lettres = this.input.keyboard.addKeys("Z,Q,S,D,A,W,E,X");
    this.input.keyboard.on("keydown-M", () => sons.basculerMusique());

    // Attaques : ondes de choc au sol et boules de suie qui tombent
    this.ondes = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(this.joueur, this.ondes, (j, o) => {
      o.destroy();
      this.blesser();
    });
    this.nAttaque = 0;
    this.time.addEvent({ delay: 4600, loop: true, callback: () => this.attaque() });

    this.indiceE = texteTouches(this, 0, 0, "[E]", 22).setDepth(60).setVisible(false);
    this.creerInterface();
    this.cameras.main.fadeIn(600);
    this.annonce(["", "Le Grand Éteigneur !", "Il se relève !", "Dernière chance pour lui !"][this.phase], () => this.demarrerPhase());
  }

  // La tête suit le boss
  majTete() {
    const b = this.boss;
    const haut = 415;
    this.tete.setPosition(b.x - 20, b.y - haut);
    this.tete.body.updateFromGameObject();
  }

  // Enlève un objet, son texte et ses collisions
  retirer(o) {
    if (!o || o.retire) return;
    o.retire = true;
    (o.collisions || []).forEach((c) => this.physics.world.removeCollider(c));
    if (o.texte) o.texte.destroy();
    if (o.halo) o.halo.destroy();
    o.destroy();
  }

  // ---------- Interface ----------
  creerInterface() {
    this.add.rectangle(0, 0, L_ECRAN, 84, 0x0d0a18, 0.7).setOrigin(0).setDepth(100).setScrollFactor(0);
    this.iconesVies = [];
    for (let i = 0; i < viesMax(this); i++) this.iconesVies.push(this.add.image(46 + i * 52, 42, "icones", 0).setDepth(101).setScrollFactor(0));
    texte(this, L_ECRAN / 2, 26, "Le Grand Éteigneur", 26, "#C9B8FF", POLICE_TITRE).setOrigin(0.5).setDepth(101).setScrollFactor(0);
    this.barre = this.add.rectangle(L_ECRAN / 2 - 300, 58, 600, 14, 0xb48cff).setOrigin(0, 0.5).setDepth(101).setScrollFactor(0);
    this.add.rectangle(L_ECRAN / 2, 58, 604, 18).setStrokeStyle(2, 0xf4eedd).setDepth(101).setScrollFactor(0);
    this.panneau = this.add.container(L_ECRAN / 2, 150).setDepth(90).setScrollFactor(0);
    this.panneauFond = this.add.rectangle(0, 0, 760, 96, 0x0d0a18, 0.8).setStrokeStyle(2, 0xf5c46b);
    this.panneauTexte = texte(this, 0, 0, "", 44, CREME, POLICE_TITRE).setOrigin(0.5);
    this.panneau.add([this.panneauFond, this.panneauTexte]).setVisible(false);
    this.majInterface();
  }

  majInterface() {
    this.iconesVies.forEach((ic, i) => ic.setVisible(i < this.vies));
    this.barre.width = 600 * Math.max(0, this.pv) / this.pvMax;
  }

  question(t) {
    this.panneauTexte.setText(t);
    this.panneau.setVisible(true);
    this.tweens.add({ targets: this.panneau, scale: { from: 0.8, to: 1 }, duration: 250, ease: "Back.out" });
  }

  annonce(t, suite) {
    const f = this.add.rectangle(L_ECRAN / 2, 420, L_ECRAN, 180, 0x0d0a18, 0.75).setDepth(110).setScrollFactor(0);
    const tx = texte(this, L_ECRAN / 2, 420, t, 72, OR, POLICE_TITRE).setOrigin(0.5).setDepth(111).setScrollFactor(0);
    this.tweens.add({ targets: [f, tx], alpha: { from: 1, to: 0 }, delay: 1500, duration: 500, onComplete: () => { f.destroy(); tx.destroy(); if (suite) suite(); } });
  }

  bulle(x, y, contenu, taille = 30, couleur = OR) {
    const cam = this.cameras.main;
    x = Phaser.Math.Clamp(x, cam.scrollX + 320, cam.scrollX + L_ECRAN - 320);
    const t = texte(this, x, y, contenu, taille, couleur).setOrigin(0.5).setDepth(95);
    this.tweens.add({ targets: t, y: y - 60, alpha: 0, duration: 1800, ease: "Sine.out", onComplete: () => t.destroy() });
  }

  // ---------- Déroulé des phases ----------
  demarrerPhase() {
    if (this.phase === 1) {
      this.restant = 3;
      this.questionLanternes();
    } else if (this.phase === 2) {
      this.restant = 2;
      this.manche = 0;
      this.mancheEtoiles();
    } else {
      this.restant = 2;
      this.manche = 0;
      this.mancheBoules();
    }
  }

  // Phase 1 : une opération, trois lanternes, une seule est juste
  questionLanternes() {
    if (this.lanternes) this.lanternes.forEach((l) => this.retirer(l));
    const type = Phaser.Math.Between(0, 2);
    let enonce, juste;
    if (type === 0) {
      const a = Phaser.Math.Between(3, 9), b = Phaser.Math.Between(3, 9);
      enonce = `${a} × ${b} = ?`; juste = a * b;
    } else if (type === 1) {
      const a = Phaser.Math.Between(15, 60), b = Phaser.Math.Between(12, 39);
      enonce = `${a} + ${b} = ?`; juste = a + b;
    } else {
      const a = Phaser.Math.Between(3, 12) * 2;
      enonce = `La moitié de ${a} = ?`; juste = a / 2;
    }
    const faux1 = juste + Phaser.Math.RND.pick([-10, -2, -1, 1, 2, 10]);
    let faux2 = juste + Phaser.Math.RND.pick([-3, 3, 4, -4, 5]);
    if (faux2 === faux1) faux2 += 7;
    const valeurs = Phaser.Utils.Array.Shuffle([juste, faux1, faux2]);
    this.question(enonce + "\nSaute dans la bonne lanterne !");
    this.panneauFond.height = 130;
    this.panneauTexte.setFontSize(36);
    this.reponseJuste = juste;
    this.lanternes = valeurs.map((v, i) => {
      const x = [330, 720, 1110][i];
      const halo = this.add.image(x, 310, "lueur").setBlendMode(Phaser.BlendModes.ADD).setScale(0.7).setAlpha(0.35).setDepth(5);
      const l = this.physics.add.staticSprite(x, 300, "lanterne", 0).setDepth(6).setTint(0xd8d0f0);
      l.halo = halo;
      l.body.setSize(70, 110);
      l.setData("valeur", v);
      l.texte = texte(this, x, 312, String(v), 40, "#FFF4D8", POLICE_TITRE).setOrigin(0.5).setDepth(7);
      this.tweens.add({ targets: [l, l.texte], angle: { from: -4, to: 4 }, duration: 1500 + i * 200, yoyo: true, repeat: -1, ease: "Sine.inOut" });
      l.collisions = [this.physics.add.overlap(this.joueur, l, () => this.choisirLanterne(l))];
      return l;
    });
    this.choixFait = false;
  }

  choisirLanterne(l) {
    if (this.choixFait || this.etourdi) return;
    this.choixFait = true;
    if (l.getData("valeur") === this.reponseJuste) {
      l.setFrame(1).clearTint();
      l.halo.setAlpha(0.9).setScale(1.2);
      sons.jouer("livrer");
      this.rayon(l.x, l.y);
      this.etourdir(() => this.questionLanternes());
    } else {
      l.setFrame(2);
      sons.jouer("aie");
      this.bulle(l.x, l.y - 100, `Non… la réponse était ${this.reponseJuste}`, 30, "#FFB0B0");
      this.lanternes.forEach((x) => x.getData("valeur") === this.reponseJuste && x.setFrame(1));
      this.rire();
      this.time.delayedCall(2200, () => this.questionLanternes());
    }
  }

  // Phase 2 : des étoiles numérotées à attraper de la plus petite à la plus grande
  mancheEtoiles() {
    if (this.etoiles) this.etoiles.forEach((e) => this.retirer(e));
    const series = [
      [12, 21, 102, 120, 201],
      [0.5, 1.25, 1.5, 2, 2.05],
      [0.09, 0.9, 1.09, 1.9, 9],
    ];
    const valeurs = series[this.manche % series.length];
    this.ordre = valeurs.slice();
    this.prochaine = 0;
    this.question("Attrape les étoiles avec E\nde la plus PETITE à la plus GRANDE");
    this.panneauFond.height = 130;
    this.panneauTexte.setFontSize(34);
    const places = Phaser.Utils.Array.Shuffle([[150, 690], [330, 490], [560, 690], [720, 400], [960, 690], [1110, 490]]).slice(0, 5);
    const melange = Phaser.Utils.Array.Shuffle(valeurs.slice());
    this.etoiles = melange.map((v, i) => {
      const [x, y] = places[i];
      const e = this.physics.add.staticSprite(x, y, "etoile", 0).setDepth(6);
      e.setData("valeur", v);
      e.texte = texte(this, x, y + 46, String(v).replace(".", ","), 32, "#FFF4D8").setOrigin(0.5).setDepth(7);
      this.tweens.add({ targets: e, angle: 360, duration: 6000, repeat: -1 });
      e.collisions = [this.physics.add.overlap(this.joueur, e, () => e.setData("proche", this.time.now))];
      return e;
    });
  }

  attraperEtoile(e) {
    if (!e.active || e.getData("prise") || this.etourdi) return;
    const v = e.getData("valeur");
    if (v === this.ordre[this.prochaine]) {
      e.setData("prise", true).setFrame(1);
      sons.jouer("eclat");
      this.tweens.add({ targets: [e, e.texte], alpha: 0.35, duration: 300 });
      this.prochaine++;
      if (this.prochaine === this.ordre.length) {
        this.etoiles.forEach((x) => this.rayon(x.x, x.y));
        this.etourdir(() => { this.manche++; this.mancheEtoiles(); });
      }
    } else {
      // Mauvais ordre : on montre le bon ordre et on recommence
      sons.jouer("aie");
      this.bulle(this.cameras.main.midPoint.x, 250, "L'ordre était : " + this.ordre.map((x) => String(x).replace(".", ",")).join(" < "), 30, "#FFB0B0");
      this.prochaine = 0;
      this.etoiles.forEach((x) => { x.setData("prise", false).setFrame(0).setAlpha(1); x.texte.setAlpha(1); });
      this.rire();
    }
  }

  // Phase 3 : boules numérotées à lancer dans son chapeau pour arriver pile au total
  mancheBoules() {
    if (this.boules) this.boules.forEach((b) => this.retirer(b));
    this.cibleTotal = [9, 13, 17][this.manche % 3];
    this.total = 0;
    this.majCompte();
    this.boules = [];
    for (let i = 0; i < 4; i++) this.nouvelleBoule(i);
  }

  majCompte() {
    this.question(`Remplis son chapeau : ${this.total} / ${this.cibleTotal}\nRamasse une boule, puis E pour lancer`);
    this.panneauFond.height = 130;
    this.panneauTexte.setFontSize(34);
  }

  nouvelleBoule(i) {
    const x = 140 + i * 210;
    let v = Phaser.Math.Between(1, 6);
    // Toujours au moins une boule qui permet de finir pile le compte
    const reste = this.cibleTotal - this.total;
    const utile = (this.boules || []).some((b) => b.active && !b.retire && !b.getData("lancee") && b.getData("valeur") <= reste);
    if (reste > 0 && !utile) v = Phaser.Math.Between(1, Math.min(6, reste));
    const b = this.physics.add.sprite(x, this.SOL - 200, "boule-boss", 0).setDepth(8);
    b.body.setCircle(24, 8, 8);
    b.setData({ valeur: v, place: i });
    b.texte = texte(this, x, this.SOL - 200, String(v), 30, "#1a1424").setOrigin(0.5).setDepth(9);
    b.collisions = [this.physics.add.collider(b, this.solides)];
    b.collisions.push(this.physics.add.overlap(this.joueur, b, () => {
      if (this.porte || b.getData("lancee")) return;
      this.porte = b;
      b.body.setAllowGravity(false);
      b.setVelocity(0, 0);
      sons.jouer("clic");
    }));
    this.boules.push(b);
  }

  lancer() {
    const b = this.porte;
    if (!b) return;
    this.porte = null;
    b.setData("lancee", true);
    b.body.setAllowGravity(true);
    // Lancer en cloche vers le chapeau, plus ou moins fort selon la distance
    const dx = this.tete.x - b.x;
    b.setVelocity(Phaser.Math.Clamp(dx * 0.95, 300, 1150), -1050);
    this.joueur.anims.play("lancer", true);
    sons.jouer("lancer");
    b.collisions.push(this.physics.add.overlap(b, this.tete, () => {
      if (!b.active || !b.body.enable) return;
      this.total += b.getData("valeur");
      this.fxBoule(b.x, b.y);
      const place = b.getData("place");
      b.setVisible(false).texte.setVisible(false);
      b.body.enable = false;
      this.time.delayedCall(0, () => this.retirer(b));
      this.time.delayedCall(600, () => this.nouvelleBoule(place));
      if (this.total === this.cibleTotal) {
        this.majCompte();
        sons.jouer("livrer");
        this.etourdir(() => { this.manche++; this.mancheBoules(); });
      } else if (this.total > this.cibleTotal) {
        this.bulle(this.tete.x - 120, this.tete.y + 80, `Trop ! ${this.total} > ${this.cibleTotal}\nOn recommence à 0`, 30, "#FFB0B0");
        this.total = 0;
        this.majCompte();
        this.rire();
        this.attaque();
      } else {
        this.majCompte();
        this.bulle(this.tete.x - 120, this.tete.y + 80, `+${this.total}… encore ${this.cibleTotal - this.total}`, 28);
      }
    }));
    // Boule ratée : elle revient à sa place
    this.time.delayedCall(2500, () => {
      if (!b.active || b.retire) return;
      const place = b.getData("place");
      this.retirer(b);
      this.nouvelleBoule(place);
    });
  }

  fxBoule(x, y) {
    const s = this.add.sprite(x, y, "impact", 0).setDepth(25).setTint(0xdfe8ff);
    s.play("impact");
    s.once("animationcomplete", () => s.destroy());
    sons.jouer("ecrase");
  }

  // ---------- Le boss réagit ----------
  rayon(x, y) {
    const g = this.add.graphics().setDepth(30).setBlendMode(Phaser.BlendModes.ADD);
    const ox = this.boss.x + this.oeil.x, oy = this.boss.y - 415;
    g.lineStyle(10, 0xffd27a, 0.9).lineBetween(x, y, ox, oy);
    g.lineStyle(3, 0xffffff, 1).lineBetween(x, y, ox, oy);
    this.tweens.add({ targets: g, alpha: 0, duration: 700, onComplete: () => g.destroy() });
  }

  rire() {
    this.tweens.add({ targets: this.corpsBoss, angle: { from: -4, to: 4 }, duration: 70, yoyo: true, repeat: 7, onComplete: () => this.corpsBoss.setAngle(0) });
    this.bulle(this.boss.x - 60, this.SOL - 640, "Ha ! Ha ! Ha !", 34, "#C9B8FF");
  }

  // Étourdi : il s'agenouille, sa tête est à portée. Il faut lui sauter dessus !
  etourdir(suite) {
    this.etourdi = true;
    // On interrompt l'attaque en cours
    (this.attaqueTweens || []).forEach((t) => t.remove());
    this.corpsBoss.setScale(1).setAngle(0);
    this.enAttaque = false;
    this.panneau.setVisible(false);
    this.suiteEtourdi = suite;
    this.marche.pause();
    // Il s'écroule : le chapeau tombe à hauteur du héros
    this.corpsBoss.stop().setTexture("boss-combat", 3);
    this.oeil.setVisible(false);
    this.tweens.add({ targets: this.boss, y: this.SOL + 220, angle: -12, duration: 500, ease: "Back.out" });
    this.oeil.setTint(0xffffff);
    this.etoilesTete = this.add.particles(0, 0, "etincelle", {
      follow: this.tete, speed: 0, scale: 1.2, lifespan: 900, frequency: 120, tint: 0xfff0a0,
      emitZone: { type: "edge", source: new Phaser.Geom.Circle(0, -40, 70), quantity: 8 }, blendMode: "ADD",
    }).setDepth(30);
    this.bulle(this.boss.x - 150, this.SOL - 380, "Il est sonné !\nSaute sur son chapeau !", 34);
    this.finEtourdi = this.time.delayedCall(5000, () => this.relever(false));
  }

  relever(touche) {
    if (!this.etourdi) return;
    this.etourdi = false;
    if (this.finEtourdi) this.finEtourdi.remove();
    if (this.etoilesTete) { this.etoilesTete.destroy(); this.etoilesTete = null; }
    this.tweens.add({ targets: this.boss, y: this.SOL, angle: 0, duration: 600, ease: "Sine.out", onComplete: () => !this.fini && this.marche.resume() });
    this.time.delayedCall(touche ? 500 : 0, () => { if (this.fini) return; this.corpsBoss.play(this.animBoss); this.oeil.setVisible(true); });
    this.oeil.setTint(0xb48cff);
    if (!touche) {
      // Pas touché à temps : on refait la même épreuve
      this.time.delayedCall(700, () => this.suiteEtourdi && this.suiteEtourdi());
      return;
    }
    this.restant--;
    if (this.pv <= 0) return this.victoire();
    if (this.restant <= 0) {
      this.phase++;
      this.annonce(this.phase === 2 ? "Il se relève !" : "Dernière chance pour lui !", () => this.demarrerPhase());
      if (this.phase === 2 && this.lanternes) { this.lanternes.forEach((l) => this.retirer(l)); this.lanternes = null; }
      if (this.phase === 3 && this.etoiles) { this.etoiles.forEach((e) => this.retirer(e)); this.etoiles = null; }
      return;
    }
    this.time.delayedCall(800, () => this.suiteEtourdi && this.suiteEtourdi());
  }

  frapperBoss() {
    this.corpsBoss.stop().setTexture("boss-combat", 4);
    this.pv--;
    this.majInterface();
    sons.jouer("ecrase");
    this.cameras.main.shake(250, 0.012);
    this.cameras.main.flash(150, 200, 170, 255);
    this.fxBoule(this.tete.x, this.tete.y);
    this.score += 500;
    this.joueur.setVelocity(-650, -900);
    this.grace = this.time.now + 1500; // le temps de s'éloigner pendant qu'il se relève
    this.relever(true);
  }

  attaque() {
    if (this.etourdi || this.fini || this.enAttaque) return;
    this.nAttaque++;
    this.enAttaque = true;
    this.attaqueTweens = [];
    const tw = (cfg) => { const t = this.tweens.add(cfg); this.attaqueTweens.push(t); return t; };
    this.marche.pause();
    const fin = () => {
      this.enAttaque = false;
      if (this.etourdi || this.fini) return;
      this.oeil.setTint(0xb48cff);
      this.corpsBoss.play(this.animBoss);
      this.marche.resume();
    };
    // Il prévient toujours : l'œil devient rouge et un « ! » apparaît
    this.oeil.setTint(0xff5a5a);
    const alerte = texte(this, this.boss.x + this.oeil.x, this.SOL - 640, "!", 90, "#FF7A7A", POLICE_TITRE).setOrigin(0.5).setDepth(31);
    this.tweens.add({ targets: alerte, scale: { from: 0.4, to: 1.2 }, duration: 300, yoyo: true, repeat: 1, onComplete: () => alerte.destroy() });
    const poussiere = (x, n) => this.add.particles(x, this.SOL - 6, "flocon", {
      speedX: { min: -260, max: 260 }, speedY: { min: -180, max: -40 }, scale: { start: 2.2, end: 0 }, alpha: { start: 0.7, end: 0 },
      tint: 0xc8c0e0, lifespan: 700, quantity: n, emitting: false,
    }).setDepth(22).explode(n);

    if (this.nAttaque % 2 === 1) {
      // 1) LE GRAND SAUT : il se ramasse, bondit et écrase le sol -> deux ondes à sauter
      this.corpsBoss.stop().setTexture("boss-combat", 0);
      tw({ targets: this.corpsBoss, scaleY: 0.78, scaleX: 1.14, duration: 550, ease: "Sine.out" });
      tw({ targets: this.boss, x: this.boss.x + 6, duration: 50, yoyo: true, repeat: 5 });
      this.time.delayedCall(560, () => {
        if (this.etourdi || this.fini) return fin();
        poussiere(this.boss.x, 14);
        tw({ targets: this.corpsBoss, scaleY: 1.18, scaleX: 0.88, duration: 200 });
        tw({
          targets: this.boss, y: this.SOL - 300, duration: 380, ease: "Quad.out",
          onComplete: () => tw({
            targets: this.boss, y: this.SOL, duration: 230, delay: 160, ease: "Quad.in",
            onComplete: () => {
              if (this.etourdi || this.fini) return fin();
              tw({ targets: this.corpsBoss, scaleY: 0.8, scaleX: 1.18, duration: 90, yoyo: true, onComplete: () => this.corpsBoss.setScale(1) });
              this.cameras.main.shake(260, 0.012);
              sons.jouer("atterrissage");
              poussiere(this.boss.x - 120, 18);
              poussiere(this.boss.x + 120, 18);
              [-1, 1].forEach((sens) => {
                let o;
                if (this.textures.exists("onde-choc")) {
                  // Vague de suie peinte : elle naît, roule vers le bord puis se dissipe
                  if (!this.anims.exists("onde-nait")) {
                    this.anims.create({ key: "onde-nait", frames: this.anims.generateFrameNumbers("onde-choc", { start: 0, end: 3 }), frameRate: 14 });
                    this.anims.create({ key: "onde-roule", frames: this.anims.generateFrameNumbers("onde-choc", { frames: [2, 3] }), frameRate: 7, repeat: -1 });
                    this.anims.create({ key: "onde-fin", frames: this.anims.generateFrameNumbers("onde-choc", { frames: [4, 5] }), frameRate: 8 });
                  }
                  o = this.ondes.create(this.boss.x + sens * 150, this.SOL + 4, "onde-choc", 0).setOrigin(0.5, 1).setDepth(19).setFlipX(sens < 0).setScale(0.95);
                  o.body.setSize(96, 76).setOffset(38, 88);
                  o.play("onde-nait").chain("onde-roule");
                  o.on("destroy", () => {
                    if (!this.sys || !this.sys.isActive() || this.fini) return;
                    const f = this.add.sprite(o.x, o.y, "onde-choc", 4).setOrigin(0.5, 1).setDepth(19).setFlipX(o.flipX).setScale(0.95).play("onde-fin");
                    this.tweens.add({ targets: f, alpha: 0, duration: 450, delay: 150, onComplete: () => f.destroy() });
                  });
                } else {
                  o = this.ondes.create(this.boss.x + sens * 170, this.SOL - 35, "onde").setDepth(19).setFlipX(sens > 0).setTint(0xd8b8ff);
                  o.body.setSize(80, 50).setOffset(20, 20);
                }
                o.setVelocityX(sens * 520);
                this.add.particles(0, 0, "etincelle", { follow: o, speed: 30, scale: { start: 1, end: 0 }, tint: 0xb48cff, lifespan: 400, frequency: 40, blendMode: "ADD" }).setDepth(18);
                this.time.delayedCall(4000, () => o.active && o.destroy());
              });
              this.time.delayedCall(500, fin);
            },
          }),
        });
      });
    } else {
      // 2) LA PLUIE DE SUIE : il aspire la Lumière (bras levé), crache la suie vers le plafond,
      //    puis des boules violettes retombent là où des cercles rouges clignotent
      this.corpsBoss.stop().setTexture("boss-combat", 2);
      sons.jouer("vent");
      const ox = this.boss.x + this.oeil.x, oy = this.boss.y - 415;
      this.add.particles(ox, oy, "flocon", {
        speedY: { min: -700, max: -500 }, speedX: { min: -120, max: 120 }, scale: { start: 2.5, end: 4 }, alpha: { start: 0.8, end: 0 },
        tint: 0x2a1a40, lifespan: 800, quantity: 30, emitting: false,
      }).setDepth(21).explode(30);
      const centre = this.joueur.x;
      [-280, 0, 280].forEach((dx, i) => {
        const x = Phaser.Math.Clamp(centre + dx + Phaser.Math.Between(-40, 40), 60, this.LARGE - 60);
        const cible = this.add.ellipse(x, this.SOL + 2, 120, 26, 0xff4a6a, 0.85).setDepth(3);
        const ombreB = this.textures.exists("ombre-suie")
          ? this.add.image(x, this.SOL + 4, "ombre-suie").setDepth(3.1).setScale(0.15).setAlpha(0.9)
          : this.add.ellipse(x, this.SOL + 2, 20, 6, 0x10061c, 0.8).setDepth(3.1);
        this.tweens.add({ targets: ombreB, scaleX: ombreB.type === "Image" ? 1 : 5, scaleY: ombreB.type === "Image" ? 1 : 3.5, duration: 1100 + i * 200 + 800 });
        this.time.delayedCall(1100 + i * 200 + 820, () => ombreB.destroy());
        const marque = texte(this, x, this.SOL - 40, "!", 40, "#FF7A7A", POLICE_TITRE).setOrigin(0.5).setDepth(31);
        this.tweens.add({ targets: [cible, marque], alpha: 0.2, duration: 160, yoyo: true, repeat: -1 });
        this.time.delayedCall(1100 + i * 200, () => {
          cible.destroy();
          marque.destroy();
          if (this.fini) return;
          let b;
          if (this.textures.exists("boule-suie")) {
            // Boule de suie enflammée peinte (les flammes traînent vers le haut)
            if (!this.anims.exists("boule-suie")) this.anims.create({ key: "boule-suie", frames: this.anims.generateFrameNumbers("boule-suie", { start: 0, end: 2 }), frameRate: 10, repeat: -1 });
            b = this.ondes.create(x, -60, "boule-suie", 0).setDepth(60).setOrigin(0.5, 0.75).play("boule-suie");
            b.body.setCircle(34, 51 - 34, 150 - 34);
          } else {
            b = this.ondes.create(x, -60, "boule-boss", 0).setTint(0xd8b8ff).setDepth(60).setScale(1.8);
            b.body.setCircle(24, 8, 8);
          }
          b.setVelocityY(1000);
          const halo = this.add.image(x, -60, "lueur").setTint(0x8a5cff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.8).setDepth(59.5);
          const trainee = this.add.particles(0, 0, "etincelle", { follow: b, speedY: -60, scale: { start: 1.4, end: 0 }, tint: [0xb48cff, 0x5a3a8a], lifespan: 350, frequency: 20, blendMode: "ADD" }).setDepth(59);
          const suivre = this.time.addEvent({ delay: 16, loop: true, callback: () => b.active && halo.setPosition(b.x, b.y) });
          this.time.delayedCall(820, () => {
            suivre.remove(); halo.destroy(); trainee.destroy();
            if (b.active) { this.fxBoule(b.x, this.SOL - 20); poussiere(b.x, 10); b.destroy(); }
          });
        });
      });
      this.time.delayedCall(1900, fin);
    }
  }

  blesser() {
    if (this.invincible || this.fini) return;
    this.vies--;
    this.majInterface();
    sons.jouer("aie");
    this.cameras.main.flash(200, 180, 40, 60);
    if (this.vies <= 0) {
      // Pas de « game over » brutal : on recommence la phase avec 3 bonnets
      this.fini = true;
      this.annonce("Tu y étais presque !", () => this.scene.restart({ vies: 3, score: this.score, phase: this.phase }));
      return;
    }
    this.invincible = true;
    this.joueur.setVelocity(-300, -550).setTint(0xff8080);
    this.tweens.add({ targets: this.joueur, alpha: 0.3, duration: 110, yoyo: true, repeat: 7, onComplete: () => { this.joueur.setAlpha(1).clearTint(); this.invincible = false; } });
  }

  victoire() {
    this.fini = true;
    this.panneau.setVisible(false);
    sons.jouer("victoire");
    this.marche.stop();
    this.corpsBoss.stop().setTexture("boss-combat", 4);
    this.tweens.add({ targets: this.boss, y: this.SOL + 700, angle: -25, alpha: 0.4, duration: 2200, ease: "Sine.in" });
    this.tweens.add({ targets: this.lumiere, scale: 9, alpha: 0.9, duration: 2400, delay: 800 });
    this.cameras.main.flash(1200, 255, 220, 150);
    this.annonce("La Lumière est libre !", () => this.scene.start("fin", { score: this.score + 2000 }));
  }

  // ---------- Boucle ----------
  update(temps) {
    if (this.fini) return;
    const j = this.joueur;
    const corps = j.body;
    const gauche = this.fleches.left.isDown || this.lettres.Q.isDown || this.lettres.A.isDown;
    const droite = this.fleches.right.isDown || this.lettres.D.isDown;
    const toucheSaut = this.fleches.up.isDown || this.fleches.space.isDown || this.lettres.Z.isDown || this.lettres.W.isDown;
    const appuiSaut = [this.fleches.up, this.fleches.space, this.lettres.Z, this.lettres.W].some((k) => Phaser.Input.Keyboard.JustDown(k));
    const appuiBas = Phaser.Input.Keyboard.JustDown(this.fleches.down) || Phaser.Input.Keyboard.JustDown(this.lettres.S);
    const appuiLancer = Phaser.Input.Keyboard.JustDown(this.lettres.E) || Phaser.Input.Keyboard.JustDown(this.lettres.X);
    const auSol = corps.blocked.down || corps.touching.down;
    if (auSol) this.tempsSol = temps;
    if (appuiSaut) this.tempsAppuiSaut = temps;
    if (this.pique && auSol) this.pique = false;

    const cible = (droite ? VITESSE : 0) - (gauche ? VITESSE : 0);
    if (!this.invincible || auSol) j.setVelocityX(this.pique ? 0 : cible);
    if (cible < 0) j.setFlipX(true);
    if (cible > 0) j.setFlipX(false);
    if (temps - this.tempsAppuiSaut < 120 && temps - this.tempsSol < 110 && !this.pique) {
      j.setVelocityY(SAUT);
      this.sautEnCours = true;
      this.tempsSol = -1000;
      this.tempsAppuiSaut = -1000;
      sons.jouer("saut");
    }
    if (this.sautEnCours && !toucheSaut && corps.velocity.y < SAUT_COURT) j.setVelocityY(SAUT_COURT);
    if (corps.velocity.y >= 0) this.sautEnCours = false;
    if (appuiBas && !auSol && !this.pique) {
      this.pique = true;
      j.setVelocity(0, PIQUE);
      sons.jouer("pique");
    }
    // Étoiles : on les attrape seulement en appuyant sur E (plus de prise par accident)
    const etoileProche = this.etoiles && this.etoiles.find((e) => e.active && !e.retire && !e.getData("prise") && this.time.now - (e.getData("proche") || 0) < 120);
    this.indiceE.setVisible(!!etoileProche);
    if (etoileProche) this.indiceE.setPosition(etoileProche.x, etoileProche.y - 70);
    if (appuiLancer && etoileProche) this.attraperEtoile(etoileProche);
    else if (appuiLancer) this.lancer();

    this.majTete();
    // Saut sur la tête du boss quand il est sonné
    if (this.etourdi && corps.velocity.y > 0 && Phaser.Geom.Intersects.RectangleToRectangle(j.getBounds(), this.tete.getBounds())) {
      this.frapperBoss();
    }
    // Toucher le boss debout fait mal
    if (!this.etourdi && !this.invincible && temps > this.grace && Math.abs(j.x - (this.boss.x - 20)) < 120 && j.y > this.boss.y - 420 && j.y < this.boss.y + 20) this.blesser();

    // La boule portée suit le héros
    if (this.porte && this.porte.active) {
      this.porte.setPosition(j.x, j.y - 56);
      this.porte.texte.setPosition(j.x, j.y - 56);
    }
    if (this.boules) this.boules.forEach((b) => b.active && b !== this.porte && b.texte.setPosition(b.x, b.y));

    // Animations
    if (j.anims.currentAnim && j.anims.currentAnim.key === "lancer" && j.anims.isPlaying) {
      // on laisse finir le lancer
    } else if (this.pique) {
      j.anims.stop();
      j.setTexture("joueur", 2);
    } else if (!auSol) {
      j.play(corps.velocity.y < 0 ? "monte" : "tombe", true);
    } else if (Math.abs(corps.velocity.x) > 20) {
      j.play("course", true);
    } else {
      j.play("attente", true);
    }
  }
}

// =====================================================================
//  FIN
// =====================================================================
class Fin extends Phaser.Scene {
  constructor() {
    super("fin");
  }

  create(data) {
    this.add.image(L_ECRAN / 2, H_ECRAN / 2, "ecran-titre").setDisplaySize(L_ECRAN, H_ECRAN).setTint(0xffe2c0);
    this.add.image(L_ECRAN / 2, H_ECRAN / 2, "lueur").setScale(7).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.35);
    this.add.rectangle(0, 0, L_ECRAN, H_ECRAN, 0x0d0a18, 0.3).setOrigin(0);
    neige(this);
    sons.jouer("victoire");
    sons.changerStyle(3);

    texte(this, L_ECRAN / 2, 220, "Givrebourg brille à nouveau !", 76, OR, POLICE_TITRE).setOrigin(0.5);
    texte(this, L_ECRAN / 2, 320, "Grâce à toi, les enfants passeront Noël au chaud.", 34).setOrigin(0.5);
    texte(this, L_ECRAN / 2, 400, `Score final : ${data.score || 0}`, 44, OR).setOrigin(0.5);

    creerTexturesBoss(this);
    const boss = this.add.image(1400, 900, "boss-combat", 3).setOrigin(0.5, 1).setScale(1.1).setAngle(-12).setAlpha(0);
    this.tweens.add({ targets: boss, alpha: 0.9, duration: 2500, delay: 1500 });
    const menace = texte(this, L_ECRAN / 2, 560, "Le Grand Éteigneur est vaincu… pour cette année !\nMerci d'avoir rendu la Lumière à Givrebourg.", 32, "#C9B8FF").setOrigin(0.5).setAlpha(0);
    this.tweens.add({ targets: menace, alpha: 1, duration: 1500, delay: 2500 });

    const retour = texte(this, L_ECRAN / 2, 840, "Espace : retour au menu", 26).setOrigin(0.5);
    this.tweens.add({ targets: retour, alpha: 0.3, duration: 700, yoyo: true, repeat: -1 });
    this.time.delayedCall(1200, () => this.input.keyboard.once("keydown-SPACE", () => this.scene.start("menu")));
    this.cameras.main.fadeIn(800);
  }
}

// =====================================================================
const config = {
  type: Phaser.AUTO,
  width: L_ECRAN,
  height: H_ECRAN,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  parent: "jeu",
  backgroundColor: "#1E1A2E",
  // 60 images/s maximum (les écrans 120-144 Hz dessinaient 2 fois plus pour rien) et carte graphique rapide
  fps: { target: 60, limit: 60 },
  render: { powerPreference: "high-performance" },
  physics: {
    default: "arcade",
    arcade: { gravity: { y: 2000 }, debug: false },
  },
  scene: [Chargement, Menu, Histoire, Jeu, Maison, Boss, Fin],
};

window.game = new Phaser.Game(config);
