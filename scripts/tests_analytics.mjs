import fs from 'node:fs';
import vm from 'node:vm';
import assert from 'node:assert/strict';
const src=fs.readFileSync(new URL('../js/analytics.js',import.meta.url),'utf8');
function storage(initial={}){const data=new Map(Object.entries(initial));return {getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,String(v)),removeItem:k=>data.delete(k)}}
function harness(href='https://philosophal.fr/?utm_source=tiktok&utm_medium=social&utm_campaign=philosophie_amour&email=secret%40example.org#contact',local=storage(),session=storage(),role='',privacy={}){
 const calls=[],handlers={},docHandlers={},elements={};
 function element(){return {hidden:false,dataset:{},listeners:{},children:[],setAttribute(){},addEventListener(k,f){this.listeners[k]=f},append(...a){this.children.push(...a);for(const n of a)if(n.id)elements[n.id]=n},querySelector(){return this.buttons?.[0]??null},querySelectorAll(){return this.buttons??[]},focus(){},set innerHTML(v){this.buttons=['no','yes'].map(choice=>{const b=element();b.dataset.choice=choice;return b})}}}
 const body=element(),head=element(); const location=new URL(href);
 const document={title:'Accueil | Philosophal',body,head,referrer:'https://example.org/private?email=x#private',readyState:'complete',createElement:()=>element(),querySelector:()=>null,querySelectorAll:()=>[],addEventListener:(k,f)=>docHandlers[k]=f};
 const window={FV_PRIVATE_ACCESS:{role:()=>role},addEventListener:(k,f)=>handlers[k]=f};
 vm.runInNewContext(src,{window,document,location,localStorage:local,sessionStorage:session,URL,URLSearchParams,navigator:{language:'fr-FR',...privacy},screen:{width:390,height:844},fetch:(url,opts)=>{calls.push({url,opts,payload:JSON.parse(opts.body).payload});return Promise.resolve({ok:true})}});
 return {calls,local,session,handlers,docHandlers,elements,choose(v){elements['ph-audience-panel'].buttons.find(b=>b.dataset.choice===v).listeners.click()},click(href,dataset={}){docHandlers.click({target:{closest:()=>({href,dataset,hasAttribute:()=>false})}})}};
}
const key='philosophal-audience-v1';const h=harness();
assert.equal(h.calls.length,0);assert.equal(h.elements['ph-audience-panel'].hidden,false);
h.handlers['philosophal:contact-submitted']();assert.equal(h.session.getItem('ph-contact-pending'),null);
h.choose('no');assert.equal(h.calls.length,0);assert.equal(harness('https://philosophal.fr/',h.local).calls.length,0);
h.choose('yes');assert.equal(h.calls.length,1);assert.equal(h.calls[0].url,'https://gateway.umami.is/api/send');assert.equal(h.calls[0].opts.credentials,'omit');assert.equal(h.calls[0].opts.referrerPolicy,'no-referrer');
assert.equal(h.calls[0].payload.url,'/?utm_source=tiktok&utm_medium=social&utm_campaign=philosophie_amour');assert.equal(h.calls[0].payload.referrer,'https://example.org/');assert.equal(h.calls[0].payload.website,'d6a94345-9dda-4241-900b-559eb8ec0d90');
h.click('https://philosophal.fr/editeurtexte/');assert.equal(h.calls.at(-1).payload.name,'outil-ouverture-editeur-texte');
h.click('https://philosophal.fr/?offre=express#contact',{contactOfferId:'express'});assert.equal(h.calls.at(-1).payload.name,'offre-express');
h.handlers['philosophal:contact-submitted']();assert.ok(Number(h.session.getItem('ph-contact-pending'))>0);
h.handlers['philosophal:contact-confirmed']();assert.equal(h.calls.at(-1).payload.name,'contact-confirmation');
const before=h.calls.length;h.choose('no');h.click('https://philosophal.fr/pdf/');h.handlers['philosophal:contact-confirmed']();assert.equal(h.calls.length,before);
const yes=storage({[key]:JSON.stringify({choice:'yes',at:Date.now()})});
for(const url of ['https://philosophal.fr/atelier/','https://philosophal.fr/epub/','https://philosophal.fr/outils/factures/','https://philosophal.fr/mediatheque/','http://localhost/','https://example.com/'])assert.equal(harness(url,yes).calls.length,0,url);
assert.equal(harness('https://philosophal.fr/',yes,storage(),'private').calls.length,0);
assert.equal(harness('https://philosophal.fr/',yes,storage({'philosophal-vault-session-v31':'saved'})).calls.length,0);
assert.equal(harness('https://philosophal.fr/',yes,storage(),'',{globalPrivacyControl:true}).calls.length,0);
assert.equal(harness('https://philosophal.fr/',yes,storage(),'',{doNotTrack:'1'}).calls.length,0);
assert.equal(harness('https://philosophal.fr/series/',yes).calls.length,1);
assert.equal(harness('https://philosophal.fr/?utm_campaign=private-name&utm_source=unknown&token=secret',yes).calls[0].payload.url,'/');
const expired=storage({[key]:JSON.stringify({choice:'yes',at:Date.now()-181*86400000})});assert.equal(harness('https://philosophal.fr/',expired).calls.length,0);
console.log('OK : consentement, retrait, expiration, URL et provenance filtrées, événements, exclusions, domaine et signaux de confidentialité (réseau simulé).');
