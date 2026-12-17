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

    this.load.image("ciel", "images/ciel.png");
    this.load.image("couche-lointaine", "images/couche-lointaine.png");
    this.load.image("couche-proche", "images/couche-proche.png");
    this.load.image("sol", "images/sol.png");
    this.load.image("terre", "images/terre.png");
    this.load.image("plateforme", "images/plateforme.png");
    // Planches d'animation : Phaser découpe en cases de frameWidth x frameHeight
    this.load.spritesheet("joueur", "images/heros-idle-saut.png", { frameWidth: 56, frameHeight: 56 });
    this.load.spritesheet("joueur-course", "images/heros-course.png", { frameWidth: 56, frameHeight: 56 });
    this.load.spritesheet("ennemi", "images/robot-marche.png", { frameWidth: 56, frameHeight: 56 });
    this.load.spritesheet("piece", "images/eclat-anim.png", { frameWidth: 32, frameHeight: 32 });
    // Pour plus tard (cheminées, ressorts, nouveaux monstres)
    this.load.spritesheet("cheminee", "images/cheminee-anim.png", { frameWidth: 64, frameHeight: 128 });
    this.load.spritesheet("ressort", "images/ressort-anim.png", { frameWidth: 64, frameHeight: 64 });
    this.load.spritesheet("bonhomme", "images/bonhomme-lancer.png", { frameWidth: 64, frameHeight: 80 });
    this.load.spritesheet("lutin", "images/lutin-anim.png", { frameWidth: 56, frameHeight: 56 });
    this.load.spritesheet("corbeau", "images/corbeau-vol.png", { frameWidth: 64, frameHeight: 64 });
  }

  // Visuels pas encore remplacés par une image (en attendant Gemini)
  creerTextures() {
    const g = this.add.graphics();


    g.fillStyle(0xffffff).fillRect(0, 0, 8, 192);
    g.fillStyle(0x22c55e).fillTriangle(8, 0, 72, 24, 8, 48);
    g.generateTexture("drapeau", 72, 192);
    g.destroy();
  }

  create() {
    this.anims.create({ key: "attente", frames: this.anims.generateFrameNumbers("joueur", { start: 0, end: 1 }), frameRate: 3, repeat: -1 });
    this.anims.create({ key: "saut", frames: this.anims.generateFrameNumbers("joueur", { start: 2, end: 3 }), frameRate: 6, repeat: 0 });
    this.anims.create({ key: "course", frames: this.anims.generateFrameNumbers("joueur-course", { start: 0, end: 5 }), frameRate: 12, repeat: -1 });
    this.anims.create({ key: "robot", frames: this.anims.generateFrameNumbers("ennemi", { start: 0, end: 3 }), frameRate: 6, repeat: -1 });
    this.anims.create({ key: "eclat", frames: this.anims.generateFrameNumbers("piece", { start: 0, end: 3 }), frameRate: 8, repeat: -1 });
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
        if (car === "o") this.pieces.create(x, y, "piece").play("eclat");
        if (car === "E") this.ennemis.create(x, y, "ennemi").play("robot");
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

    if (!auSol) this.joueur.play("saut", true);
    else if (this.joueur.body.velocity.x !== 0) this.joueur.play("course", true);
    else this.joueur.play("attente", true);

    // Le héros est dessiné tourné vers la droite : on le retourne quand il va à gauche
    if (this.joueur.body.velocity.x < 0) this.joueur.setFlipX(true);
    if (this.joueur.body.velocity.x > 0) this.joueur.setFlipX(false);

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
