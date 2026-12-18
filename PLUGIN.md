---
name: projets
description: La liste de tes projets dans SM4RT, sur http://localhost:50000/plugins/projets/ : une ligne par projet (titre, statut, prochaine étape), un clic ouvre sa fiche ; et la partie « Tes projets » du Bureau. Il lit les fiches de projets/ que ton agent tient à jour ; sans lui, ton AIOS et ton agent gèrent les projets pareil.
contrat: 1
requiert: [interface]
menu: Projets
icone: <rect x="3" y="3" width="14" height="14" rx="3"/><path d="M7 7v6M10 7v3M13 7v5"/>
---
# Plugin · projets

Pour qui veut voir la liste de ses projets dans SM4RT. Les projets eux-mêmes restent dans le socle : les fiches de `projets/`, leur gabarit, `index.py` qui recopie les projets actifs dans `AGENTS.md`, et les skills `bilan`, `reprendre` et `fermer`. Ce plugin ne fait que les montrer.

## Ce qu'il fait

- **La liste.** Une ligne par projet de `projets/` : son titre, sa description (la partie « ## Le projet » de la fiche, sinon son `resume`), son statut et sa prochaine étape. « En cours » montre ceux qui ne sont ni clos ni abandonnés ; « Tous », le reste aussi.
- **Un clic ouvre la fiche**, par-dessus la page, comme n'importe quel fichier dans Fichiers. C'est là qu'on la lit et qu'on la modifie : la liste, elle, n'écrit jamais rien.
- **« Tes projets » sur le Bureau.** Les projets ni finis ni en pause, avec leur prochaine étape. Sans ce plugin, cette partie du Bureau ne s'affiche pas.
- **Une ligne dans le menu**, et un écran sur le pont si tu l'as.

Jusqu'à la version 1.0.0, l'écran avait un atelier (jalons, tâches à cocher, décisions, historique). Depuis la 2.0.0, il n'y a plus que la liste : la fiche suffit.

## Ce qu'il ajoute

| Quoi | Où |
|---|---|
| La page | `plugins/projets/web/`, servie par l'interface à `/plugins/projets/` |
| Ses routes (la liste, le Bureau), qui ne lisent que les en-têtes | `plugins/projets/routes.js`, servies à `/local/projets/…` |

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
