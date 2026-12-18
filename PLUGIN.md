---
name: projets
description: L'écran Projets de SM4RT, sur http://localhost:50000/plugins/projets/ : tous tes projets, leurs jalons, tâches, décisions, livrables et sources, chacun avec son historique, et la partie « Tes projets » du Bureau. Il lit les fiches de projets/ que ton agent tient à jour ; sans lui, ton AIOS et ton agent gèrent les projets pareil.
contrat: 1
requiert: [interface]
menu: Projets
icone: <rect x="3" y="3" width="14" height="14" rx="3"/><path d="M7 7v6M10 7v3M13 7v5"/>
---
# Plugin · projets

Pour qui veut voir et retoucher ses projets dans SM4RT. Les projets eux-mêmes restent dans le socle : les fiches de `projets/`, leur gabarit, `index.py` qui recopie les projets actifs dans `AGENTS.md`, et les skills `bilan`, `reprendre` et `fermer`. Ce plugin ne fait que les montrer.

## Ce qu'il fait

- **L'écran Projets.** À gauche, tous les projets de `projets/`, ceux en cours d'abord. À droite, un projet en deux vues de la même fiche : l'atelier (ce qui entre, ce qui se fait, ce qui sort, sous la frise des jalons) et la fiche elle-même, avec ce qui a changé depuis ta dernière lecture et l'historique du projet (Git et `journal/log.md`).
- **Les retouches.** Cocher une tâche, changer un statut ou un jalon réécrit la ligne de la fiche, par l'enregistrement de l'interface (`/local/files/save`), qui refuse une fiche changée entre-temps sur le disque.
- **« Tes projets » sur le Bureau.** Les projets ni finis ni en pause, avec leur prochaine étape. Sans ce plugin, cette partie du Bureau ne s'affiche pas.
- **Une ligne dans le menu**, et un écran sur le pont si tu l'as.

## Ce qu'il ajoute

| Quoi | Où |
|---|---|
| La page | `plugins/projets/web/`, servie par l'interface à `/plugins/projets/` |
| Ses routes (la liste, un projet, ce qui a changé, le Bureau) | `plugins/projets/routes.js`, servies à `/local/projets/…` |

L'ancienne adresse `/projets/` mène ici. Sans le plugin, elle ouvre la fiche dans Fichiers.

## Le brancher

```bash
python3 systeme/scripts/plugins.py telecharger projets
```

Il faut le plugin interface 1.2.0 ou plus. Une interface déjà lancée voit le plugin sans redémarrer ; recharge la page.

## Mettre à jour

```bash
python3 systeme/scripts/plugins.py maj projets
```

## Le débrancher

Déplace `plugins/projets/` dans `archives/`. L'écran et la partie du Bureau disparaissent ; tes fiches de projets ne bougent pas.
