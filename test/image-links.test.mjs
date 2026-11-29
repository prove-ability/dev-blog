import test from 'node:test';
import assert from 'node:assert/strict';
import imageLinks from '../scripts/rehype-image-links.mjs';
const img=(src='/images/test.svg',alt='설명')=>({type:'element',tagName:'img',properties:{src,alt}});
test('local informative images get native original links without losing alt',()=>{
 const image=img();const tree={children:[{type:'element',tagName:'p',children:[image]}]};
 imageLinks()(tree);const link=tree.children[0].children[0];
 assert.equal(link.tagName,'a');assert.equal(link.properties.href,'/images/test.svg');assert.equal(link.properties.target,'_blank');
 assert.ok(link.properties.className.includes('image-diagram'));assert.equal(link.children[0],image);
 assert.match(link.children[1].children[0].value,/새 탭/);
 imageLinks()(tree);assert.equal(link.children[0],image);
});
test('existing links, decorative and external images retain authored behavior',()=>{
 const linked={type:'element',tagName:'a',properties:{href:'/destination'},children:[img()]};
 const decorative=img('/images/decorative.png','');const external=img('https://example.com/image.png');
 const tree={children:[linked,decorative,external]};imageLinks()(tree);
 assert.equal(linked.children[0].tagName,'img');assert.equal(tree.children[1],decorative);assert.equal(tree.children[2],external);
});
