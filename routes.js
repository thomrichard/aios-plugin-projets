/* Plugin projets : les routes de la liste des projets, servies par l'interface à /local/projets.
   Elles lisent l'en-tête des fiches de projets/, rien d'autre, et n'écrivent jamais.
     GET /local/projets          chaque projet : son titre, son statut, sa prochaine étape, son échéance
     GET /local/projets/bureau   les projets en cours, pour la partie « Tes projets » du Bureau
   L'interface leur prête ses lectures sûres du workspace (`outils`). */
module.exports = ({ outils: o }) => {
  if (!o || typeof o.fichiers !== 'function') throw new Error('il faut le plugin interface 1.2.0 ou plus : python3 systeme/scripts/plugins.py maj interface');
  const slugOf = rel => rel.split('/').pop().replace(/\.md$/i, '');
  /* les projets vivent dans projets/, comme index.py les lit (le gabarit de systeme/gabarits/ n'en est pas un) */
  const estProjet = f => f.k === 'md' && f.p.startsWith('projets/') && f.h && f.h.type === 'projet' && !/(^|\/)_index\.md$/.test(f.p);

  function liste() {
    const { root, files, error } = o.fichiers();
    if (error) return { error, projets: [] };
    const projets = files.filter(estProjet).map(f => ({
      path: f.p, slug: slugOf(f.p), titre: f.t || slugOf(f.p), statut: f.h.statut || '', domaine: f.h.domaine || '',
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
