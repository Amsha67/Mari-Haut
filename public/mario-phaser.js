"use strict";

class NiveauScene extends Phaser.Scene {
  constructor() {
    super("niveau");
  }

  create() {
  }

  update() {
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
