(() => {
  'use strict';

  const design = window.PubAvatar;
  const initial = design.load();
  let current = initial.appearance;
  let draft = {...current};
  let direction = 'down';
  let animation = null;
  const dialog = document.querySelector('#avatar-editor');
  const preview = document.querySelector('#avatar-preview');
  const ctx = preview.getContext('2d');
  const status = document.querySelector('#avatar-status');
  const code = document.querySelector('#avatar-code');
  const walk = document.querySelector('#avatar-walk');
  const openButton = document.querySelector('#avatar-open');
  const defaultMessage = 'Tu aspecto se guarda en este navegador. Cambia las opciones y pulsa Guardar aspecto.';

  window.AvatarAppearance = Object.freeze({get current() {return current;}});

  function drawPreview(time = performance.now()) {
    ctx.clearRect(0,0,preview.width,preview.height);
    const glow = ctx.createRadialGradient(120,150,15,120,150,160);
    glow.addColorStop(0,'#493149');glow.addColorStop(1,'#130f21');
    ctx.fillStyle=glow;ctx.fillRect(0,0,preview.width,preview.height);
    ctx.fillStyle='#755471';ctx.fillRect(35,247,170,1);
    ctx.save();ctx.translate(120,236);ctx.scale(3,3);ctx.imageSmoothingEnabled=false;
    design.draw(ctx,{x:0,y:0,direction,walking:walk.checked,step:time/80,appearance:draft},time);
    ctx.restore();
  }

  function animate(time) {
    drawPreview(time);
    animation = dialog.open && walk.checked ? requestAnimationFrame(animate) : null;
  }

  function render() {
    for (const button of dialog.querySelectorAll('[data-avatar-field]')) {
      button.setAttribute('aria-pressed',String(draft[button.dataset.avatarField]===button.dataset.avatarValue));
    }
    document.querySelector('#avatar-shirt-fields').hidden = draft.outfit === 'gothic-dress';
    for (const button of dialog.querySelectorAll('[data-preview-direction]')) {
      button.setAttribute('aria-pressed',String(button.dataset.previewDirection===direction));
    }
    drawPreview();
  }

  for (const group of dialog.querySelectorAll('[data-avatar-options]')) {
    const field = group.dataset.avatarOptions;
    for (const option of design.options[field]) {
      const button = document.createElement('button');
      button.type='button';button.className='avatar-option';
      button.dataset.avatarField=field;button.dataset.avatarValue=option.id;
      button.textContent=option.label;
      button.setAttribute('aria-label',`${group.closest('fieldset').querySelector('legend').textContent}: ${option.label}`);
      if (group.classList.contains('swatches')) {
        button.style.setProperty('--swatch',option.color);
        button.classList.add('avatar-swatch');
      }
      button.addEventListener('click',()=>{
        draft={...draft,[field]:option.id};status.textContent=defaultMessage;render();
      });
      group.append(button);
    }
  }

  openButton.addEventListener('click',()=>{
    if (dialog.open) return;
    draft={...current};direction='down';walk.checked=false;code.value='';
    status.textContent=initial.notice || defaultMessage;
    dialog.showModal();render();
    dialog.querySelector('.avatar-editor-body').scrollTop=0;
    window.dispatchEvent(new CustomEvent('pub:avatar-editor-open'));
    dialog.querySelector('[data-avatar-field="hair"][aria-pressed="true"]').focus({preventScroll:true});
  });
  for (const id of ['#avatar-close','#avatar-cancel']) document.querySelector(id).addEventListener('click',()=>dialog.close('cancel'));
  dialog.addEventListener('close',()=>{
    if (animation !== null) cancelAnimationFrame(animation);
    animation=null;
    openButton.focus({preventScroll:true});
  });
  document.querySelector('#avatar-reset').addEventListener('click',()=>{
    draft={...design.defaults};status.textContent='Aspecto inicial en la vista previa. Guarda para aplicarlo.';render();
  });
  document.querySelector('#avatar-save').addEventListener('click',()=>{
    const appearance=design.validate(draft);
    if (!appearance) {status.textContent='Revisa las opciones de tu aspecto.';return;}
    current=appearance;
    const saved=design.save(current);
    window.dispatchEvent(new CustomEvent('pub:appearance-changed',{detail:current}));
    document.querySelector('#avatar-announcement').textContent=saved?'Aspecto guardado en este navegador.':'Aspecto aplicado en esta sesión; no se ha podido guardar.';
    if (saved) {initial.notice='';dialog.close('saved');}
    else {
      initial.notice='Tu navegador no permite guardar el aspecto. Expórtalo para conservarlo.';
      status.textContent='Aspecto aplicado sólo en esta sesión. No se pudo guardar en el navegador; usa Exportar para conservarlo.';
      dialog.querySelector('.avatar-transfer').open=true;
    }
  });
  for (const button of dialog.querySelectorAll('[data-preview-direction]')) button.addEventListener('click',()=>{
    direction=button.dataset.previewDirection;render();
  });
  walk.addEventListener('change',()=>{
    if (animation !== null) cancelAnimationFrame(animation);
    animation=null;
    if (walk.checked) animation=requestAnimationFrame(animate);
    else drawPreview();
  });
  document.querySelector('#avatar-export').addEventListener('click',()=>{
    code.value=design.encode(draft);status.textContent='Código generado. Puedes copiarlo e importarlo en otro dispositivo.';
  });
  document.querySelector('#avatar-copy').addEventListener('click',async()=>{
    if (!code.value.trim()) code.value=design.encode(draft);
    try {
      if (!navigator.clipboard?.writeText) throw new Error();
      await navigator.clipboard.writeText(code.value);
      status.textContent='Código copiado.';
    } catch {
      code.focus();code.select();status.textContent='Código seleccionado. Usa Copiar en tu dispositivo o pulsa Ctrl+C.';
    }
  });
  document.querySelector('#avatar-import').addEventListener('click',()=>{
    try {
      draft={...design.decode(code.value)};render();
      status.textContent='Aspecto importado en la vista previa. Guarda para aplicarlo.';
    } catch (error) {status.textContent=error.message;}
  });
})();
