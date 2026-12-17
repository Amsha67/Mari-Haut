"use strict";

// # sol   = plateforme   o pièce   E ennemi   P départ   F drapeau
const NIVEAU = [
  "                                                                                                    ",
  "                                                                                                    ",
  "                                                                                                    ",
  "                                               ooo                                                  ",
  "                                              =====                                                 ",
  "                                                                                                    ",
  "                                         o o                                           o o          ",
  "        o                               =====                   E             oo      =====         ",
  "       ===                                                      =====         ===                   ",
  "                           ooo                                                                      ",
  "  P                 E   #######                   E                 o o           E             F   ",
  "##############   ##################   #####################   ###########   ########################",
  "##############   ##################   #####################   ###########   ########################",
  "##############   ##################   #####################   ###########   ########################",
];

// Résolution interne doublée (1600 x 900) pour que le jeu reste net une fois agrandi.
// Toutes les tailles et vitesses de l'ancien jeu sont donc multipliées par 2.
const CASE = 64; // taille d'une case en pixels (32 avant)

class NiveauScene extends Phaser.Scene {
  constructor() {
    super("niveau");
  }

  preload() {
    this.load.image("joueur", "images/joueur.png");
    this.load.image("ciel", "images/ciel.png");
    this.load.image("couche-lointaine", "images/couche-lointaine.png");
    this.load.image("couche-proche", "images/couche-proche.png");
    this.load.image("sol", "images/sol.png");
    this.load.image("terre", "images/terre.png");
    this.load.image("plateforme", "images/plateforme.png");
  }

  // Visuels pas encore remplacés par une image (en attendant Gemini)
  creerTextures() {
    const g = this.add.graphics();

    g.fillStyle(0xfacc15).fillCircle(16, 16, 16);
    g.generateTexture("piece", 32, 32);
    g.clear();

    g.fillStyle(0x7c2d12).fillRect(0, 12, 56, 44);
    g.fillStyle(0xffffff).fillRect(10, 20, 12, 12).fillRect(34, 20, 12, 12);
    g.generateTexture("ennemi", 56, 56);
    g.clear();

    g.fillStyle(0xffffff).fillRect(0, 0, 8, 192);
    g.fillStyle(0x22c55e).fillTriangle(8, 0, 72, 24, 8, 48);
    g.generateTexture("drapeau", 72, 192);
    g.destroy();
  }

  create() {
    this.score = 0;
    this.finie = false;
    this.creerTextures();

    const largeur = NIVEAU[0].length * CASE;
    const hauteur = NIVEAU.length * CASE;

    // Décor en couches (parallaxe) : plus c'est loin, plus le chiffre est petit
    this.add.image(0, 0, "ciel").setOrigin(0, 0).setScrollFactor(0);
    this.add.tileSprite(0, 0, largeur, 900, "couche-lointaine").setOrigin(0, 0).setScrollFactor(0.5);
    this.add.tileSprite(0, 0, largeur, 900, "couche-proche").setOrigin(0, 0).setScrollFactor(0.75);

    this.physics.world.setBounds(0, 0, largeur, hauteur + 400);

    this.sol = this.physics.add.staticGroup();
    this.pieces = this.physics.add.staticGroup();
    this.ennemis = this.physics.add.group();
    let depart = { x: 128, y: 128 };

    NIVEAU.forEach((ligne, rang) => {
      [...ligne].forEach((car, col) => {
        const x = col * CASE + CASE / 2;
        const y = rang * CASE + CASE / 2;
        const dessus = (NIVEAU[rang - 1] || "")[col];

        if (car === "#") this.sol.create(x, y, dessus === "#" ? "terre" : "sol");
        if (car === "=") this.sol.create(x, y - 20, "plateforme");
        if (car === "o") this.pieces.create(x, y, "piece");
        if (car === "E") this.ennemis.create(x, y, "ennemi");
        if (car === "P") depart = { x, y };
        if (car === "F") this.drapeau = this.physics.add.staticImage(x, y - 64, "drapeau");
      });
    });

    this.joueur = this.physics.add.sprite(depart.x, depart.y, "joueur");
    this.joueur.setCollideWorldBounds(true);
    this.physics.add.collider(this.joueur, this.sol);

    this.touches = this.input.keyboard.createCursorKeys();

    this.cameras.main.setBounds(0, 0, largeur, hauteur);
    this.cameras.main.startFollow(this.joueur, true, 0.1, 0.1);

    this.texte = this.add.text(32, 24, "Score : 0", { fontSize: "32px", color: "#FFFFFF" }).setScrollFactor(0);
    this.physics.add.overlap(this.joueur, this.pieces, this.ramasser, null, this);

    this.physics.add.collider(this.ennemis, this.sol);
    this.ennemis.children.iterate((ennemi) => ennemi.setVelocityX(-160));

    // Contact avec un ennemi : on l'écrase si on lui tombe dessus, sinon on perd
    this.physics.add.overlap(this.joueur, this.ennemis, this.toucherEnnemi, null, this);
    this.physics.add.overlap(this.joueur, this.drapeau, () => this.terminer("Ping"), null, this);
  }

