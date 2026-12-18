/* Plugin projets : les routes de l'écran Projets, servies par l'interface à /local/projets.
   Jusqu'à l'interface 1.1.1, elles vivaient dans son server.js. La lecture d'une fiche projet (son en-tête, ses parties
   ## Jalons, ## Tâches, ## Décisions, ## Livrables, ## Sources) reste dans l'interface, qui s'en sert aussi pour
   l'Outbox et le Bureau : ce plugin la reçoit dans `outils`, avec les lectures sûres du workspace et Git.
     GET /local/projets                 chaque projet, son en-tête et son avancement
     GET /local/projets/lire            un projet : son texte, ses parties, ses liens, son historique (Git, journal/log.md)
     GET /local/projets/changements     les lignes d'un projet changées depuis une date (git diff)
     GET /local/projets/bureau          les projets en cours, pour la partie « Tes projets » du Bureau
   Les modifications passent par /local/files/save de l'interface, avec ses vérifications. */
const fs = require('fs');
const path = require('path');

module.exports = ({ outils: o }) => {
  if (!o || typeof o.projet !== 'function') throw new Error('il faut le plugin interface 1.2.0 ou plus : python3 systeme/scripts/plugins.py maj interface');
  const slugOf = rel => rel.split('/').pop().replace(/\.md$/i, '');
  /* les projets vivent dans projets/, comme index.py les lit (le gabarit de systeme/gabarits/ n'en est pas un) */
  const estProjet = f => f.k === 'md' && f.p.startsWith('projets/') && f.h && f.h.type === 'projet' && !/(^|\/)_index\.md$/.test(f.p);

  function liste() {
    const { root, files, error } = o.fichiers();
    if (error) return { error, projets: [] };
    const projets = files.filter(estProjet).map(f => {
      const d = o.projet(root, f), toutes = [...d.taches, ...d.jalons.flatMap(j => j.taches)];
      return {
        path: f.p, slug: slugOf(f.p), titre: d.titre || f.t || slugOf(f.p), statut: d.header.statut || '', domaine: d.header.domaine || '',
        echeance: d.header.echeance || '', resume: d.header.resume || '', prochaine: d.header.prochaine_etape || '', maj: d.header.maj || '', m: f.m,
        avancement: d.avancement, taches: toutes.length, faites: toutes.filter(t => t.fait).length, jalons: d.jalons.length,
        aValider: d.livrables.filter(l => l.etat === 'a-valider').length
      };
    });
    return { root, projets, ...o.statutsProjet(root) };
  }

  /* l'historique du projet : ses commits (la fiche et les fichiers qu'elle lie), ce qui n'est pas encore enregistré,
     et les lignes de journal/log.md qui le nomment */
  async function historique(root, rel, slug, lies) {
    const files = [rel, ...lies], fil = [];
    const depot = (await o.git(root, ['rev-parse', '--is-inside-work-tree'])) !== null;
    if (depot) {
      const log = await o.git(root, ['log', '-n', '40', '--date=iso-strict', '--format=%x1e%H%x1f%aI%x1f%an%x1f%s', '--name-only', '--', ...files]);
      for (const rec of (log || '').split('\x1e').slice(1)) {
        const [tete, ...reste] = rec.split('\n'), [hash, date, auteur, message] = tete.split('\x1f');
        fil.push({ source: 'git', hash: (hash || '').slice(0, 9), date, auteur, message, fichiers: reste.map(s => s.trim()).filter(Boolean) });
      }
      const status = await o.git(root, ['status', '--porcelain', '--', ...files]);
      const changes = (status || '').split('\n').map(s => s.slice(3).trim()).filter(Boolean);
      if (changes.length) {
        let dernier = 0; for (const c of changes) { try { dernier = Math.max(dernier, fs.statSync(path.join(root, c)).mtimeMs); } catch (_) { } }
        fil.push({ source: 'local', date: new Date(dernier || Date.now()).toISOString(), auteur: '', message: 'Modifications pas encore enregistrées dans Git', fichiers: changes });
      }
    }
    let journal = ''; try { journal = fs.readFileSync(path.join(root, 'journal', 'log.md'), 'utf8'); } catch (_) { }
    const mot = new RegExp('(^|[^a-z0-9-])' + slug.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-z0-9-]|$)', 'i');
    for (const ligne of journal.split(/\r?\n/)) {
      const m = /^-\s+(\d{4}-\d{2}-\d{2})\s*·\s*(.+)$/.exec(ligne.trim());
      if (m && mot.test(m[2])) fil.push({ source: 'journal', date: m[1], auteur: '', message: m[2] });
    }
    fil.sort((a, b) => String(b.date).localeCompare(String(a.date)));
    return { git: depot, fil: fil.slice(0, 40) };
  }

  async function lire(rel) {
    const t = o.cible(rel);
    if (o.genre(t.rel) !== 'md') throw o.erreur(400, 'Ce n’est pas une fiche Markdown');
    const doc = o.lire(t.rel), d = o.lireProjet(doc.content || '');
    if (d.header.type !== 'projet') throw o.erreur(400, 'Ce fichier n’est pas un projet (type: projet)');
    const slug = slugOf(t.rel);
    for (const x of [...d.livrables, ...d.sources]) Object.assign(x, o.lien(t.rel, x.cible));
    const cites = new Set([...d.livrables, ...d.sources].map(x => x.chemin).filter(Boolean));
    const { files } = o.fichiers(), lies = [];
    for (const f of files) {
      if (f.p === t.rel || cites.has(f.p) || !f.h || f.p.startsWith('archives/')) continue;
      if (!String(f.h.projet || '').split(',').map(s => s.trim()).includes(slug)) continue;
      lies.push({ chemin: f.p, titre: f.t || f.p.split('/').pop(), type: f.h.type || '', statut: f.h.statut || '', resume: f.h.resume || '', inbox: f.p.startsWith('inbox/'), m: f.m });
    }
    const h = await historique(t.root, t.rel, slug, [...cites].filter(p => !o.genere(p)));
    return { ...doc, slug, projet: d, lies, ...h, ...o.statutsProjet(t.root) };
  }

  /* les lignes de la fiche changées depuis une date : git diff contre le dernier commit d'avant, copie de travail
     comprise. Un fichier né après cette date est nouveau de haut en bas. */
  async function changements(rel, depuis) {
    const t = o.cible(rel), quand = new Date(String(depuis || ''));
    if (isNaN(quand)) throw o.erreur(400, 'Date de lecture illisible');
    if ((await o.git(t.root, ['rev-parse', '--is-inside-work-tree'])) === null) return { git: false, lignes: [] };
    const rev = ((await o.git(t.root, ['rev-list', '-1', '--before=' + quand.toISOString(), 'HEAD', '--', t.rel])) || '').trim();
    if (!rev) {
      const ne = ((await o.git(t.root, ['log', '--format=%aI', '--diff-filter=A', '--', t.rel])) || '').trim().split('\n').pop();
      return ne && new Date(ne) > quand ? { git: true, tout: true, lignes: [] } : { git: true, lignes: [] };
    }
    const diff = (await o.git(t.root, ['diff', '-U0', '--no-color', rev, '--', t.rel])) || '', lignes = [];
    for (const m of diff.matchAll(/^@@ -\d+(?:,\d+)? \+(\d+)(?:,(\d+))? @@/gm)) {
      const debut = Number(m[1]), n = m[2] === undefined ? 1 : Number(m[2]);
      for (let k = 0; k < n; k++) lignes.push(debut - 1 + k);
    }
    return { git: true, depuis: rev.slice(0, 9), lignes };
  }

  /* la partie « Tes projets » du Bureau : ni finis ni en pause, avec leur prochaine étape, les plus récents d'abord */
  function bureau() {
    const lp = liste(), fin = lp.fin || ['clos', 'abandonne'], pause = ['en-pause', 'bloque'];
    const vivants = (lp.projets || []).filter(p => !fin.includes(p.statut));
    return {
      enPause: vivants.filter(p => pause.includes(p.statut)).length,
      projets: vivants.filter(p => !pause.includes(p.statut)).sort((a, b) => (b.m || 0) - (a.m || 0))
        .map(p => ({ chemin: p.path, slug: p.slug, titre: p.titre, prochaine: p.prochaine, echeance: p.echeance, maj: p.maj }))
    };
  }

  return { get: { '': liste, lire: q => lire(q.path), changements: q => changements(q.path, q.depuis), bureau } };
};
