/* Mesure d’audience limitée aux pages publiques. Aucun script tiers exécuté. */
(() => {
  'use strict';
  const KEY = 'philosophal-audience-v1';
  const ID = 'd6a94345-9dda-4241-900b-559eb8ec0d90';
  const ENDPOINT = 'https://gateway.umami.is/api/send';
  const hosts = ['philosophal.fr','www.philosophal.fr'];
  const path = location.pathname.replace(/\/index\.html$/, '/');
  const publicRoute = p => /^(?:\/$|\/404\.html$|\/cgv\.html$|\/(?:blog|textes|series)(?:\/|$)|\/(?:outils|links|confidentialite|cgu)\/?$|\/outils\/tous-les-outils\.html$)/.test(p);
  if (!hosts.includes(location.hostname) || location.protocol !== 'https:' || !publicRoute(path) || document.body?.dataset.privatePath) return;
  const title = document.title.slice(0,200);
  const source = new URLSearchParams(location.search).get('utm_source')?.toLowerCase();
  const sources = ['tiktok','instagram','youtube','facebook','google','bing','newsletter','direct'];
  const url = path + (sources.includes(source) ? '?utm_source='+source : '');
  let referrer = '';
  try { const r = new URL(document.referrer); if (['http:','https:'].includes(r.protocol)) referrer = r.origin+'/'; } catch {}
  let volatileChoice = null, pageSent = false, pagePending = false, lastResult = '';
  let status, buttons = [];
  function optedOut() {
    if (volatileChoice !== null) return volatileChoice;
    // Respecte aussi les refus exprimés avant la suppression de la bannière.
    try { return JSON.parse(localStorage.getItem(KEY))?.choice === 'no'; } catch { return false; }
  }
  function privacySignal() { return navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true; }
  function allowed() { return !optedOut() && !privacySignal() && !document.body?.dataset.privatePath; }
  function update() {
    if (status) status.textContent = privacySignal() ? 'Mesure inactive : signal de confidentialité du navigateur.' : optedOut() ? 'Mesure d’audience désactivée.' : lastResult || 'Mesure d’audience activée.';
    for (const b of buttons) {
      b.textContent = optedOut() ? 'Réactiver la mesure d’audience' : 'Désactiver la mesure d’audience';
      b.disabled = privacySignal();
    }
  }
  async function pageview() {
    if (!allowed() || pageSent || pagePending) return;
    pagePending = true;
    lastResult = 'Transmission en cours…'; update();
    // Pas d’événement comportemental, de compte, de résolution d’écran,
    // de langue, de contenu de document, de fragment ou de paramètre libre.
    const payload = {website:ID,hostname:location.hostname,url,title,referrer};
    try {
      const response = await fetch(ENDPOINT,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({type:'event',payload}),credentials:'omit',referrerPolicy:'no-referrer',keepalive:true});
      if (!response.ok) throw new Error('HTTP '+response.status);
      pageSent = true;
      lastResult = 'Collecte acceptée par Umami (HTTP '+response.status+').';
    } catch (error) {
      lastResult = 'Collecte non confirmée. Vérifiez le réseau ou un bloqueur de suivi.';
      console.warn('[Philosophal / Umami]',error?.message || 'Échec réseau');
    } finally { pagePending = false; update(); }
  }
  function decide(no) {
    volatileChoice = no;
    try {
      localStorage.setItem(KEY,JSON.stringify({choice:no?'no':'yes',at:Date.now()}));
      volatileChoice = null;
    } catch {}
    lastResult = ''; update();
    if (!no) pageview();
  }
  function init() {
    if (!document.body || document.body.dataset.privatePath) return;
    status = document.querySelector('[data-audience-status]');
    buttons = [...document.querySelectorAll('[data-audience-preferences]')];
    for (const b of buttons) b.addEventListener('click',()=>decide(!optedOut()));
    update(); pageview();
  }
  window.addEventListener('storage',e=>{if(e.key===KEY || e.key===null){volatileChoice=null;lastResult='';update();pageview();}});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
