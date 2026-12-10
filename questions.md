# TP Phaser – niveau type Mario : bilan

## Questions de compréhension

| Question | Ma réponse |
|---|---|
| Pourquoi le sol est-il un groupe statique et le joueur un sprite dynamique ? | Le sol ne bouge jamais, donc il ne doit pas tomber avec la gravité. Le joueur, lui, doit tomber, courir et sauter : il lui faut un corps dynamique. |
| Que se passe-t-il si on enlève le test auSol du saut ? | Le joueur peut sauter même en l'air. Si on garde la flèche du haut appuyée, il monte jusqu'en haut du niveau et peut passer au-dessus des ennemis et des trous. |
| Différence entre collider et overlap : donnez un exemple de chaque dans votre jeu. | `collider` bloque les objets : le joueur se pose sur le sol. `overlap` détecte juste le contact, sans bloquer : le joueur traverse la pièce et la ramasse. |
| Comment un ennemi sait-il qu'il arrive au bord du vide ? | À chaque image, `patrouiller()` regarde dans `NIVEAU` la case devant l'ennemi, un rang plus bas. Si ce n'est ni `#` ni `=`, c'est le vide, donc il fait demi-tour. |
| Pourquoi le texte du score a-t-il besoin de setScrollFactor(0) ? | Sans ça, le texte est accroché au monde : quand la caméra avance, il sort de l'écran à gauche. Avec 0, il reste fixe à l'écran. |
| Pourquoi terminer() commence-t-il par if (this.finie) return; ? | Pour que la fin ne se déclenche qu'une fois. Sinon, deux contacts en même temps afficheraient deux messages l'un sur l'autre. |

## Étape 9 : test de la gravité

| Gravité | Hauteur du saut | Résultat |
|---|---|---|
| 500 | environ 8 cases | Le joueur flotte, il saute très haut. |
| 1000 | environ 4 cases | Saut normal, toutes les plateformes sont accessibles. |
| 2000 | environ 2 cases | Les plateformes orange sont inaccessibles, elles sont au moins à 3 cases du sol. |
