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

const CASE = 32; // taille d'une case en pixels

class NiveauScene extends Phaser.Scene {
  constructor() {
    super("niveau");
  }

  creerTextures() {
    const g = this.add.graphics();


    g.fillStyle(0x8b5a2b).fillRect(0, 0, CASE, CASE);
    g.fillStyle(0x22c55e).fillRect(0, 0, CASE, 6);
    g.generateTexture("sol", CASE, CASE);
    g.clear();

    
    g.fillStyle(0x8b5a2b).fillRect(0, 0, CASE, CASE);
    g.generateTexture("terre", CASE, CASE);
    g.clear();

    g.fillStyle(0xf97316).fillRect(0, 0, CASE, 12);
    g.generateTexture("plateforme", CASE, 12);
    g.clear();

    
    g.fillStyle(0x2563eb).fillRect(4, 0, 20, 28);
    g.fillStyle(0xef4444).fillRect(2, 0, 24, 8);
    g.generateTexture("joueur", 28, 28);
    g.clear();

    g.fillStyle(0xfacc15).fillCircle(8, 8, 8);
    g.generateTexture("piece", 16, 16);
    g.clear();

    
    g.fillStyle(0x7c2d12).fillRect(0, 6, 28, 22);
    g.fillStyle(0xffffff).fillRect(5, 10, 6, 6).fillRect(17, 10, 6, 6);
    g.generateTexture("ennemi", 28, 28);
    g.clear();

    g.fillStyle(0xffffff).fillRect(0, 0, 4, 96);
    g.fillStyle(0x22c55e).fillTriangle(4, 0, 36, 12, 4, 24);
    g.generateTexture("drapeau", 36, 96);
    g.destroy();
  }

  create() {
    this.score = 0;
    this.finie = false;
    this.creerTextures();

    const largeur = NIVEAU[0].length * CASE;
    const hauteur = NIVEAU.length * CASE;
    
    this.physics.world.setBounds(0, 0, largeur, hauteur + 200);

 
 
    this.sol = this.physics.add.staticGroup();
    this.pieces = this.physics.add.staticGroup();
    this.ennemis = this.physics.add.group();
    let depart = { x: 64, y: 64 };

    NIVEAU.forEach((ligne, rang) => {
      [...ligne].forEach((car, col) => {
   
        const x = col * CASE + CASE / 2;
        const y = rang * CASE + CASE / 2;
        
        const dessus = (NIVEAU[rang - 1] || "")[col];

        if (car === "#") this.sol.create(x, y, dessus === "#" ? "terre" : "sol");
        if (car === "=") this.sol.create(x, y - 10, "plateforme");
        if (car === "o") this.pieces.create(x, y, "piece");
        if (car === "E") this.ennemis.create(x, y, "ennemi");
        if (car === "P") depart = { x, y };
        if (car === "F") this.drapeau = this.physics.add.staticImage(x, y - 32, "drapeau");
      });
    });

    
    this.joueur = this.physics.add.sprite(depart.x, depart.y, "joueur");
    this.joueur.setCollideWorldBounds(true);
    this.physics.add.collider(this.joueur, this.sol);

    this.touches = this.input.keyboard.createCursorKeys();

    this.cameras.main.setBounds(0, 0, largeur, hauteur);
    this.cameras.main.startFollow(this.joueur, true, 0.1, 0.1);

    this.texte = this.add.text(16, 12, "Score : 0", { fontSize: "16px", color: "#FFFFFF" }).setScrollFactor(0);
    this.physics.add.overlap(this.joueur, this.pieces, this.ramasser, null, this);

    this.physics.add.collider(this.ennemis, this.sol);
    this.ennemis.children.iterate((ennemi) => ennemi.setVelocityX(-80));

    this.physics.add.overlap(this.joueur, this.ennemis, () => this.terminer("Noob"), null, this);
    this.physics.add.overlap(this.joueur, this.drapeau, () => this.terminer("Ping"), null, this);
  }

  ramasser(joueur, piece) {
    piece.destroy();
    this.score += 10;
    this.texte.setText(`Score : ${this.score}`);
  }

  solEn(col, rang) {
    const ligne = NIVEAU[rang] || "";
    return ligne[col] === "#" || ligne[col] === "=";
  }

  patrouiller(ennemi) {
    if (!ennemi.body.blocked.down) return; 

    const sens = ennemi.body.velocity.x < 0 ? -1 : 1;
    
    const devant = Math.floor((ennemi.x + sens * 16) / CASE);
    const dessous = Math.floor(ennemi.y / CASE) + 1;
    const vide = !this.solEn(devant, dessous);

    if (vide || ennemi.body.blocked.left || ennemi.body.blocked.right) {
      ennemi.setVelocityX(-sens * 80); // demi-tour
    }
  }

  
  terminer(message) {
    if (this.finie) return; 
    this.finie = true;
    this.physics.pause();
    this.joueur.setTint(message === "Noob" ? 0xff0000 : 0x00ff00);

    this.add.text(400, 200, message, { fontSize: "36px", color: "#F97316", fontStyle: "bold" })
      .setOrigin(0.5)
      .setScrollFactor(0);
    this.add.text(400, 240, "Espace pour rejouer", { fontSize: "16px", color: "#FFFFFF" })
      .setOrigin(0.5)
      .setScrollFactor(0);

    this.input.keyboard.once("keydown-SPACE", () => this.scene.restart());
  }

  update() {
    if (this.finie) return;

    
    if (this.touches.left.isDown) this.joueur.setVelocityX(-200);
    else if (this.touches.right.isDown) this.joueur.setVelocityX(200);
    else this.joueur.setVelocityX(0);

    const auSol = this.joueur.body.blocked.down;
    if (this.touches.up.isDown && auSol) this.joueur.setVelocityY(-520);

    this.ennemis.children.iterate((ennemi) => this.patrouiller(ennemi));

    if (this.joueur.y > NIVEAU.length * CASE + 40) this.terminer("Noob");
  }
}

const config = {
  type: Phaser.AUTO,
  width: 800,
  height: 450,
  parent: "jeu",
  backgroundColor: "#7DD3FC",
  physics: {
    default: "arcade",
    arcade: { gravity: { y: 1000 }, debug: false },
  },
  scene: [NiveauScene],
};

new Phaser.Game(config);
