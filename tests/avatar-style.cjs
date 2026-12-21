const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs/promises');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||'/usr/bin/chromium',headless:true});
 try{
  const page=await browser.newPage();
  await page.addScriptTag({content:await fs.readFile(path.join(__dirname,'../avatar.js'),'utf8')});
  const result=await page.evaluate(()=>{
   const design=PubAvatar;
   function render(look=design.defaults,extra={}){
    const c=document.createElement('canvas');c.width=120;c.height=120;
    const actor={x:60,y:100,direction:'down',walking:false,appearance:look,...extra};
    const before=JSON.stringify(actor);design.draw(c.getContext('2d'),actor,1000);
    if(before!==JSON.stringify(actor))throw Error('renderer mutated avatar');
    return c;
   }
   const base=render(),ctx=base.getContext('2d'),pixels=ctx.getImageData(0,0,120,120).data;
   const softEdges=[...pixels].filter((n,i)=>i%4===3&&n>0&&n<255).length;
   function span(y){let first=120,last=0;for(let x=0;x<120;x++)if(pixels[(y*120+x)*4+3]>100){first=Math.min(first,x);last=Math.max(last,x);}return last-first;}
   const distinct={};
   for(const [field,items] of Object.entries(design.options))distinct[field]=new Set(items.map(item=>render({...design.defaults,[field]:item.id}).toDataURL())).size===items.length;
   const directions=new Set(['down','up','left','right'].map(direction=>render(design.defaults,{direction}).toDataURL())).size;
   const poses=new Set([{}, {walking:true,step:1},{seat:{type:'sofa'}},{actions:{waving:true}},{actions:{dancing:true}}].map(pose=>render(design.defaults,pose).toDataURL())).size;
   const chosen={...design.defaults,hair:'long',hairColor:'violet',skin:'deep',outfit:'gothic-dress',shirt:'striped',shirtColor:'cyan',shoes:'neon',glasses:'thick',facialHair:'goatee'};
   const records=new Map([[design.storageKey,JSON.stringify(chosen)]]);
   const storage={getItem:key=>records.get(key)??null,setItem(){throw Error('migration must not write');}};
   const loaded=design.load(storage).appearance,code=design.encode(chosen),decoded=design.decode(code);
   const persistence=JSON.stringify(loaded)===JSON.stringify(chosen)&&JSON.stringify(decoded)===JSON.stringify(chosen)&&records.size===1;
   const atlas=document.createElement('canvas');atlas.width=1200;atlas.height=875;const g=atlas.getContext('2d');g.fillStyle='#160f20';g.fillRect(0,0,atlas.width,atlas.height);
   const samples=[];
   for(const field of ['hair','shirt','shirtColor','skin','hairColor','outfit','shoes','glasses','facialHair'])for(const item of design.options[field])samples.push({label:`${field} · ${item.label}`,look:{...design.defaults,[field]:item.id}});
   for(let i=0;i<samples.length;i++){
    const col=i%8,row=Math.floor(i/8),sample=samples[i];g.save();g.translate(col*150+75,row*175+140);g.scale(1.6,1.6);design.draw(g,{x:0,y:0,direction:'down',appearance:sample.look},1000);g.restore();
    g.fillStyle='#f0d7e8';g.font='10px sans-serif';g.textAlign='center';g.fillText(sample.label,col*150+75,row*175+161);
   }
   const sheet=document.createElement('canvas');sheet.width=1000;sheet.height=840;const s=sheet.getContext('2d');s.fillStyle='#160f20';s.fillRect(0,0,sheet.width,sheet.height);
   const states=[{label:'De pie'},{label:'Caminando',walking:true,step:1},{label:'Sentado',seat:{type:'sofa'}},{label:'Saludando sentado',seat:{type:'stool'},actions:{waving:true}},{label:'Bailando',actions:{dancing:true}}];
   for(let row=0;row<states.length;row++)for(let col=0;col<4;col++){
    const direction=['down','up','left','right'][col],state=states[row];s.save();s.translate(col*250+125,row*168+135);s.scale(1.6,1.6);design.draw(s,{x:0,y:0,direction,appearance:row%2?chosen:design.defaults,...state},1000);s.restore();
    s.fillStyle='#f0d7e8';s.font='12px sans-serif';s.textAlign='center';s.fillText(state.label+' · '+direction,col*250+125,row*168+157);
   }
   return {softEdges,head:span(48),body:span(78),distinct,directions,poses,persistence,atlas:atlas.toDataURL().split(',')[1],sheet:sheet.toDataURL().split(',')[1]};
  });
  assert(result.softEdges>50,'curved edges are antialiased');assert(result.head>result.body*1.25,'head wider than torso');
  for(const [field,distinct] of Object.entries(result.distinct))assert(distinct,`every ${field} choice is visible`);
  assert.equal(result.directions,4);assert.equal(result.poses,5);assert(result.persistence,'legacy storage and portable codes work without migration writes');
  await fs.writeFile('/tmp/f4t-chibi-catalog.png',Buffer.from(result.atlas,'base64'));await fs.writeFile('/tmp/f4t-chibi-poses.png',Buffer.from(result.sheet,'base64'));
  console.log('OK: proporciones chibi, curvas suaves, todas las opciones distintas, 4 direcciones, 5 poses, datos v1 compatibles y renderer sin mutaciones.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
