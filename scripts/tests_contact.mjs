import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const source = fs.readFileSync(new URL('../js/contact-form.js',import.meta.url),'utf8');
function setup(mode='ok', url='https://philosophal.fr/') {
  const events=[], calls=[], timers=new Map();let seq=0, init;
  function el(tag='DIV',value='') {const classes=new Set();return {tagName:tag,value,disabled:false,hidden:false,textContent:'',dataset:{},validity:{valid:true},listeners:{},classList:{add(...x){x.forEach(v=>classes.add(v))},remove(...x){x.forEach(v=>classes.delete(v))},toggle(x,b){b?classes.add(x):classes.delete(x)},contains:x=>classes.has(x)},setAttribute(){},removeAttribute(){},append(){},appendChild(){},replaceChildren(){},addEventListener(n,f){this.listeners[n]=f},focus(){}};}
  const ids={};for(const id of ['contact-form','contact-submit-btn','contact-submit-text','contact-submit-spinner','contact-success-alert','contact-error-alert','contact-send-status'])ids[id]=el();
  ids.email=el('INPUT','test@example.org');ids.prestation=el('SELECT','Philosophie');ids.message=el('TEXTAREA','Message test');
  const form=ids['contact-form'];form.action='https://formsubmit.co/test@example.org';form.elements=[ids.email,ids.prestation,ids.message,ids['contact-submit-btn']];
  const doc={getElementById:id=>ids[id],createElement:()=>el(),body:el(),addEventListener(n,f){init=f}};
  const window={location:{href:url},history:{replaceState(){}},dispatchEvent:e=>events.push(e.type),setTimeout(f,ms){timers.set(++seq,{f,ms});return seq},clearTimeout:id=>timers.delete(id)};
  const sandbox={document:doc,window,URL,Event,AbortController,requestAnimationFrame:f=>f(),FormData:class {constructor(){return [['email',ids.email.value],['prestation',ids.prestation.value],['message',ids.message.value],['_honey',''],['_next','https://philosophal.fr/']]}},fetch:async(u,opts)=>{calls.push({u,opts});if(mode==='timeout')return new Promise(()=>{});if(mode==='network')throw Error('offline');return {ok:mode!=='http',json:async()=>({success:mode==='ok'?'true':'false'})}}};
  vm.runInNewContext(source,sandbox);init();return {ids,events,calls,timers,submit:()=>form.listeners.submit({preventDefault(){}})};
}
const h=setup();await h.submit();assert.equal(h.ids['contact-send-status'].dataset.state,'success');assert.equal(h.events.filter(x=>x==='philosophal:contact-confirmed').length,1);assert.equal(h.calls[0].u,'https://formsubmit.co/ajax/test@example.org');assert.equal(JSON.parse(h.calls[0].opts.body)._next,undefined);assert.equal(h.ids['contact-submit-btn'].disabled,true);await h.submit();assert.equal(h.calls.length,1);console.log('OK confirmation explicite, envoi AJAX, double envoi bloqué');
for(const mode of ['http','network','rejected']){const t=setup(mode);await t.submit();assert.equal(t.ids['contact-send-status'].dataset.state,'error');assert.equal(t.ids.message.value,'Message test');assert.equal(t.ids['contact-submit-btn'].disabled,false);assert.equal(t.events.length,0);}console.log('OK erreurs réseau, HTTP et refus du relais, message conservé');
const t=setup('timeout');const pending=t.submit();await t.submit();assert.equal(t.calls.length,1);const timer=[...t.timers.values()].find(x=>x.ms===15000);assert.ok(timer);timer.f();await pending;assert.equal(t.calls[0].opts.signal.aborted,true);assert.equal(t.ids['contact-submit-btn'].disabled,false);assert.equal(t.ids.message.value,'Message test');assert.equal(t.events.length,0);console.log('OK délai de 15 secondes, annulation et réactivation');
const f=setup('ok','https://philosophal.fr/?contact=envoye');assert.equal(f.events.length,0);f.ids.email.value='';await f.submit();assert.equal(f.calls.length,0);console.log('OK pas de fausse confirmation par URL, validation avant envoi');
