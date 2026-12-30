/* SM4RT Projets (plugin projets) : la liste des projets de projets/, rien de plus. Une ligne par projet : son titre,
   sa description (sa partie « ## Le projet », sinon le resume de l'en-tête), son statut et sa prochaine étape, jamais modifiés ici. Un clic ouvre la fiche
   par-dessus la page (calque.js de l'interface), comme n'importe quel fichier. « En cours » : ni clos ni abandonnés. */
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const PAUSE = ['en-pause', 'bloque'];
  let D = null, filtre = 'vivants';
  /* the 1.x versions kept the choice between quotes: read both, or no button would be lit */
  try { if (/^"?tous"?$/.test(localStorage.getItem('sm4rt-projets:filtre') || '')) filtre = 'tous'; } catch (_) { }

  function dessine() {
    if (!D) return;
    const fin = D.fin || ['clos', 'abandonne'];
    const rang = p => fin.includes(p.statut) ? 2 : PAUSE.includes(p.statut) ? 1 : 0;
    const l = (D.projets || []).filter(p => filtre === 'tous' || !fin.includes(p.statut))
      .sort((a, b) => rang(a) - rang(b) || (b.m || 0) - (a.m || 0));
    const vivants = (D.projets || []).filter(p => !fin.includes(p.statut)).length;
    $('aide').textContent = (D.projets || []).length ? `${vivants} en cours sur ${D.projets.length}. Un clic ouvre la fiche.` : 'Aucun projet dans projets/.';
    $('liste').innerHTML = l.length ? l.map(p => `<li class="ligne${rang(p) ? ' calme' : ''}">
      <button type="button" class="titre" data-chemin="${esc(p.path)}">${esc(p.titre)}</button>
      ${p.statut ? `<span class="puce">${esc(p.statut)}</span>` : ''}
      ${p.description || p.resume ? `<span class="desc">${esc(p.description || p.resume)}</span>` : ''}
      ${p.prochaine ? `<span class="sous">→ ${esc(p.prochaine)}</span>` : ''}
    </li>`).join('') : '<li class="vide">Aucun projet en cours.</li>';
    document.querySelectorAll('#filtre button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filtre === filtre)));
  }

  async function charge() {
    try {
      const r = await fetch('/local/projets', { cache: 'no-store' });
      const d = await r.json();
      if (d.error) throw new Error(d.error);
      D = d; dessine();
    } catch (e) { $('aide').textContent = 'Les projets ne se lisent pas : ' + (e.message || e); }
  }

  /* « /plugins/projets/#projets%2F<slug>.md » (la pastille d'un projet dans le Bureau, un lien de l'Outbox) : sa fiche s'ouvre
     par-dessus la liste. L'adresse perd ensuite son chemin : recharger la page montre la liste. Un chemin inconnu : la liste. */
  function ouvrirDepuisAdresse() {
    let chemin = ''; try { chemin = decodeURIComponent(location.hash.slice(1)); } catch (_) { }
    if (!chemin || !D || !(D.projets || []).some(p => p.path === chemin)) return;
    history.replaceState(null, '', location.pathname + location.search);
    ouvrirFiche(chemin);
  }
  function ouvrirFiche(chemin) {
    if (window.SM4RTCalque) window.SM4RTCalque.ouvrir(chemin, charge);
    else location.href = '/fichiers/#' + encodeURIComponent(chemin);
  }

  $('filtre').addEventListener('click', e => {
    const b = e.target.closest('[data-filtre]'); if (!b) return;
    filtre = b.dataset.filtre; try { localStorage.setItem('sm4rt-projets:filtre', filtre); } catch (_) { }
    dessine();
  });
  $('liste').addEventListener('click', e => {
    const b = e.target.closest('[data-chemin]'); if (!b) return;
    ouvrirFiche(b.dataset.chemin);
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) charge(); });
  addEventListener('hashchange', ouvrirDepuisAdresse);
  charge().then(ouvrirDepuisAdresse);
})();
