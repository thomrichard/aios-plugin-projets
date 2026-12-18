/* Plugin projets : les routes de la liste des projets, servies par l'interface à /local/projets.
   Elles lisent l'en-tête des fiches de projets/ et leur partie « ## Le projet », et n'écrivent jamais.
     GET /local/projets          chaque projet : son titre, sa description, son statut, sa prochaine étape, son échéance
     GET /local/projets/bureau   les projets en cours, pour la partie « Tes projets » du Bureau
   L'interface leur prête ses lectures sûres du workspace (`outils`). */
const fs = require('fs');
const path = require('path');

/* la description d'un projet : la première ligne écrite de sa partie « ## Le projet » (gabarit du socle depuis le
   2026-12-18), sans la ligne de mode d'emploi du gabarit, ses <à remplir>, ni « Pourquoi : » et « Fini quand : » */
const AIDE = /^Ce qu'il est, pour qui le lit sans rien savoir/;
function description(texte) {
  let dans = false;
  for (const brute of texte.split(/\r?\n/)) {
    const l = brute.trim();
    if (/^##\s/.test(l)) { if (dans) break; dans = /^##\s+le projet\s*$/i.test(l); continue; }
    if (!dans || !l || AIDE.test(l) || /^<[^>]*>$/.test(l) || /^(pourquoi|fini quand)\s*:/i.test(l)) continue;
    return l.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/[*_`]/g, '').slice(0, 400);
  }
  return '';
}
const lus = new Map();
function descriptionDe(root, f) {
  const vu = lus.get(f.p);
  if (vu && vu.m === f.m) return vu.d;
  let d = ''; try { d = description(fs.readFileSync(path.join(root, f.p), 'utf8')); } catch (_) { }
  lus.set(f.p, { m: f.m, d });
  return d;
}

module.exports = ({ outils: o }) => {
  if (!o || typeof o.fichiers !== 'function') throw new Error('il faut le plugin interface 1.2.0 ou plus : python3 systeme/scripts/plugins.py maj interface');
  const slugOf = rel => rel.split('/').pop().replace(/\.md$/i, '');
  /* les projets vivent dans projets/, comme index.py les lit (le gabarit de systeme/gabarits/ n'en est pas un) */
  const estProjet = f => f.k === 'md' && f.p.startsWith('projets/') && f.h && f.h.type === 'projet' && !/(^|\/)_index\.md$/.test(f.p);

  function liste() {
    const { root, files, error } = o.fichiers();
    if (error) return { error, projets: [] };
    const projets = files.filter(estProjet).map(f => ({
      path: f.p, slug: slugOf(f.p), titre: f.t || slugOf(f.p), description: descriptionDe(root, f), statut: f.h.statut || '', domaine: f.h.domaine || '',
      echeance: f.h.echeance || '', resume: f.h.resume || '', prochaine: f.h.prochaine_etape || '', maj: f.h.maj || '', m: f.m
    }));
    return { projets, ...o.statutsProjet(root) };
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

  return { get: { '': liste, bureau } };
};
