/* Mesure d’audience facultative — aucun script tiers exécuté sur Philosophal. */
(() => {
  'use strict';
  const KEY = 'philosophal-audience-v1', TTL = 180 * 86400000;
  const ID = 'd6a94345-9dda-4241-900b-559eb8ec0d90';
  const ENDPOINT = 'https://gateway.umami.is/api/send';
  const hosts = ['philosophal.fr', 'www.philosophal.fr'];
  const path = location.pathname.replace(/\/index\.html$/, '/');
  const publicRoute = p => /^(?:\/$|\/404\.html$|\/cgv\.html$|\/(?:blog|textes|series)(?:\/|$)|\/(?:outils|links|confidentialite|cgu)\/?$|\/outils\/tous-les-outils\.html$)/.test(p);
  if (!hosts.includes(location.hostname) || location.protocol !== 'https:' || !publicRoute(path) || document.body?.dataset.privatePath) return;
  const title = document.title.slice(0, 200);
  const sources = ['tiktok','instagram','youtube','facebook','google','bing','newsletter','direct'];
  const campaigns = ['bio','philosophie_amour','philosophie-de-l-amour','cours','bac','ressources'];
  const query = new URLSearchParams(location.search), safe = new URLSearchParams();
  for (const [k, allowed] of [['utm_source',sources],['utm_medium',['social','organic','email','referral']],['utm_campaign',campaigns]]) {
    const v = query.get(k)?.toLowerCase(); if (allowed.includes(v)) safe.set(k,v);
  }
  const cleanURL = path + (safe.size ? '?' + safe : '');
  let referrer = '';
  try { const r = new URL(document.referrer); if (['http:','https:'].includes(r.protocol)) referrer = r.origin + (hosts.includes(r.hostname) && publicRoute(r.pathname) ? r.pathname.replace(/\/index\.html$/, '/') : '/'); } catch {}
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY)); return v && Date.now() - v.at < TTL && ['yes','no'].includes(v.choice) ? v.choice : ''; } catch { return ''; } };
  let choice = read(), volatile = false, pageSent = false, pagePending = false, lastResult = '';
  function restricted() {
    try { return !!(window.FV_PRIVATE_ACCESS?.role() || sessionStorage.getItem('philosophal-vault-session-v31') || localStorage.getItem('philosophal-vault-remember-v31')); } catch { return true; }
  }
  function allowed() { return (volatile ? choice : read()) === 'yes' && !restricted() && navigator.doNotTrack !== '1' && navigator.globalPrivacyControl !== true; }
  function reason() {
    if (restricted()) return 'Visites exclues : espace privé ou élève connecté.';
    if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true) return 'Visites exclues : signal de confidentialité du navigateur.';
    if (!allowed()) return 'Mesure d’audience inactive : accord non donné.';
    return lastResult || 'Mesure d’audience activée.';
  }
  async function send(name) {
    if (!allowed()) return false;
    const payload = {website:ID, hostname:location.hostname, url:cleanURL, title, referrer, language:navigator.language, screen:`${screen.width}x${screen.height}`};
    if (name) payload.name = name;
    try {
      const response = await fetch(ENDPOINT, {method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify({type:'event',payload}), credentials:'omit', referrerPolicy:'no-referrer', keepalive:true});
      if (!response.ok) throw new Error('HTTP '+response.status);
      lastResult = 'Collecte acceptée par Umami (HTTP '+(response.status || 200)+').';
      update(); return true;
    } catch (error) {
      lastResult = 'Collecte non confirmée. Vérifiez le réseau ou un bloqueur de suivi.';
      console.warn('[Philosophal / Umami]', error?.message || 'Échec réseau');
      update(); return false;
    }
  }
  function pageview() {
    if (!allowed() || pageSent || pagePending) return;
    pagePending = true; lastResult = 'Transmission en cours…'; update();
    send().then(ok=>{pageSent=ok;pagePending=false;});
  }
  const toolPaths = {'/editeurtexte/':'editeur-texte','/editeurimage/':'editeur-image','/epub/':'lecteur-epub','/pdf/':'pdf','/pomodoro/':'pomodoro','/apprendre/creation/teleprompteur/':'teleprompteur','/outils/convertisseur/':'convertisseur','/outils/kanban/':'kanban','/outils/mindmap/':'mindmap','/outils/ocr/':'ocr','/outils/sauvegarde/':'sauvegarde'};
  const offers = ['individuel','collectif','express','remise','excellence','methodologie'];
  document.addEventListener('click', e => {
    const a = e.target.closest?.('a[href]'); if (!a || !allowed()) return;
    let u; try { u = new URL(a.href, location.href); } catch { return; }
    if (hosts.includes(u.hostname)) {
      const p = u.pathname.replace(/\/index\.html$/, '/');
      if (toolPaths[p]) send('outil-ouverture-'+toolPaths[p]);
      else if (p === '/' && offers.includes(a.dataset.contactOfferId)) send('offre-'+a.dataset.contactOfferId);
      else if (p === '/' && u.hash === '#contact') send('contact-ouverture');
      else if (p === '/' && ['#philosophie','#methodologie'].includes(u.hash)) send('prestations-ouverture');
      else if (a.hasAttribute('download')) send('ressource-telechargement');
    } else {
      const social = [['tiktok.com','tiktok'],['instagram.com','instagram'],['youtube.com','youtube'],['youtu.be','youtube'],['facebook.com','facebook']].find(([h])=>u.hostname===h||u.hostname.endsWith('.'+h));
      if (social) send('social-'+social[1]);
    }
  }, true);
  window.addEventListener('philosophal:contact-submitted', () => { if (allowed()) try { sessionStorage.setItem('ph-contact-pending',String(Date.now())); } catch {} });
  window.addEventListener('philosophal:contact-confirmed', () => send('contact-confirmation'));
  let panel, status, panelStatus;
  function update() { if (status) status.textContent = reason(); if (panelStatus) panelStatus.textContent = reason(); }
  function decide(value) {
    choice = value; try { localStorage.setItem(KEY, JSON.stringify({choice:value,at:Date.now()})); volatile=false; } catch { volatile=true; }
    panel.hidden = true; update(); if (value === 'yes') pageview();
  }
  function init() {
    if (!document.body) return;
    const style = document.createElement('style'); style.textContent = `#ph-audience-panel{position:fixed;z-index:10000;bottom:16px;left:16px;width:min(410px,calc(100% - 32px));padding:16px;background:#172235;color:#f5f2eb;border:1px solid #53627a;border-radius:12px;box-shadow:0 6px 24px #0004;font:14px/1.5 system-ui;box-sizing:border-box}#ph-audience-panel[hidden]{display:none}#ph-audience-panel p{margin:0 0 10px}#ph-audience-panel a{color:#f5f2eb;text-decoration:underline}#ph-audience-panel .ph-audience-actions{display:flex;gap:8px;flex-wrap:wrap}#ph-audience-panel button{flex:1;padding:9px 12px;border:1px solid #aeb8c9;background:#26344b;color:#fff;border-radius:6px;cursor:pointer;font:inherit}#ph-audience-settings{font:inherit;color:inherit;background:none;border:0;text-decoration:underline;cursor:pointer;padding:4px}#ph-audience-settings:focus-visible,#ph-audience-panel button:focus-visible{outline:2px solid #c9a76e;outline-offset:3px}`;
    document.head.append(style);
    panel = document.createElement('aside'); panel.id='ph-audience-panel'; panel.setAttribute('aria-label','Préférences de mesure d’audience');
    panel.innerHTML='<p><strong>Statistiques de fréquentation</strong></p><p>Avec votre accord, Philosophal utilise Umami pour comprendre quelles ressources sont consultées, sans publicité ni cookies de suivi. Vous pouvez refuser sans restriction. <a href="/confidentialite/">En savoir plus</a>.</p><div class="ph-audience-actions"><button type="button" data-choice="no">Refuser</button><button type="button" data-choice="yes">Accepter</button></div>';
    panel.hidden = restricted() || !!choice || navigator.doNotTrack === '1' || navigator.globalPrivacyControl === true;
    panel.querySelectorAll('button').forEach(b=>b.addEventListener('click',()=>decide(b.dataset.choice)));
    panelStatus = document.createElement('p'); panelStatus.setAttribute('role','status'); panel.append(panelStatus);
    document.body.append(panel);
    const button = document.createElement('button'); button.id='ph-audience-settings'; button.type='button'; button.textContent='Préférences statistiques'; button.addEventListener('click',()=>{panel.hidden=false;update();panel.querySelector('button').focus();});
    (document.querySelector('.footer-legal-links') || document.querySelector('footer') || document.body).append(button);
    status=document.querySelector('[data-audience-status]'); update();
    document.querySelectorAll('[data-audience-preferences]').forEach(b=>b.addEventListener('click',()=>{panel.hidden=false;update();panel.querySelector('button').focus();}));
    pageview();
  }
  window.addEventListener('storage',e=>{if(e.key===KEY){choice=read();volatile=false;if(panel)panel.hidden=restricted()||!!choice;update();pageview();}});
  window.addEventListener('philosophal:unlocked',()=>{if(panel)panel.hidden=true;update();});
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
