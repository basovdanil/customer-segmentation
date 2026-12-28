const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const ui={};
const document={querySelector:s=>ui[s]??={value:'',options:[''],add(o){this.options.push(o.v)}}};
const ctx=vm.createContext({document,Option:class{constructor(v){this.v=v}}});
for(const f of ['data','app']) vm.runInContext(fs.readFileSync('docs/'+f+'.js','utf8'),ctx);
assert(ui['#cards'].innerHTML.replace(/\s/g,'').includes('5249'));
for(const s of ui['#shop'].options){
  ui['#shop'].value=s;
  ui['#shop'].onchange();
  for(const key of ['core','new','active','risk','sleep']){
    ui['#list'].onclick({target:{closest:()=>({dataset:{key}})}});
    assert(!/NaN|undefined|Infinity/.test(ui['#detail'].innerHTML+ui['#list'].innerHTML));
  }
  for(const m of ['ret','ltv']){
    ui['#metric'].value=m;
    ui['#metric'].onchange();
    const html=ui.tbody.innerHTML;
    assert.equal(html.match(/<tr>/g).length,25);
    assert.equal(html.match(/—/g).length,276);
    assert(!/NaN|undefined|Infinity/.test(html));
    if(!s && m==='ret')assert(html.includes('41,4'));
  }
}
