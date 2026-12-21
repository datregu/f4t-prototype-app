(() => {
  'use strict';

  const options = {
    hair: [{id:'short',label:'Corto'},{id:'long',label:'Largo'},{id:'mohawk',label:'Cresta'}],
    hairColor: [
      {id:'black',label:'Negro',color:'#302536',shade:'#1d1725',light:'#59475d'},
      {id:'brown',label:'Castaño',color:'#654536',shade:'#402b28',light:'#956648'},
      {id:'blond',label:'Rubio',color:'#d8b576',shade:'#9d7c49',light:'#f1d59d'},
      {id:'copper',label:'Cobre',color:'#b76549',shade:'#773c35',light:'#e19062'},
      {id:'violet',label:'Violeta',color:'#9b6fc5',shade:'#624385',light:'#c49be6'},
      {id:'white',label:'Blanco',color:'#d7d4e5',shade:'#9492ad',light:'#f5f0ff'},
    ],
    skin: [
      {id:'porcelain',label:'Porcelana',color:'#f1d4bf',shade:'#c29280',light:'#ffe5d4'},
      {id:'peach',label:'Melocotón',color:'#e8b289',shade:'#ae7257',light:'#f7cba3'},
      {id:'sand',label:'Arena',color:'#ce9972',shade:'#965f49',light:'#e5b68b'},
      {id:'warm',label:'Canela',color:'#b17c59',shade:'#7b4e3d',light:'#cf9b73'},
      {id:'brown',label:'Castaña',color:'#8e6049',shade:'#603c31',light:'#b28161'},
      {id:'deep',label:'Ébano',color:'#664536',shade:'#442d28',light:'#92674c'},
    ],
    outfit: [{id:'tshirt',label:'Camiseta'},{id:'gothic-dress',label:'Vestido gótico'}],
    shirt: [{id:'plain',label:'Básica'},{id:'striped',label:'Rayas'},{id:'neon',label:'Neón'}],
    shirtColor: [
      {id:'rust',label:'Cobre',color:'#ce8757',shade:'#a96548',light:'#e6ab7a'},
      {id:'cyan',label:'Cian',color:'#759fb7',shade:'#4d728c',light:'#a1d6e0'},
      {id:'violet',label:'Violeta',color:'#a78eb6',shade:'#79618f',light:'#d4b8ea'},
      {id:'sage',label:'Salvia',color:'#729478',shade:'#4d6c56',light:'#a8c7a6'},
      {id:'gold',label:'Ámbar',color:'#cd9d4f',shade:'#9c7139',light:'#f1cd80'},
      {id:'rose',label:'Rosa',color:'#be8192',shade:'#955a76',light:'#ecb3ca'},
    ],
    shoes: [{id:'white',label:'Blancas',color:'#f1e6ce'},{id:'black',label:'Negras',color:'#393345'},{id:'neon',label:'Neón',color:'#75e1d4'}],
    glasses: [{id:'none',label:'Sin gafas'},{id:'square',label:'Rectangulares'},{id:'round',label:'Redondas'},{id:'thick',label:'De pasta'}],
    facialHair: [{id:'none',label:'Sin barba'},{id:'beard',label:'Barba'},{id:'goatee',label:'Perilla'}],
  };
  const defaults = Object.freeze({version:1,hair:'short',hairColor:'brown',skin:'peach',outfit:'tshirt',
    shirt:'plain',shirtColor:'rust',shoes:'white',glasses:'none',facialHair:'none'});
  const fields = Object.keys(options);
  const storageKey = 'f4t-pub.avatar.v1';
  const prefix = 'F4TPUB1:';

  function validate(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== 1) return null;
    const keys = Object.keys(value);
    if (keys.length !== fields.length + 1 || keys.some(key => key !== 'version' && !fields.includes(key))) return null;
    const result = {version:1};
    for (const field of fields) {
      if (typeof value[field] !== 'string' || !options[field].some(option => option.id === value[field])) return null;
      result[field] = value[field];
    }
    return Object.freeze(result);
  }

  function encode(value) {
    const appearance = validate(value);
    if (!appearance) throw new Error('El aspecto contiene opciones no válidas.');
    return prefix + btoa(JSON.stringify(appearance));
  }

  function decode(code) {
    if (typeof code !== 'string' || code.length > 2048 || !code.trim().startsWith(prefix)) {
      throw new Error('Pega un código de apariencia F4TPUB1 válido.');
    }
    try {
      const payload = code.trim().slice(prefix.length).replace(/\s/g, '');
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(payload)) throw new Error();
      const appearance = validate(JSON.parse(atob(payload)));
      if (!appearance) throw new Error();
      return appearance;
    } catch { throw new Error('Ese código no contiene un aspecto compatible. Tu diseño no ha cambiado.'); }
  }

  function load(storage) {
    try {
      const target = storage === undefined ? window.localStorage : storage;
      const raw = target.getItem(storageKey);
      if (raw === null) return {appearance:defaults,notice:''};
      if (raw.length > 2048) throw new Error();
      const appearance = validate(JSON.parse(raw));
      if (!appearance) throw new Error();
      return {appearance,notice:''};
    } catch {
      return {appearance:defaults,notice:'No pudimos recuperar tu aspecto guardado. Puedes crear uno nuevo o importar tu código.'};
    }
  }

  function save(value, storage) {
    const appearance = validate(value);
    if (!appearance) return false;
    try {
      const target = storage === undefined ? window.localStorage : storage;
      target.setItem(storageKey, JSON.stringify(appearance));
      return true;
    } catch { return false; }
  }

  function motion(avatar,time=0){
    const dancing=avatar.actions?.dancing&&!avatar.seat&&!avatar.walking&&!avatar.reducedMotion;
    return dancing?{x:Math.sin(time/140)*3,y:-Math.abs(Math.sin(time/160))*3}:{x:0,y:0};
  }

  // Original F4T Pub artwork. Geometry is authored here; no external sprites or fonts.
  function draw(ctx, avatar, time = 0) {
    const look = avatar.appearance || defaults;
    const find = (field,id,fallback=0) => options[field].find(item=>item.id===id) || options[field][fallback];
    const skin=find('skin',look.skin,1),hair=find('hairColor',look.hairColor,1);
    const shirt=find('shirtColor',look.shirtColor),shoe=find('shoes',look.shoes);
    const seated=Boolean(avatar.seat),back=avatar.direction==='up';
    const side=avatar.direction==='left'?-1:avatar.direction==='right'?1:0;
    const gothic=look.outfit==='gothic-dress';
    const dancing=Boolean(avatar.actions?.dancing&&!seated&&!avatar.walking&&!avatar.reducedMotion);
    const waving=Boolean(avatar.actions?.waving&&!avatar.reducedMotion);
    const stride=dancing?Math.sin(time/110):avatar.walking&&!seated?Math.sin(avatar.step||0):0;
    const bounce=seated?0:avatar.walking?Math.abs(stride)*1.5:Math.sin(time/650)*0.6;
    const offset=motion(avatar,time);
    const ink='#302334',pants='#3b4554';
    const sleeve=gothic?'#332b40':shirt.shade;

    function paint(path,fill,stroke=ink,width=.85){
      ctx.beginPath();path();
      if(fill){ctx.fillStyle=fill;ctx.fill();}
      if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
    }
    function oval(x,y,rx,ry,fill,stroke=ink,width=.85){paint(()=>ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2),fill,stroke,width);}
    function rounded(x,y,w,h,r,fill,stroke=ink,width=.85){paint(()=>ctx.roundRect(x,y,w,h,r),fill,stroke,width);}
    function line(points,color,width=1){paint(()=>{ctx.moveTo(...points[0]);for(const point of points.slice(1))ctx.lineTo(...point);},null,color,width);}
    function arm(x,y,angle){
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      rounded(-3,-1,6,10,3,sleeve);oval(0,10,3.6,4,skin.color);
      ctx.restore();
    }
    function sneaker(x,y){
      rounded(x-5.3,y-3,11.3,6,2.4,shoe.color);
      line([[x-4.3,y+1.6],[x+5,y+1.6]],look.shoes==='neon'?'#dca2f4':'#d5d9de',1.4);
      line([[x-1.6,y-1.2],[x+1.5,y-1.2]],'#ffffffb0',.85);
    }

    ctx.save();ctx.lineJoin='round';ctx.lineCap='round';
    if(!seated)oval(avatar.x,avatar.y+1.5,17,4.3,'#09071260',null);
    ctx.translate(avatar.x+offset.x,avatar.y-bounce+offset.y);

    // Rear hair: a rounded cap and, for the long cut, separated curved locks.
    if(look.hair==='long'){
      paint(()=>{ctx.moveTo(-18,-56);ctx.bezierCurveTo(-26,-48,-19,-25,-23,-17);ctx.quadraticCurveTo(-17,-9,-9,-15);ctx.quadraticCurveTo(0,-10,10,-15);ctx.quadraticCurveTo(18,-10,23,-18);ctx.bezierCurveTo(19,-30,25,-49,17,-57);ctx.closePath();},hair.shade);
      paint(()=>{ctx.moveTo(-17,-44);ctx.quadraticCurveTo(-18,-24,-17,-18);ctx.moveTo(17,-45);ctx.quadraticCurveTo(18,-25,17,-19);},null,hair.color,3);
    }
    oval(-side*1.5,-50,21,19.5,hair.shade);

    // Small articulated legs. The seated pose has outward thighs and hanging shins.
    if(seated){
      rounded(-14,-16,13,6.5,3,pants);rounded(1,-16,13,6.5,3,pants);
      rounded(-12.5,-12,6,12,2.7,pants);rounded(6.5,-12,6,12,2.7,pants);
      sneaker(-10,1);sneaker(10,1);
    }else{
      const swing=stride*2.5;
      rounded(-8,-15,6.5,12+swing,3,pants);rounded(1.5,-15,6.5,12-swing,3,pants);
      sneaker(-5,-1+swing);sneaker(5,-1-swing);
    }
    ctx.save();if(side)ctx.scale(.86,1);
    arm(-11,-25,dancing?.85+Math.sin(time/160)*.45:stride*.12);
    if(!waving)arm(11,-25,dancing?-.85-Math.sin(time/160)*.45:-stride*.12);
    rounded(-3.5,-33,7,8,2.6,skin.color);
    if(gothic){
      paint(()=>{ctx.moveTo(-8,-29);ctx.quadraticCurveTo(-14,-27,-10,-17);ctx.quadraticCurveTo(seated?-22:-14,-9,seated?-18:-14,-5);ctx.quadraticCurveTo(0,0,seated?18:14,-5);ctx.quadraticCurveTo(seated?22:14,-9,10,-17);ctx.quadraticCurveTo(14,-27,8,-29);ctx.quadraticCurveTo(0,-25,-8,-29);ctx.closePath();},'#2c2439');
      rounded(-6.5,-27,13,11,2,'#67415c');
      line([[-4,-25],[3,-22],[-3,-20],[4,-17]],'#dbabc9',.9);
      line([[-5,-25],[-3,-18]],'#ac739a',.6);
      paint(()=>{ctx.moveTo(-10,-13);ctx.quadraticCurveTo(0,-9,10,-13);},null,'#a16c98',1);
      for(let x=-10;x<=10;x+=4)oval(x,-5.7,1.1,.7,'#c4b1d5',null);
      oval(0,-27,1.5,1.1,'#c0f1e4',null);
    }else{
      paint(()=>{ctx.moveTo(-8,-29);ctx.quadraticCurveTo(-13,-28,-11,-20);ctx.lineTo(-10,-13);ctx.quadraticCurveTo(0,-10,10,-13);ctx.lineTo(11,-20);ctx.quadraticCurveTo(13,-28,8,-29);ctx.quadraticCurveTo(0,-24,-8,-29);ctx.closePath();},shirt.color);
      paint(()=>{ctx.moveTo(-8,-26);ctx.quadraticCurveTo(-10,-21,-8,-15);},null,shirt.light,1.5);
      paint(()=>{ctx.moveTo(-5,-28);ctx.quadraticCurveTo(0,-24,5,-28);},null,shirt.shade,1.2);
      if(look.shirt==='striped')for(const y of [-23,-19,-15])line([[-9,y],[9,y]],shirt.shade,1.7);
      if(look.shirt==='neon'&&!back){
        paint(()=>{ctx.moveTo(1,-25);ctx.lineTo(-3,-20);ctx.lineTo(1,-20);ctx.lineTo(-1,-15);ctx.lineTo(5,-21);ctx.lineTo(1,-21);ctx.closePath();},'#9df7df',null);
        line([[-6,-15],[-3,-15]],'#f4aed9',1.2);
      }
      if(back)line([[0,-25],[0,-14]],shirt.shade,.65);
      line([[5,-13],[8,-13]],'#9ae6d5',1);
    }
    ctx.restore();

    // Ears and face form a single soft silhouette; the centre remains the selected skin tone.
    oval(-19,-46,3.5,4.6,skin.color);oval(19,-46,3.5,4.6,skin.color);
    oval(-19,-46,1.5,2.2,skin.shade,null);oval(19,-46,1.5,2.2,skin.shade,null);
    paint(()=>{ctx.moveTo(-18,-55);ctx.bezierCurveTo(-18,-70,18,-70,18,-55);ctx.bezierCurveTo(23,-42,13,-30,0,-30);ctx.bezierCurveTo(-13,-30,-23,-42,-18,-55);ctx.closePath();},skin.color);
    paint(()=>{ctx.moveTo(-16,-51);ctx.quadraticCurveTo(-19,-42,-10,-36);},null,skin.light,1.3);
    paint(()=>{ctx.moveTo(16,-49);ctx.quadraticCurveTo(18,-39,8,-34);},null,skin.shade,1.1);

    if(back){
      paint(()=>{ctx.moveTo(-19,-55);ctx.bezierCurveTo(-20,-73,20,-72,20,-53);ctx.quadraticCurveTo(21,-40,15,-32);ctx.quadraticCurveTo(0,-29,-15,-32);ctx.quadraticCurveTo(-21,-42,-19,-55);ctx.closePath();},hair.color);
      paint(()=>{ctx.moveTo(-12,-58);ctx.quadraticCurveTo(-8,-64,0,-65);ctx.moveTo(13,-54);ctx.quadraticCurveTo(16,-43,12,-35);},null,hair.light,1.2);
      if(look.hair==='long'){
        paint(()=>{ctx.moveTo(-17,-44);ctx.quadraticCurveTo(-19,-20,-16,-15);ctx.quadraticCurveTo(0,-10,16,-15);ctx.quadraticCurveTo(19,-24,17,-44);ctx.closePath();},hair.color);
        for(const x of [-10,-3,6,12])paint(()=>{ctx.moveTo(x,-38);ctx.quadraticCurveTo(x-2,-24,x,-18);},null,hair.shade,.8);
      }
    }else{
      const eyes=side?[side*8]:[-7.5,7.5];
      for(const x of eyes){
        paint(()=>{ctx.moveTo(x-3,-54.4);ctx.quadraticCurveTo(x,-56,x+3,-54.5);},null,hair.shade,1.1);
        oval(x,-49.8,3.15,4.15,'#352e3e',null);
        oval(x+.2,-49.2,1.6,2.25,'#6f5554',null);
        oval(x-.8,-51.3,1.05,1.1,'#fff8e9',null);oval(x+.9,-48.9,.45,.45,'#fff8e9',null);
      }
      if(side){
        paint(()=>{ctx.moveTo(side*17,-49);ctx.quadraticCurveTo(side*24,-45,side*18,-43);},skin.color);
        line([[side*7,-38],[side*10,-38.7]],skin.shade,1);
      }else{
        oval(-11.5,-42.2,3.4,1.4,'#e3989350',null);oval(11.5,-42.2,3.4,1.4,'#e3989350',null);
        paint(()=>{ctx.moveTo(-2.8,-37.4);ctx.quadraticCurveTo(0,-35.6,3,-37.8);},null,'#79504f',1);
        line([[1,-44.3],[2.5,-43.5]],skin.shade,.75);
      }
      if(look.facialHair==='beard'){
        paint(()=>{ctx.moveTo(-11+side*3,-41);ctx.quadraticCurveTo(-8+side*3,-28,side*3,-29);ctx.quadraticCurveTo(10+side*3,-29,12+side*3,-41);ctx.quadraticCurveTo(5+side*3,-35,side*3,-36);ctx.quadraticCurveTo(-5+side*3,-35,-11+side*3,-41);ctx.closePath();},hair.shade,null);
        paint(()=>{ctx.moveTo(-3+side*3,-37);ctx.quadraticCurveTo(side*3,-36,3+side*3,-37);},null,skin.color,.9);
      }else if(look.facialHair==='goatee'){
        paint(()=>{ctx.moveTo(-3+side*5,-35.3);ctx.lineTo(3+side*5,-35.3);ctx.quadraticCurveTo(2+side*5,-28,side*5,-30);ctx.quadraticCurveTo(-3+side*5,-30,-3+side*5,-35.3);ctx.closePath();},hair.shade,null);
        paint(()=>{ctx.moveTo(-4+side*5,-39);ctx.quadraticCurveTo(side*5,-40.5,4+side*5,-39);},null,hair.shade,1.2);
      }
      if(look.glasses!=='none'){
        const thick=look.glasses==='thick';
        const color=thick?'#292331':look.glasses==='round'?'#dfb6df':'#8bd6de';
        for(const x of eyes){
          if(look.glasses==='round')oval(x,-49.8,5.25,5.2,'#a0def211',color,1.3);
          else rounded(x-5.4,-54.4,10.8,9.3,thick?2.6:2,'#a0def211',color,thick?2.6:1.3);
          if(thick)line([[x-4,-53.8],[x-2.8,-53.8]],'#aa9cae',.7);
        }
        if(!side)line([[-2,-50],[2,-50]],color,thick?2.3:1);
        else line([[side*13,-51],[side*18,-52]],color,thick?2.3:1.1);
      }
    }

    // Front hair is swept rather than tracing a game character's haircut.
    if(look.hair==='mohawk'){
      paint(()=>{ctx.moveTo(-4,-56);ctx.quadraticCurveTo(-8,-64,-3,-69);ctx.lineTo(0,-74);ctx.quadraticCurveTo(9,-69,5,-60);ctx.lineTo(4,-55);ctx.closePath();},hair.color);
      paint(()=>{ctx.moveTo(0,-69);ctx.quadraticCurveTo(4,-65,1,-59);},null,hair.light,1.5);
      if(!back){line([[-17,-54],[-16,-47]],hair.shade,2.8);line([[17,-54],[16,-47]],hair.shade,2.8);}
    }else if(!back){
      paint(()=>{ctx.moveTo(-20,-51);ctx.bezierCurveTo(-26,-72,19,-77,21,-55);ctx.lineTo(19,-44);ctx.lineTo(14,-51);ctx.lineTo(13,-58);ctx.quadraticCurveTo(6,-51,-1,-52);ctx.lineTo(2,-58);ctx.quadraticCurveTo(-7,-51,-15,-53);ctx.lineTo(-17,-42);ctx.quadraticCurveTo(-22,-45,-20,-51);ctx.closePath();},hair.color);
      paint(()=>{ctx.moveTo(-14,-60);ctx.quadraticCurveTo(-4,-68,9,-63);},null,hair.light,1.7);
      if(look.hair==='long'){
        paint(()=>{ctx.moveTo(-18,-52);ctx.quadraticCurveTo(-24,-34,-18,-20);ctx.quadraticCurveTo(-12,-23,-14,-30);ctx.lineTo(-14,-48);ctx.closePath();},hair.color);
        paint(()=>{ctx.moveTo(18,-51);ctx.quadraticCurveTo(25,-35,19,-19);ctx.quadraticCurveTo(14,-22,14,-30);ctx.lineTo(14,-48);ctx.closePath();},hair.color);
        line([[-18,-44],[-18,-27]],hair.light,1);line([[19,-44],[19,-27]],hair.shade,1);
      }
    }
    if(waving){
      const wave=Math.sin(time/90)*2;
      line([[12,-27],[23,-36]],ink,7);line([[12,-27],[23,-36]],sleeve,5.4);
      line([[23,-36],[26+wave,-47]],ink,6.8);line([[23,-36],[26+wave,-47]],skin.color,5.3);
      oval(26+wave,-50,3.7,4.2,skin.color);
      line([[25+wave,-52],[25+wave,-49]],skin.light,.75);
    }
    ctx.restore();
  }

  window.PubAvatar = Object.freeze({options,defaults,storageKey,validate,encode,decode,load,save,draw,motion});
})();
