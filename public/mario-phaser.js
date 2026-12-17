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
const NIVEAUX = [
  {
    nom: "Le village endormi",
    sousTitre: "Rallume les premières maisons",
    vitesseEnnemis: 1,
    ambiance: {
      ciel: 0xffffff, brume: 0x2a1f4a, brumeAlpha: 0.32, aurore: null, vent: 0,
      milieu: { cle: "plan-barriere", bas: 830, echelle: 0.78, vitesse: 0.6 },
    },
    aides: {
      1: "[←] [→]  pour courir\n[↑] ou [Espace]  pour sauter",
      2: "Saute, puis [↓] en l'air :\nSAUT PIQUÉ !",
      3: "Fais un saut piqué sur une cheminée\npour rendre la Lumière à la maison",
    },
    carte: [
      "                                                                                                                ",
      "                                                                                                                ",
      "                                                                                                                ",
      "                                                                                                                ",
      "                                     3                                                                          ",
      "                                                                                                                ",
      "                                                                                             ooo                ",
      "         ooo                  ooo       ^^^                              C                   ^^^                ",
      "     1   ^^^      oooo     2  ^^^      ^^^^^                    ooooo   ^^^                 ^^^^^ ---           ",
      "        ^^^^^     ====       ^^^^^      !k!        ooo          =====  ^^^^^     oooo        |f|                ",
      "         |f|  o               |f|    C  !!!  E                        ^^^^^^^             E  |d|         F      ",
      "   P     |d| o###     E       |d|  ############          q             |f|f|             ####################   ",
      "#########################   #######################   #####   E        f|d|f  ###    ###########################",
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
    aides: {
      1: "Attention, la glace glisse !\nEt méfie-toi des glaçons !",
      2: "Saute sur le ressort\npour aller très haut",
      3: "Blocs de glace :\ncasse-les avec un saut piqué",
    },
    carte: [
      "                                                                                                                                              ",
      "                                                                                                                                              ",
      "                                                                                                                 oooo                         ",
      "                                                                                                                                              ",
      "                                                    oo                                                            ##                          ",
      "                                                                                                                  ##                          ",
      "           ooo                                2     ##                                               oooo         ##              C           ",
      "           ^^^               ooo                    ## 3                                        C    ====         ##             ^^^          ",
      "        1 ^^^^^              ^^^                    ##                            o            ####               ##  GGGG      ^^^^^         ",
      "           |f|              ^^^^^                   ##       C                   ---           ####               ##  o oo     ^^^^^^^        ",
      "           |d|          o    |f|            E    R  ##  GGGG###                           E    ####           R   ##  ####      |f|f|         ",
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
    },
    aides: {
      1: "Les corbeaux de suie gardent le ciel.\nSaute-leur dessus !",
      2: "Monte sur le traîneau !",
    },
    carte: [
      "                                                                                                                                                        ",
      "                                                                                                                                                        ",
      "                                                                                                                                                        ",
      "                                                                                                                                                        ",
      "                                                              ooo                                                                                       ",
      "                       2                                                                             V                          C                       ",
      "         1                                      C        V                                C                                    ^^^                      ",
      "              V                         V      ^^^                                    V  ^^^                                  ^^^^^     V               ",
      "                      ooooooo                 ^^^^^   ooooooo                           ^^^^^     ooooooo           oooo     ^^^^^^^      ---           ",
      "                                             ^^^^^^^                                   ^^^^^^^                      ====      |f|f|                     ",
      "          ooooooo    T              B         |f|f|  T           T            B  q      |f|f|    T              E             f|d|f  E            F     ",
      "   P     #########                ######    E f|d|f            R            ~~~~~~~ L   f|d|f                 #####       B ###########  q      #####   ",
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
    ambiance: { ciel: 0xffb8a8, brume: 0x3a1c3e, brumeAlpha: 0.3, aurore: 0xff8fd0, vent: 30 },
    aides: {},
    carte: [
      "                                                                                                                                                                            ",
      "                                                                                                                                                                            ",
      "                                                                                                                                                                            ",
      "                                                                        oo                                                                                                  ",
      "                                                                                                                                                       V                    ",
      "                                                                        ##                                V                                                                 ",
      "             V                                              V           ##                  V                                       C            C           ^^^            ",
      "                                                C                       ##                                                         ^^^         ####         ^^^^^           ",
      "                                               ###       ooooooo        ##                            ooooooooo             ooooo ^^^^^        ####          !k!            ",
      "                                               ###                      ##                                                  -----^^^^^^^       ####   E   L  !!!            ",
      "            E           oLoooo                 ###      T               ## GGGGG           q  B      T                  L         |f|f|   B    #### ##############    F     ",
      "   P     #####        oo~~~~~~oEo         B #######  E               R  ##  o ooo C     L ~~~~~~~ q                 E #####   E   f|d|f  ###############################    ",
      "#################   ~~~~######~~~~~    #################          #################   ~~~~#######~~~~           ############################################################",
      "#################www###############    #################wwwwwwwwww#################   ###############wwwwwwwwwww############################################################",
    ],
  },
];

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
        const croche = 60 / [92, 84, 108, 100][style] / 2;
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

  // 0 = village, 1 = steppe, 2 = vent, 3 = fête
  changerStyle(n) {
    this.style = Math.max(0, Math.min(3, n));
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
    this.load.image("fond-steppe", "images/fond-steppe.jpg");
    this.load.image("fond-falaises", "images/fond-falaises.jpg");
    this.load.image("plan-lac", "images/plan-lac.png");
    this.load.image("plan-barriere", "images/plan-barriere.png");
    this.load.image("plan-ponts", "images/plan-ponts.png");
    this.load.image("premier-plan", "images/premier-plan.png");
    this.load.image("ecran-titre", "images/ecran-titre.jpg");
    this.load.image("sol", "images/sol.png");
    this.load.image("terre", "images/terre.png");
    this.load.image("glace", "images/glace.png");
    this.load.image("plateforme", "images/plateforme.png");
    this.load.image("traineau", "images/traineau.png");
    this.load.image("boule", "images/boule.png");
    this.load.image("boss", "images/boss.png");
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
    this.load.spritesheet("bloc", "images/bloc-glace.png", { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet("lanterne", "images/lanterne.png", { frameWidth: 96, frameHeight: 144 });
    this.load.spritesheet("etoile", "images/etoile.png", { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet("boule-boss", "images/boule-boss.png", { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet("heros-lancer", "images/heros-lancer.png", { frameWidth: 56, frameHeight: 56 });
  }

  create() {
    this.creerTextures();
    this.creerAnimations();
    sons = new Sons(this.sound);

    const niveau = parseInt(new URLSearchParams(window.location.search).get("niveau"), 10);
    if (niveau === NIVEAUX.length + 1) {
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
      "Saut piqué sur une cheminée : rendre la Lumière à la maison",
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
    this.cameras.main.once("camerafadeoutcomplete", () => this.scene.start("jeu", { niveau: 0, vies: 3, score: 0 }));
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
    this.vies = data.vies || 3;
    this.scoreDepart = data.score || 0;
    this.score = this.scoreDepart;
  }

  create() {
    this.def = NIVEAUX[this.numero];
    if (sons) sons.changerStyle(this.numero);
    creerTexturesSol(this, this.numero);
    this.carte = this.def.carte;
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
    this.creerTouches();
    this.appliquerChaleur(0);
    this.afficherTitreNiveau();
    this.creerMecaniques();

    this.cameras.main.fadeIn(500);
  }

  // ---------- Décor en couches (parallaxe) ----------
  creerDecor() {
    this.ciel = this.add.image(0, 0, "ciel").setOrigin(0).setScrollFactor(0).setDepth(-10);
    this.lointaine = this.add.tileSprite(0, 0, L_ECRAN, H_ECRAN, "couche-lointaine").setOrigin(0).setScrollFactor(0).setDepth(-9);
    this.proche = this.add.tileSprite(0, 0, L_ECRAN, H_ECRAN, "couche-proche").setOrigin(0).setScrollFactor(0).setDepth(-8);
    this.devant = this.add.tileSprite(0, 0, L_ECRAN, H_ECRAN, "premier-plan").setOrigin(0).setScrollFactor(0).setDepth(40);

    const amb = this.def.ambiance;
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
    neige(this, 42, amb.vent);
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
    // Les lanternes de la rue se rallument avec le village
    if (this.lanternes) {
      const allumees = Math.round(c * this.lanternes.length);
      this.lanternes.forEach((l, i) => {
        const on = i < allumees;
        if (on === l.allumee) return;
        l.allumee = on;
        l.sprite.setFrame(on ? 1 : 0);
        l.halo.setVisible(on);
      });
    }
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
    Phaser.Utils.Array.Shuffle(this.lanternes);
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
    this.toits.forEach(({ col, rang }) => {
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
    if (this.finie || this.enPause) return;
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
    this.toits.forEach(({ col, rang }) => {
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
    }
  }

  majOmbre(delta) {
    if (!this.ombre || !this.ombreActive) return;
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
    for (let x = alea(100, 400); x < etendue(0.8); x += alea(380, 700)) {
      const maison = !this.def.ambiance.fond && Math.random() < 0.6;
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
      if (choix < 0.5) o = this.add.image(x, 990, "sapin", 0).setScale(alea(140, 190) / 100);
      else if (choix < 0.8) o = this.add.image(x, 960, "cheminee", 0).setScale(alea(220, 300) / 100).setAngle(alea(-8, 8));
      else o = this.add.image(x, 1000, "maison", 0).setScale(alea(110, 140) / 100);
      o.setOrigin(0.5, 1).setScrollFactor(1.35).setDepth(45).setTint(0x0a0714).setAlpha(0.96);
      if (o.preFX) o.preFX.addBlur(0, 1, 1, 1.4);
    }
  }

  // ---------- Ciel vivant ----------
  creerCielVivant() {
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
    this.time.delayedCall(4000, traineauLointain);
    this.time.addEvent({ delay: 26000, loop: true, callback: traineauLointain });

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
    if (objet.preFX) objet.preFX.addGlow(couleur, force * 0.55, 0, false, 0.1, 10);
    return objet;
  }

  // ---------- Lecture de la carte ----------
  creerNiveau() {
    this.physics.world.setBounds(0, 0, this.largeur, this.hauteur + 600);
    this.physics.world.setBoundsCollision(true, true, false, false);

    this.sol = this.physics.add.staticGroup();
    this.glaces = this.physics.add.staticGroup();
    this.plateformes = this.physics.add.staticGroup();
    this.blocs = this.physics.add.staticGroup();
    this.fragiles = this.physics.add.staticGroup();
    this.cadeaux = this.physics.add.staticGroup();
    this.eclatsGroupe = this.physics.add.staticGroup();
    this.cheminees = this.physics.add.staticGroup();
    this.ressorts = this.physics.add.staticGroup();
    this.ennemis = this.physics.add.group();
    this.traineaux = this.physics.add.group({ allowGravity: false, immovable: true });
    this.boules = this.physics.add.group();
    this.fleches = [];
    this.pieges = [];
    this.glacons = this.physics.add.group();
    this.banquises = this.physics.add.group({ allowGravity: false, immovable: true });
    this.fenetresMaisons = [];
    this.maisonsConstruites = [];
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
            if (car === "f") this.fenetresMaisons.push({ col, rang, sprite: m });
            break;
          }
          case "!":
          case "k": {
            // Mur de la maison secrète : il passe DEVANT le héros
            const m = this.add.image(x, y, (col + rang) % 3 === 0 ? "fenetre-off" : "mur").setDepth(25);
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
            const echelle = Math.max(1, (solRue - (c.y + 64) + 90) / 256);
            const m = this.add.sprite(x - 60 * echelle, solRue, "maison", 0).setOrigin(0.5, 1).setDepth(-5).setScale(echelle);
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
          case "I":
            this.pieges.push({ x, fait: false });
            break;
          case "P":
            this.depart = { x, y };
            break;
          case "F":
            this.sapin = this.physics.add.staticSprite(x, rang * CASE + CASE - 128, "sapin", 0).setDepth(5);
            this.sapin.body.setSize(90, 256);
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
    this.creerGlacons();
    const couleurs = { robot: 0xc9a4ff, lutin: 0xff5a8a, corbeau: 0xff7a3c, bonhomme: 0x8ee8ff };
    this.ennemis.children.each((e) => this.contour(e, couleurs[e.getData("type")], 1.8));
    this.totalEclats = this.eclatsGroupe.getLength();
    this.totalMaisons = this.cheminees.getLength();
    this.totalCadeaux = this.cadeaux.getLength();
    this.cadeauxTrouves = 0;
    this.checkpoint = { ...this.depart };
  }

  // ---------- Héros ----------
  creerJoueur() {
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
    p.collider(j, this.banquises);
    p.collider(this.ennemis, this.banquises);
    p.collider(j, this.glaces, () => {
      if (j.body.blocked.down) this.surGlace = true;
    });
    p.collider(j, this.blocs, null, this.casserBloc, this);
    p.collider(j, this.fragiles, (joueur, f) => this.ecrouler(f));
    p.overlap(j, this.cadeaux, this.trouverCadeau, null, this);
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
    this.texteEclats = hud(texte(this, 266, 42, "", 30).setOrigin(0, 0.5));
    hud(this.add.image(440, 42, "icones", 3));
    this.texteMaisons = hud(texte(this, 468, 42, "", 30).setOrigin(0, 0.5));
    hud(this.add.image(1150, 40, "cadeau").setScale(0.8));
    this.texteCadeaux = hud(texte(this, 1176, 42, "", 30).setOrigin(0, 0.5));
    hud(texte(this, L_ECRAN / 2, 42, `Niveau ${this.numero + 1} · ${this.def.nom}`, 28, OR, POLICE_TITRE).setOrigin(0.5));
    this.texteScore = hud(texte(this, L_ECRAN - 32, 42, "", 30).setOrigin(1, 0.5));
    const rappel = texteTouches(this, 0, H_ECRAN - 30, "[Échap] pause   [M] musique", 16, "#B8B0D0").setAlpha(0.75);
    rappel.x = L_ECRAN - 20 - rappel.largeur / 2;
    hud(rappel);
    this.majInterface();
  }

  majInterface() {
    this.iconesVies.forEach((ic, i) => ic.setFrame(i < this.vies ? 0 : 1).setAlpha(i < this.vies ? 1 : 0.6));
    this.texteViesBonus.setText(this.vies > 3 ? `+${this.vies - 3}` : "");
    this.texteEclats.setText(`${this.eclats} / ${this.totalEclats}`);
    this.texteMaisons.setText(`${this.maisons} / ${this.totalMaisons}`);
    this.texteCadeaux.setText(`${this.cadeauxTrouves} / ${this.totalCadeaux}`);
    this.texteScore.setText(`Score ${this.score}`);
  }

  afficherTitreNiveau() {
    const grand = texte(this, L_ECRAN / 2, 330, `Niveau ${this.numero + 1}`, 44, CREME, POLICE_TITRE).setOrigin(0.5);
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
    this.input.keyboard.on("keydown-ESC", () => this.basculerPause());
    this.input.keyboard.on("keydown-P", () => this.basculerPause());
    this.input.keyboard.on("keydown-M", () => sons.basculerMusique());
  }

  basculerPause() {
    if (this.finie) return;
    this.enPause = !this.enPause;
    if (this.enPause) {
      this.physics.pause();
      this.anims.pauseAll();
      this.ecranPause = [
        this.add.rectangle(0, 0, L_ECRAN, H_ECRAN, 0x0d0a18, 0.7).setOrigin(0),
        texte(this, L_ECRAN / 2, 400, "Pause", 90, OR, POLICE_TITRE).setOrigin(0.5),
        texteTouches(this, L_ECRAN / 2, 510, "[Échap] pour reprendre", 30),
      ];
      this.ecranPause.forEach((o) => o.setScrollFactor(0).setDepth(200));
    } else {
      this.physics.resume();
      this.anims.resumeAll();
      this.ecranPause.forEach((o) => o.destroy());
    }
  }

  // ---------- Actions ----------
  ramasser(joueur, eclat) {
    this.fxOr.explode(10, eclat.x, eclat.y);
    eclat.destroy();
    this.eclats++;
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

  trouverCadeau(joueur, cadeau) {
    this.fxOr.explode(30, cadeau.x, cadeau.y);
    cadeau.destroy();
    this.cadeauxTrouves++;
    this.score += 200;
    sons.jouer("livrer");
    if (this.cadeauxTrouves === this.totalCadeaux) {
      // Tous les cadeaux du niveau : un bonnet en plus, et on s'en souvient pour le passage secret
      this.vies = Math.min(this.vies + 1, 5);
      this.registry.set(`cadeaux-niveau-${this.numero}`, true);
      sons.jouer("victoire");
      this.bulle(cadeau.x, cadeau.y - 40, "Tous les cadeaux !\nUn bonnet en plus", 32);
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
      bloc.destroy();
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
    if (dessus && (this.pique || bas)) this.livrer(cheminee);
  }

  livrer(cheminee) {
    cheminee.setData("livree", true);
    cheminee.getData("fleche").destroy();
    cheminee.play("cheminee-allume");
    const maison = cheminee.getData("maison");
    if (maison.fenetres) {
      // Maison construite : toutes ses fenêtres s'allument, avec un halo chaud
      maison.fenetres.forEach((f, i) => {
        this.time.delayedCall(150 * i, () => {
          f.setTexture("fenetre-on");
          const h = this.add.image(f.x, f.y, "lueur").setBlendMode(Phaser.BlendModes.ADD).setDepth(-1.4).setScale(0.1).setAlpha(0.7);
          this.tweens.add({ targets: h, scale: 0.6, duration: 500, ease: "Back.out" });
        });
      });
    } else {
      maison.setFrame(1).setTint(0xffffff);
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
    this.checkpoint = { x: cheminee.x, y: cheminee.body.top - 50 };
    this.bulle(cheminee.x, cheminee.body.top - 60, "Une maison rallumée !", 32);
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

  perdreVie(chute = false) {
    if (this.finie || (this.invincible && !chute)) return;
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
      this.input.keyboard.once("keydown-SPACE", () => this.scene.restart({ niveau: this.numero, vies: 3, score: this.scoreDepart }))
    );
  }

  finNiveau(joueur, sapin) {
    if (this.finie) return;
    this.finie = true;
    this.pique = false;
    joueur.setVelocity(0, 0);
    joueur.body.enable = false;
    joueur.play("attente");

    sapin.play("sapin-allume");
    const halo = this.add.image(sapin.x, sapin.y - 40, "lueur").setBlendMode(Phaser.BlendModes.ADD).setDepth(4).setScale(0.3);
    this.tweens.add({ targets: halo, scale: 2.6, duration: 900, ease: "Back.out" });
    this.fxOr.explode(60, sapin.x, sapin.y - 100);
    sons.jouer("victoire");
    this.rechaufferVillage(1);

    const bonus = this.maisons * 50;
    this.score += bonus;
    this.majInterface();

    this.time.delayedCall(1400, () => {
      const dernier = this.numero + 1 >= NIVEAUX.length;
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
        texte(this, L_ECRAN / 2, 640, dernier ? "Espace pour continuer" : "Espace : niveau suivant", 30, OR).setOrigin(0.5),
      ];
      objets.forEach((o) => o.setScrollFactor(0).setDepth(200));
      this.input.keyboard.once("keydown-SPACE", () => {
        this.cameras.main.fadeOut(500, 0, 0, 0);
        this.cameras.main.once("camerafadeoutcomplete", () => {
          if (dernier) this.scene.start("boss", { score: this.score, vies: this.vies });
          else this.scene.start("jeu", { niveau: this.numero + 1, vies: this.vies, score: this.score });
        });
      });
    });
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

    this.boules.children.each((b) => {
      if (b.y > this.hauteur + 200) b.destroy();
    });
  }

  // ---------- Boucle de jeu ----------
  update(temps) {
    // Parallaxe : plus c'est loin, moins ça bouge
    const camX = this.cameras.main.scrollX;
    this.lointaine.tilePositionX = camX * 0.25;
    this.proche.tilePositionX = camX * 0.5;
    if (this.fond) this.fond.tilePositionX = camX * 0.15;
    if (this.milieu) this.milieu.tilePositionX = (camX * this.milieu.getData("vitesse")) / this.milieu.tileScaleX;
    if (this.eaux) this.eaux.forEach((e) => (e.tilePositionX += 0.4));
    this.devant.tilePositionX = camX * 1.25;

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
      this.tweens.add({ targets: j, scaleY: 0.75, scaleX: 1.2, duration: 80, yoyo: true });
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
    if (this.rafale && !this.pique && !this.surGlace && !this.aLAbri()) j.setVelocityX(corps.velocity.x + this.rafale * (auSol ? 0.45 : 1));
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
    // Lâcher la touche tôt = saut plus court
    if (this.sautEnCours && !toucheSaut && corps.velocity.y < SAUT_COURT) j.setVelocityY(SAUT_COURT);
    if (corps.velocity.y >= 0) this.sautEnCours = false;

    // Saut piqué
    if (appuiBas && !auSol && !this.pique) {
      this.pique = true;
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
    if (sons) sons.changerStyle(2);
    this.SOL = 700;
    this.add.image(L_ECRAN / 2, H_ECRAN / 2, "atelier-complet").setDisplaySize(L_ECRAN, H_ECRAN).setTint(0xb8b0d8);
    // Halo de la Lumière prisonnière (au centre du décor)
    this.lumiere = this.add.image(800, 330, "lueur").setBlendMode(Phaser.BlendModes.ADD).setScale(1.8).setAlpha(0.45);
    this.tweens.add({ targets: this.lumiere, alpha: 0.25, duration: 1400, yoyo: true, repeat: -1 });
    neige(this, 42, 0).setAlpha(0.4);

    // Sol et deux plateformes
    this.solides = this.physics.add.staticGroup();
    const sol = this.add.rectangle(L_ECRAN / 2, this.SOL + 100, L_ECRAN, 200, 0x000000, 0);
    this.physics.add.existing(sol, true);
    this.solides.add(sol);
    [[330, 520], [760, 470]].forEach(([x, y]) => {
      const p = this.add.tileSprite(x, y, 192, 24, "plateforme").setDepth(2);
      this.physics.add.existing(p, true);
      p.body.checkCollision.down = false;
      p.body.checkCollision.left = false;
      p.body.checkCollision.right = false;
      this.solides.add(p);
    });

    // Le Grand Éteigneur
    this.bossX = 1300;
    this.boss = this.add.container(this.bossX, this.SOL);
    this.cle = this.add.image(95, -300, "cle-boss").setOrigin(0.1, 0.5);
    const contreJour = this.add.image(0, -330, "lueur").setTint(0x8a6cff).setBlendMode(Phaser.BlendModes.ADD).setScale(2.6, 3.4).setAlpha(0.35);
    const corps = this.add.image(0, 0, "boss-geant").setOrigin(0.5, 1);
    this.oeil = this.add.image(2, -420, "lueur").setTint(0xb48cff).setBlendMode(Phaser.BlendModes.ADD).setScale(0.45);
    this.boss.add([contreJour, this.cle, corps, this.oeil]).setDepth(5);
    this.tweens.add({ targets: this.cle, angle: 360, duration: 2400, repeat: -1 });
    this.tweens.add({ targets: this.oeil, alpha: 0.5, duration: 600, yoyo: true, repeat: -1 });
    this.respiration = this.tweens.add({ targets: this.boss, y: this.SOL - 10, duration: 1300, yoyo: true, repeat: -1, ease: "Sine.inOut" });
    // Zone de la tête (pour le saut dessus) et du chapeau (pour les boules)
    this.tete = this.add.zone(this.bossX + 20, this.SOL - 470, 150, 80);
    this.physics.add.existing(this.tete, true);
    this.etourdi = false;
    this.pvMax = 7;
    this.pv = this.pvMax - [0, 0, 3, 5][this.phase];

    // Héros
    this.joueur = this.physics.add.sprite(200, this.SOL - 60, "joueur", 0).setDepth(20);
    this.joueur.body.setSize(28, 48).setOffset(14, 7);
    this.joueur.setCollideWorldBounds(true);
    this.physics.add.collider(this.joueur, this.solides);
    this.tempsSol = 0;
    this.tempsAppuiSaut = -1000;
    this.invincible = false;
    this.porte = null;

    this.fleches = this.input.keyboard.createCursorKeys();
    this.lettres = this.input.keyboard.addKeys("Z,Q,S,D,A,W,E,X");
    this.input.keyboard.on("keydown-M", () => sons.basculerMusique());

    // Ondes de choc
    this.ondes = this.physics.add.group({ allowGravity: false });
    this.physics.add.overlap(this.joueur, this.ondes, (j, o) => {
      o.destroy();
      this.blesser();
    });
    this.time.addEvent({ delay: 4200, loop: true, callback: () => this.attaque() });

    this.creerInterface();
    this.cameras.main.fadeIn(600);
    this.annonce(["", "Le Grand Éteigneur !", "Il se relève !", "Dernière chance pour lui !"][this.phase], () => this.demarrerPhase());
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
    this.add.rectangle(0, 0, L_ECRAN, 84, 0x0d0a18, 0.7).setOrigin(0).setDepth(100);
    this.iconesVies = [];
    for (let i = 0; i < 5; i++) this.iconesVies.push(this.add.image(46 + i * 52, 42, "icones", 0).setDepth(101));
    texte(this, L_ECRAN / 2, 26, "Le Grand Éteigneur", 26, "#C9B8FF", POLICE_TITRE).setOrigin(0.5).setDepth(101);
    this.barre = this.add.rectangle(L_ECRAN / 2 - 300, 58, 600, 14, 0xb48cff).setOrigin(0, 0.5).setDepth(101);
    this.add.rectangle(L_ECRAN / 2, 58, 604, 18).setStrokeStyle(2, 0xf4eedd).setDepth(101);
    this.panneau = this.add.container(L_ECRAN / 2, 150).setDepth(90);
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
    const f = this.add.rectangle(L_ECRAN / 2, 420, L_ECRAN, 180, 0x0d0a18, 0.75).setDepth(110);
    const tx = texte(this, L_ECRAN / 2, 420, t, 72, OR, POLICE_TITRE).setOrigin(0.5).setDepth(111);
    this.tweens.add({ targets: [f, tx], alpha: { from: 1, to: 0 }, delay: 1500, duration: 500, onComplete: () => { f.destroy(); tx.destroy(); if (suite) suite(); } });
  }

  bulle(x, y, contenu, taille = 30, couleur = OR) {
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
      const x = 260 + i * 300;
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
    this.question("Attrape les étoiles\nde la plus PETITE à la plus GRANDE");
    this.panneauFond.height = 130;
    this.panneauTexte.setFontSize(34);
    const places = Phaser.Utils.Array.Shuffle([[150, 620], [330, 420], [560, 600], [760, 360], [960, 560], [560, 300]]).slice(0, 5);
    const melange = Phaser.Utils.Array.Shuffle(valeurs.slice());
    this.etoiles = melange.map((v, i) => {
      const [x, y] = places[i];
      const e = this.physics.add.staticSprite(x, y, "etoile", 0).setDepth(6);
      e.setData("valeur", v);
      e.texte = texte(this, x, y + 46, String(v).replace(".", ","), 32, "#FFF4D8").setOrigin(0.5).setDepth(7);
      this.tweens.add({ targets: e, angle: 360, duration: 6000, repeat: -1 });
      e.collisions = [this.physics.add.overlap(this.joueur, e, () => this.attraperEtoile(e))];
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
      this.bulle(L_ECRAN / 2, 250, "L'ordre était : " + this.ordre.map((x) => String(x).replace(".", ",")).join(" < "), 30, "#FFB0B0");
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
    g.lineStyle(10, 0xffd27a, 0.9).lineBetween(x, y, this.bossX + 5, this.SOL - 420);
    g.lineStyle(3, 0xffffff, 1).lineBetween(x, y, this.bossX + 5, this.SOL - 420);
    this.tweens.add({ targets: g, alpha: 0, duration: 700, onComplete: () => g.destroy() });
  }

  rire() {
    this.tweens.add({ targets: this.boss, x: this.bossX + 8, duration: 60, yoyo: true, repeat: 7 });
    this.bulle(this.bossX - 80, this.SOL - 600, "Ha ! Ha ! Ha !", 34, "#C9B8FF");
  }

  // Étourdi : il s'agenouille, sa tête est à portée. Il faut lui sauter dessus !
  etourdir(suite) {
    this.etourdi = true;
    this.panneau.setVisible(false);
    this.suiteEtourdi = suite;
    this.respiration.pause();
    this.tweens.add({ targets: this.boss, y: this.SOL + 230, angle: -8, duration: 500, ease: "Back.out" });
    this.tete.setPosition(this.bossX + 10, this.SOL - 240);
    this.tete.body.updateFromGameObject();
    this.oeil.setTint(0xffffff);
    this.bulle(this.bossX - 150, this.SOL - 420, "Il est sonné !\nSaute sur sa tête !", 34);
    this.finEtourdi = this.time.delayedCall(5000, () => this.relever(false));
  }

  relever(touche) {
    if (!this.etourdi) return;
    this.etourdi = false;
    if (this.finEtourdi) this.finEtourdi.remove();
    this.tweens.add({ targets: this.boss, y: this.SOL, angle: 0, duration: 600, ease: "Sine.out", onComplete: () => this.respiration.resume() });
    this.tete.setPosition(this.bossX + 20, this.SOL - 470);
    this.tete.body.updateFromGameObject();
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
    if (this.etourdi || this.fini) return;
    // Il frappe le sol : une onde court vers la gauche, il faut sauter par-dessus
    this.tweens.add({ targets: this.boss, angle: -5, duration: 150, yoyo: true });
    this.cameras.main.shake(150, 0.006);
    sons.jouer("atterrissage");
    const o = this.ondes.create(this.bossX - 160, this.SOL - 35, "onde").setDepth(19);
    o.body.setSize(80, 50).setOffset(40, 20);
    o.setVelocityX(-520);
    this.time.delayedCall(4000, () => o.active && o.destroy());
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
    if (appuiLancer) this.lancer();

    // Saut sur la tête du boss quand il est sonné
    if (this.etourdi && corps.velocity.y > 0 && Phaser.Geom.Intersects.RectangleToRectangle(j.getBounds(), this.tete.getBounds())) {
      this.frapperBoss();
    }
    // Toucher le boss debout fait mal
    if (!this.etourdi && !this.invincible && temps > this.grace && Math.abs(j.x - this.bossX) < 120 && j.y > this.SOL - 520) this.blesser();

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

    texte(this, L_ECRAN / 2, 220, "Givrebourg brille à nouveau !", 76, OR, POLICE_TITRE).setOrigin(0.5);
    texte(this, L_ECRAN / 2, 320, "Grâce à toi, les enfants passeront Noël au chaud.", 34).setOrigin(0.5);
    texte(this, L_ECRAN / 2, 400, `Score final : ${data.score || 0}`, 44, OR).setOrigin(0.5);

    creerTexturesBoss(this);
    const boss = this.add.image(1400, 900, "boss-geant").setOrigin(0.5, 1).setScale(0.9).setAngle(-12).setAlpha(0);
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
  physics: {
    default: "arcade",
    arcade: { gravity: { y: 2000 }, debug: false },
  },
  scene: [Chargement, Menu, Histoire, Jeu, Boss, Fin],
};

window.game = new Phaser.Game(config);
