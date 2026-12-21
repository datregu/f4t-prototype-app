const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const window = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../avatar.js'),'utf8'),{window,btoa,atob});
const avatar=window.PubAvatar;
const plain=value=>JSON.parse(JSON.stringify(value));
const chosen={...avatar.defaults,hair:'long',hairColor:'violet',skin:'deep',outfit:'gothic-dress',
  shirt:'striped',shirtColor:'cyan',shoes:'neon',glasses:'thick',facialHair:'goatee'};

assert.equal(avatar.options.hair.length,3);
assert.equal(avatar.options.shirt.length,3);
assert.equal(avatar.options.skin.length,6);
assert.equal(avatar.options.shoes.length,3);
assert.deepEqual(plain(avatar.validate(chosen)),chosen);
for(const [field,options] of Object.entries(avatar.options)){
  for(const option of options)assert(avatar.validate({...avatar.defaults,[field]:option.id}),field);
  assert.equal(avatar.validate({...avatar.defaults,[field]:'<script>invalid</script>'}),null);
}
for(const invalid of [null,[],{}, {...chosen,version:2}, {...chosen,accountId:'alice'}, {...chosen,hair:1},
  JSON.parse('{"__proto__":{"polluted":true}}')])assert.equal(avatar.validate(invalid),null);

const code=avatar.encode(chosen);
assert(code.startsWith('F4TPUB1:'));
assert.deepEqual(plain(avatar.decode(code)),chosen);
assert.deepEqual(plain(avatar.decode(`  ${code}  `)),chosen);
for(const invalid of ['', 'F4TPUB2:anything', 'F4TPUB1:<img>', 'F4TPUB1:'+btoa('{"version":1}'), 'x'.repeat(2049),
  'F4TPUB1:'+btoa(JSON.stringify({...chosen,skin:'javascript:alert(1)'}))])assert.throws(()=>avatar.decode(invalid));

const records=new Map();
const storage={getItem:key=>records.get(key)??null,setItem:(key,value)=>records.set(key,value)};
assert.deepEqual(plain(avatar.load(storage).appearance),plain(avatar.defaults));
assert.equal(avatar.save(chosen,storage),true);
assert.equal(records.size,1);
assert.deepEqual(JSON.parse(records.get('f4t-pub.avatar.v1')),chosen);
assert.deepEqual(plain(avatar.load(storage).appearance),chosen);
assert.equal(avatar.save({...chosen,roomId:'private-room'},storage),false);
assert.deepEqual(JSON.parse(records.get(avatar.storageKey)),chosen,'invalid save preserves data');
for(const invalid of ['not json',JSON.stringify({...chosen,version:99}), 'x'.repeat(2049)]){
  records.set(avatar.storageKey,invalid);
  const recovered=avatar.load(storage);
  assert.deepEqual(plain(recovered.appearance),plain(avatar.defaults));
  assert(recovered.notice);
}
assert.equal(avatar.save(chosen,{setItem(){throw new Error('QuotaExceededError');}}),false);
assert(avatar.load({getItem(){throw new Error('SecurityError');}}).notice);
assert.equal({}.polluted,undefined);
console.log('OK: AC02/06/07/08/10 · catálogo, esquema, persistencia, corrupción, almacenamiento bloqueado y códigos portables.');