  ramasser(joueur, piece) {
    piece.destroy();
    this.score += 10;
    this.texte.setText(`Score : ${this.score}`);
  }

  toucherEnnemi(joueur, ennemi) {
    // Le joueur tombe (vitesse vers le bas) ET ses pieds sont au niveau du haut de l'ennemi
    const tombe = joueur.body.velocity.y > 0;
    const parDessus = joueur.body.bottom <= ennemi.body.top + 20;

    if (tombe && parDessus) {
      ennemi.destroy();
      joueur.setVelocityY(-600); // petit rebond, comme dans Mario
      this.score += 20;
      this.texte.setText(`Score : ${this.score}`);
    } else {
      this.terminer("Noob");
    }
  }

  solEn(col, rang) {
    const ligne = NIVEAU[rang] || "";
    return ligne[col] === "#" || ligne[col] === "=";
  }

  patrouiller(ennemi) {
    if (!ennemi.body.blocked.down) return;

    const sens = ennemi.body.velocity.x < 0 ? -1 : 1;
    const devant = Math.floor((ennemi.x + sens * 32) / CASE);
    const dessous = Math.floor(ennemi.y / CASE) + 1;
    const vide = !this.solEn(devant, dessous);

    if (vide || ennemi.body.blocked.left || ennemi.body.blocked.right) {
      ennemi.setVelocityX(-sens * 160);
    }
  }

  terminer(message) {
    if (this.finie) return;
    this.finie = true;
    this.physics.pause();
    this.joueur.setTint(message === "Noob" ? 0xff0000 : 0x00ff00);

    this.add.text(800, 400, message, { fontSize: "72px", color: "#F97316", fontStyle: "bold" })
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.add.text(800, 480, "Espace pour rejouer", { fontSize: "32px", color: "#FFFFFF" })
      .setOrigin(0.5)
      .setScrollFactor(0);

    this.input.keyboard.once("keydown-SPACE", () => this.scene.restart());
  }

  update() {
    if (this.finie) return;

    if (this.touches.left.isDown) this.joueur.setVelocityX(-400);
    else if (this.touches.right.isDown) this.joueur.setVelocityX(400);
    else this.joueur.setVelocityX(0);

    const auSol = this.joueur.body.blocked.down;
    if (this.touches.up.isDown && auSol) this.joueur.setVelocityY(-1040);

    this.ennemis.children.iterate((ennemi) => this.patrouiller(ennemi));

    if (this.joueur.y > NIVEAU.length * CASE + 80) this.terminer("Noob");
  }
}

const config = {
  type: Phaser.AUTO,
  width: 1600,
  height: 900,
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  parent: "jeu",
  backgroundColor: "#1E1A2E",
  physics: {
    default: "arcade",
    arcade: { gravity: { y: 2000 }, debug: false },
  },
  scene: [NiveauScene],
};

new Phaser.Game(config);
