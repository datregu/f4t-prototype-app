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
    glasses: [{id:'none',label:'Sin gafas'},{id:'square',label:'Rectangulares'},{id:'round',label:'Redondas'}],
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

  function draw(ctx, avatar, time = 0) {
    const look = avatar.appearance || defaults;
    const skin = options.skin.find(option => option.id === look.skin) || options.skin[1];
    const hair = options.hairColor.find(option => option.id === look.hairColor) || options.hairColor[1];
    const shirt = options.shirtColor.find(option => option.id === look.shirtColor) || options.shirtColor[0];
    const shoe = options.shoes.find(option => option.id === look.shoes) || options.shoes[0];
    const seated=Boolean(avatar.seat);
    const dancing=Boolean(avatar.actions?.dancing&&!seated&&!avatar.walking&&!avatar.reducedMotion);
    const waving=Boolean(avatar.actions?.waving&&!avatar.reducedMotion);
    const stride = dancing?Math.sin(time/110):avatar.walking && !seated ? Math.sin(avatar.step || 0) : 0;
    const bounce = seated ? 0 : avatar.walking ? Math.abs(stride) * 2 : Math.sin(time / 650) * 0.6;
    const foot = Math.round(stride * 4);
    const back = avatar.direction === 'up';
    const offset = avatar.direction === 'left' ? -3 : avatar.direction === 'right' ? 3 : 0;
    const gothic = look.outfit === 'gothic-dress';
    const rect = (x,y,w,h,color) => {ctx.fillStyle=color;ctx.fillRect(x,y,w,h);};

    ctx.save();
    ctx.fillStyle = '#08051090';
    if (!seated) {ctx.beginPath();ctx.ellipse(avatar.x,avatar.y+2,17,6,0,0,Math.PI*2);ctx.fill();}
    const offsetMotion=motion(avatar,time);
    ctx.translate(Math.round(avatar.x+offsetMotion.x),Math.round(avatar.y-bounce+offsetMotion.y));
    if (look.hair === 'long') {
      rect(-15,-65,30,39,hair.shade);rect(-12,-63,24,39,hair.color);
      rect(-15,-32,7,9,hair.shade);rect(8,-32,7,9,hair.shade);
    }
    // Legs and independently animated sneakers.
    if(seated){
      rect(-13,-17,26,8,gothic?'#302637':'#3f4b51');
      rect(-13,-10,8,12,gothic?'#302637':'#3f4b51');rect(5,-10,8,12,gothic?'#302637':'#3f4b51');
    }else{
      rect(-10,-16,8,14+foot,gothic?'#302637':'#3f4b51');
      rect(2,-16,8,14-foot,gothic?'#302637':'#3f4b51');
    }
    for (const [x,y] of (seated?[[-15,0],[4,0]]:[[-12,-5+foot],[2,-5-foot]])) {
      rect(x,y,11,6,shoe.color);rect(x,y+4,11,2,look.shoes==='black'?'#9b93ab':'#c6cad1');
      rect(x+3,y+1,4,1,look.shoes==='neon'?'#e7fffb':'#ffffff88');
      if (look.shoes==='neon') rect(x,y+4,11,2,'#d58bde');
    }
    // Arms, torso, and the gothic dress with corset and lace.
    function arm(x,y,angle){
      ctx.save();ctx.translate(x,y);ctx.rotate(angle);
      rect(0,0,7,17,gothic?'#302333':shirt.shade);rect(0,13,7,7,skin.color);ctx.restore();
    }
    arm(-16,-33-foot/2,dancing?0.65+Math.sin(time/160)*0.45:0);
    if(!waving)arm(9,-33+foot/2,dancing?-0.65-Math.sin(time/160)*0.45:0);
    if (gothic) {
      rect(-10,-36,20,20,'#211b2c');rect(-7,-33,14,17,'#51334e');
      rect(-1,-33,2,16,'#b3779d');
      for (let y=-30;y<-17;y+=5) {rect(-4,y,3,2,'#d5a5bf');rect(1,y,3,2,'#d5a5bf');}
      rect(-12,-18,24,8,'#292032');rect(-15,-11,30,7,'#34253c');
      if(seated){rect(-16,-17,32,5,'#51334e');rect(-14,-12,28,2,'#b3779d');}
      rect(-17,-6,34,4,'#211b2c');
      for (let x=-14;x<15;x+=5) rect(x,-5,2,2,'#bda4c9');
      rect(-12,-20-foot/2,3,3,'#bda4c9');rect(10,-20+foot/2,3,3,'#bda4c9');
    } else {
      rect(-10,-36,20,25,shirt.color);rect(-7,-33,3,19,shirt.light);
      if (look.shirt==='striped') for (let y=-30;y<-12;y+=6) rect(-9,y,18,2,shirt.shade);
      if (look.shirt==='neon') {
        rect(-5,-30,10,12,shirt.shade);rect(-3,-28,6,2,'#8de6dc');
        rect(-1,-26,2,7,'#8de6dc');rect(-4,-21,8,2,'#ed9cc8');
      }
    }
    rect(-4,-40,8,8,skin.color);
    rect(-12,-61,24,23,skin.color);rect(-15,-54,4,10,skin.color);rect(11,-54,4,10,skin.color);
    rect(-10,-59,3,15,skin.light);rect(8,-50,4,10,skin.shade);
    if (look.hair==='mohawk') {
      rect(-4,-74,9,21,hair.shade);rect(-3,-74,6,17,hair.color);rect(-2,-74,2,10,hair.light);
      rect(-12,-60,3,6,hair.shade);rect(9,-60,3,6,hair.shade);
    } else {
      rect(-12,-66,24,10,hair.color);rect(-6,-69,15,5,hair.color);
      rect(-15,-61,7,15,hair.shade);rect(8,-61,7,11,hair.color);
      rect(-8,-65,13,2,hair.light);
      if (look.hair==='long') {rect(-15,-55,5,28,hair.color);rect(10,-55,5,28,hair.shade);}
    }
    if (back) {
      if (look.hair==='mohawk') {rect(-4,-63,9,18,hair.shade);rect(-2,-62,4,15,hair.color);}
      else {rect(-11,-59,22,18,hair.color);rect(6,-59,5,18,hair.shade);}
      if (look.hair==='long') {rect(-13,-44,26,19,hair.color);rect(-8,-42,3,15,hair.light);rect(8,-43,5,19,hair.shade);}
    } else {
      rect(-6+offset,-52,3,4,'#27202c');rect(4+offset,-52,3,4,'#27202c');
      rect(-2+offset,-43,5,2,skin.shade);
      if (look.facialHair==='beard') {
        rect(-9+offset,-45,18,6,hair.shade);rect(-6+offset,-39,12,3,hair.color);
        rect(-3+offset,-43,6,2,skin.color);
      } else if (look.facialHair==='goatee') {
        rect(-4+offset,-45,8,2,hair.shade);rect(-2+offset,-41,5,6,hair.color);
      }
      if (look.glasses!=='none') {
        const color = look.glasses==='round'?'#dbb8dd':'#84d8e2';
        for (const x of [-10+offset,3+offset]) {
          if (look.glasses==='square') {
            rect(x,-55,9,1,color);rect(x,-49,9,1,color);rect(x,-54,1,5,color);rect(x+8,-54,1,5,color);
          } else {
            rect(x+2,-56,5,1,color);rect(x+2,-48,5,1,color);rect(x,-54,1,5,color);rect(x+8,-54,1,5,color);
            rect(x+1,-55,1,1,color);rect(x+7,-55,1,1,color);rect(x+1,-49,1,1,color);rect(x+7,-49,1,1,color);
          }
        }
        rect(-1+offset,-53,4,1,color);
      }
    }
    // The raised hand is in front of hair, so the greeting stays visible from every side.
    if(waving)arm(10,-34,-2.1+Math.sin(time/90)*0.25);
    ctx.restore();
  }

  window.PubAvatar = Object.freeze({options,defaults,storageKey,validate,encode,decode,load,save,draw,motion});
})();
