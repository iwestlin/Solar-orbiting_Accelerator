const fs=require('fs'),vm=require('vm'),assert=require('assert');
const html=fs.readFileSync('index.html','utf8');
const items={}, element=id=>items[id]||(items[id]={hidden:id==='pins',setAttribute(k,v){this[k]=v}});
const btns=['left','main','right'].map(element);
let keys;
vm.runInNewContext(html.match(/<script>([\s\S]*?)<\/script>/)[1],{document:{getElementById:element,querySelectorAll:()=>btns},addEventListener(k,cb){keys=cb}});
assert.equal(items.scene.src,'output/main.png');
for(let j of [0,1,2]){
 btns[j].onclick();assert.equal(items.scene.src,'output/'+['west','main','east'][j]+'.png');
 assert.equal(items.diagram.innerHTML.split('<polyline').length,4);assert(!items.diagram.innerHTML.includes('NaN'));
 assert.equal(items.pins.innerHTML.split('class="pin"').length,4);
}
keys({key:'ArrowLeft'});assert.equal(items.scene.src,'output/main.png');
items.show.onclick();assert(!items.pins.hidden);items.show.onclick();assert(items.pins.hidden);
console.log('UI logic OK');
