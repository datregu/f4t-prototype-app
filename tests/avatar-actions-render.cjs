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
   function pixels(direction,waving,reducedMotion=false){
    const c=document.createElement('canvas');c.width=110;c.height=110;
    PubAvatar.draw(c.getContext('2d'),{x:50,y:95,direction,appearance:{...PubAvatar.defaults,hair:'long'},actions:{waving,dancing:false},reducedMotion},1000);
    return c.getContext('2d').getImageData(0,0,110,110).data;
   }
   const checks=['down','up','left','right'].map(direction=>{
    const still=pixels(direction,false),wave=pixels(direction,true),reduced=pixels(direction,true,true);
    let changed=0;for(let y=20;y<80;y++)for(let x=70;x<105;x++){const i=(y*110+x)*4;if(wave[i+3]&&wave[i+3]!==still[i+3])changed++;}
    return {direction,changed,reducedEqual:still.every((n,i)=>n===reduced[i])};
   });
   const c=document.createElement('canvas');c.width=800;c.height=570;const ctx=c.getContext('2d');ctx.fillStyle='#160f20';ctx.fillRect(0,0,c.width,c.height);
   for(let row=0;row<3;row++)for(let col=0;col<4;col++){
    const avatar={x:0,y:0,direction:['down','up','left','right'][col],walking:false,seat:row===1?{type:'sofa'}:null,actions:{waving:row<2,dancing:row===2,away:true},appearance:{...PubAvatar.defaults,outfit:row===2?'gothic-dress':'tshirt',hair:['short','long','mohawk','long'][col],glasses:'square',facialHair:'beard'}};
    ctx.save();ctx.translate(col*200+100,row*190+155);ctx.scale(1.7,1.7);PubAvatar.draw(ctx,avatar,1000);ctx.restore();
    ctx.fillStyle='#f3c6df';ctx.font='12px sans-serif';ctx.fillText(['Saludo','Saludo sentado','Baile'][row]+' · '+avatar.direction,col*200+15,row*190+180);
   }
   const actor={x:45,y:90,actions:{dancing:true},reducedMotion:true};
   return {checks,staticMotion:PubAvatar.motion(actor,1000),atlas:c.toDataURL().split(',')[1]};
  });
  for(const item of result.checks){assert(item.changed>5,`hand visible beside hair: ${item.direction}`);assert(item.reducedEqual,`static reduced motion: ${item.direction}`);}
  assert.deepEqual(result.staticMotion,{x:0,y:0});
  await fs.writeFile('/tmp/f4t-actions-catalog.png',Buffer.from(result.atlas,'base64'));
  console.log('OK: saludo visible fuera del pelo en 4 direcciones, postura sentada, baile y movimiento reducido sin oscilación.');
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
