const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const src = fs.readFileSync('js/contact-events.js','utf8');
test('Contacts GA4 : un événement par clic, y compris sur une icône', () => {
  const events=[], handlers=[];
  const ctx=vm.createContext({window:{gtag:(...args)=>events.push(args)}, URL,
    location:{href:'https://www.mistralpro-reno.fr/'},
    document:{addEventListener:(type,h)=>{assert.equal(type,'click');handlers.push(h)}}});
  vm.runInContext(src,ctx);vm.runInContext(src,ctx);
  assert.equal(handlers.length,1);
  for(const href of ['tel:0609109069','tel:+33609109069','mailto:contact@mistralpro-reno.fr?subject=private','https://wa.me/33609109069?text=private','tel:123','/estimation-projet.html','https://wa.me.example.org/']){
    handlers[0]({target:{closest:()=>({href,getAttribute:()=>null,closest:()=>null})}});
  }
  assert.deepEqual(events.map(x=>x[1]),['click_to_call','click_to_call','click_email','click_whatsapp']);
  assert.ok(events.every(x=>x[0]==='event'&&x[2].send_to==='G-S4F06V2C5C'));
  assert.doesNotMatch(JSON.stringify(events),/private|0609109069|@/);
});
