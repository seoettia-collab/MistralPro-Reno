const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=f=>fs.readFileSync(path.join(root,f),'utf8');

test('chaque lien ?projet= du site coche un choix dans l’estimation',()=>{
  const map=read('js/formulaire-v2.js').match(/const ARRIVEES = \{([\s\S]*?)\n  \};/)[1];
  const known=new Set([...map.matchAll(/'?([a-z-]+)'?: \[/g)].map(m=>m[1]));
  const dirs=['.','services','blog','zh'];
  const used=new Set();
  for(const d of dirs)for(const f of fs.readdirSync(path.join(root,d)).filter(f=>f.endsWith('.html')))
    for(const m of read(path.join(d,f)).matchAll(/estimation-projet\.html\?projet=([a-z-]+)/g))used.add(m[1]);
  assert.ok(used.size>0);
  assert.deepEqual([...used].filter(p=>!known.has(p)),[]);
});

test('l’image de partage de l’estimation existe',()=>{
  const m=read('estimation-projet.html').match(/property="og:image" content="https:\/\/www\.mistralpro-reno\.fr\/([^"]+)"/);
  assert.ok(m&&fs.existsSync(path.join(root,m[1])));
});
