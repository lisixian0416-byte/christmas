'use strict';
const treeModel={pieces:[],history:[],selected:0,photo:'',images:new Map()};
const ornamentNames=[['红金球','Bauble'],['金星','Star'],['蝴蝶结','Bow'],['雪花','Snowflake'],['彩灯','Lights'],['照片','Photo']];
async function treePicture(src) {
  if(!treeModel.images.has(src)) treeModel.images.set(src, imageFile(src));
  return treeModel.images.get(src);
}
// Wide instant print, with a 99:62 exposure inside a 108:86 paper frame.
// The editor and the tree use the very same raster, including the blank margin.
const widePrint={
  width:648,height:516, insetX:27,insetY:34,
  pictureW:594,pictureH:372, displayW:162,displayH:129
};
function exposure(width,height,zoom,cx,cy){
  const w=widePrint.pictureW,h=widePrint.pictureH;
  const scale=Math.max(w/width,h/height)*zoom;
  const sw=Math.min(width,w/scale),sh=Math.min(height,h/scale);
  const x=clamp(cx-sw/2,0,width-sw),y=clamp(cy-sh/2,0,height-sh);
  return {x,y,sw,sh};
}
function ornamentContains(item,dx,dy){
  if(item.kind!==5)return Math.hypot(dx,dy)<42;
  const c=Math.cos(item.angle),s=Math.sin(item.angle);
  return Math.abs(c*dx+s*dy)<=widePrint.displayW/2&&
    Math.abs(-s*dx+c*dy)<=widePrint.displayH/2;
}
function framePhoto(img,choose){
  const frame=widePrint;
  modal(`<h2>${T('宽幅拍立得','Wide Instant Print')}</h2>
    <p>${T('拖动照片调整取景，用滑块缩放。','Drag the photo to frame it. Use the slider to zoom.')}</p>
    <canvas id="photo-crop" tabindex="0" width="${frame.width}" height="${frame.height}"
      aria-label="${T('照片预览，方向键调整取景','Photo preview. Use arrow keys to reframe.')}"></canvas>
    <div class="focus-row">
      <label for="magnification">${T('缩放','Zoom')}</label>
      <input id="magnification" type="range" min="100" max="300" value="100" step="1">
      <output for="magnification">100%</output>
    </div>
    <div class="actions">
      <button id="reset-focus" class="textlink">${T('重置取景','Reset crop')}</button>
      <button id="use-print" class="btn">${T('使用照片','Use photo')}</button>
    </div>`,'photo-sheet');
  const crop=$('#photo-crop'),slider=$('#magnification'),output=$('.focus-row output');
  const g=crop.getContext('2d',{alpha:false});
  const {width,height,insetX,insetY,pictureW,pictureH}=frame;
  let cx=img.width*.5,cy=img.height*.5,box,drag;
  // Prepare the warm white stock just once, retaining a slight paper tooth.
  const paper=g.createLinearGradient(0,0,width,height);
  paper.addColorStop(0,'#f3efe7');
  paper.addColorStop(.44,'#fffef9');
  paper.addColorStop(1,'#eee9df');
  g.fillStyle=paper;
  g.fillRect(0,0,width,height);
  const stock=g.getImageData(0,0,width,height);
  for(let i=0;i<stock.data.length;i+=4){
    const tint=(Math.random()-.5)*9;
    for(let k=0;k<3;k++)stock.data[i+k]+=tint;
  }
  g.putImageData(stock,0,0);
  g.lineWidth=2;
  g.strokeStyle='#cbc5b8';
  g.strokeRect(1,1,width-2,height-2);
  g.imageSmoothingQuality='high';
  function preview(){
    box=exposure(img.width,img.height,slider.value/100,cx,cy);
    cx=box.x+box.sw/2;
    cy=box.y+box.sh/2;
    g.fillStyle='#faf8f1';
    g.fillRect(insetX,insetY,pictureW,pictureH);
    g.drawImage(img,box.x,box.y,box.sw,box.sh,insetX,insetY,pictureW,pictureH);
    g.strokeStyle='#231e1b55';
    g.strokeRect(insetX,insetY,pictureW,pictureH);
    output.textContent=slider.value+'%';
  }
  crop.onpointerdown=e=>{
    if(e.button!==0)return;
    const bounds=crop.getBoundingClientRect();
    drag={x:e.clientX,y:e.clientY,cx,cy,
      sx:box.sw*width/(pictureW*bounds.width),sy:box.sh*height/(pictureH*bounds.height)};
    crop.setPointerCapture(e.pointerId);
  };
  crop.onpointermove=e=>{
    if(!drag)return;
    cx=drag.cx-(e.clientX-drag.x)*drag.sx;
    cy=drag.cy-(e.clientY-drag.y)*drag.sy;
    preview();
  };
  crop.onpointerup=crop.onpointercancel=()=>{drag=null;};
  crop.onkeydown=e=>{
    if(!e.key.startsWith('Arrow'))return;
    e.preventDefault();
    cx+=({ArrowLeft:1,ArrowRight:-1}[e.key]||0)*box.sw*.045;
    cy+=({ArrowUp:1,ArrowDown:-1}[e.key]||0)*box.sh*.045;
    preview();
  };
  slider.oninput=preview;
  $('#reset-focus').onclick=()=>{
    cx=img.width/2;cy=img.height/2;slider.value=100;preview();
  };
  $('#use-print').onclick=()=>{
    const print=crop.toDataURL('image/jpeg',.95);
    sheet.close();
    choose(print);
  };
  // Drop the original full-size photo as soon as its editor closes.
  sheet.addEventListener('close',()=>{
    if(sheet.contains(crop))sheet.replaceChildren();
  },{once:true});
  preview();
}

function decorate(){
  const model=treeModel;
  scene('atelier',head(T('我的圣诞树','My Christmas Tree'),T('选择饰品后轻点树枝，或把饰品拖到树上。','Choose a decoration and tap a branch, or drag it onto the tree.'))+`
    <div class="tree-viewport">
      <canvas id="pine" width="1942" height="809" tabindex="0" aria-label="${T('圣诞树，用方向键移动，回车放置','Tree. Move with arrow keys and press Enter to place.')}"></canvas>
    </div>
    <div class="tree-tools">
      <div class="ornaments">
        ${ornamentNames.map((n,i)=>`<button class="ornament" data-index="${i}" title="${label(n)}">
          ${i<4?pic('item',4+i):i===4?'<span class="bulbs"><i></i><i></i><i></i></span>':'<span class="upload"></span>'}
          <span>${label(n)}</span></button>`).join('')}
        <input type="file" accept="image/*" id="photo">
      </div>
      <div class="actions">
        <button class="textlink" id="undo">${T('撤销','Undo')}</button>
        <button class="textlink" id="clear">${T('清空','Clear')}</button>
        <button class="btn" id="keep">${T('保存图片','Save image')}</button>
      </div>
    </div>`);
  const canvas=$('#pine'),ctx=canvas.getContext('2d'),W=canvas.width,H=canvas.height;
  const viewport=$('.tree-viewport');
  const undo=$('#undo'),clear=$('#clear'),items=$$('.ornament');
  let background,artwork=[],pointer=null,cursor=null,hover=null,ghost=null,dirty=true;
  const here=life.signal;
  function toolbar(){
    items.forEach((el,i)=>el.setAttribute('aria-pressed',model.selected===i));
    undo.disabled=model.history.length===0;
    clear.disabled=!model.pieces.length;
    if(model.photo) {
      $('.upload').style.backgroundImage='url('+model.photo+')';
      $('.upload').classList.add('has-photo');
    }
  }
  const remember=()=>{
    model.history.push(model.pieces.map(p=>({...p})));
    if(model.history.length>50) model.history.shift();
  };
  const coords=e=>{
    const r=canvas.getBoundingClientRect();
    return {x:(e.clientX-r.left)/r.width,y:(e.clientY-r.top)/r.height};
  };
  function onTree(p){
    return p.y>=.055&&p.y<=.926&&Math.abs(p.x-.5)<.013+.169*p.y;
  }
  function printPosition(p){
    const visibleHalf=viewport.clientWidth/canvas.getBoundingClientRect().width/2;
    const dx=Math.max(0,visibleHalf-.048);
    return {x:clamp(p.x,.5-dx,.5+dx),y:clamp(p.y,.121,.901)};
  }
  function piece(p){
    const photo=model.selected===5;
    return {
      ...(photo?printPosition(p):p),kind:model.selected,src:photo?model.photo:'',
      angle:(Math.random()-.5)*(photo ? .235 : .38)
    };
  }
  function hit(p){
    return model.pieces.findLast(o=>ornamentContains(o,(p.x-o.x)*W,(p.y-o.y)*H));
  }
  function drawItem(item,t){
    const {kind,x,y,src,angle}=item;
    ctx.save();ctx.translate(x*W,y*H);
    ctx.shadowColor='#010914aa';ctx.shadowOffsetY=5;ctx.shadowBlur=8;
    if(kind===4){
      const width=clamp(y*W*.25,94,390);
      ctx.strokeStyle='#94712d';ctx.lineWidth=3;
      ctx.beginPath();ctx.moveTo(-width/2,-18);ctx.quadraticCurveTo(0,45,width/2,-18);ctx.stroke();
      const count=Math.max(6,Math.round(width/26));
      for(let k=0;k<=count;k++){
        const u=k/count;
        const color=['#ffcc55','#ff563f','#fff6be','#4cd8b1'][k%4];
        const r=7+1.6*Math.cos(t/285+k*6.4);
        const xx=(u-.5)*width,yy=-17+126*u*(1-u);
        ctx.fillStyle=color;ctx.shadowColor=color;ctx.shadowBlur=24;
        ctx.beginPath();ctx.arc(xx,yy,r,0,7);ctx.fill();ctx.fill();
        ctx.fillStyle='#fffce3';ctx.beginPath();ctx.arc(xx,yy,r*.56,0,7);ctx.fill();
      }
    } else if(kind===5){
      const photo=artwork[src];
      if(photo){
        ctx.rotate(angle);
        const w=widePrint.displayW,h=widePrint.displayH;
        ctx.strokeStyle='#d9b870';ctx.lineWidth=2;
        ctx.beginPath();ctx.moveTo(-4,-h/2);
        ctx.bezierCurveTo(-18,-h/2-26,18,-h/2-26,4,-h/2);ctx.stroke();
        ctx.shadowBlur=11;ctx.shadowOffsetY=8;
        ctx.drawImage(photo,-w/2,-h/2,w,h);
        const clip=ctx.createLinearGradient(-6,0,6,0);
        clip.addColorStop(0,'#8e632b');clip.addColorStop(.35,'#f6dd9d');clip.addColorStop(1,'#a7783e');
        ctx.fillStyle=clip;ctx.shadowBlur=3;ctx.shadowOffsetY=2;
        ctx.fillRect(-6,-h/2-5,12,11);
      }
    } else if(artwork[kind]){
      ctx.rotate(angle);
      const d=[78,97,99,81][kind];
      ctx.drawImage(artwork[kind],-d/2,-d/2,d,d);
    }
    ctx.restore();
  }
  function paint(t,exporting=false){
    if(!background)return;
    ctx.drawImage(background,0,0,W,H);
    for(const obj of model.pieces)drawItem(obj,t);
    if(hover&&!exporting){
      ctx.globalAlpha=.73;drawItem(hover,t);ctx.globalAlpha=1;
    }
    if(cursor&&!exporting){
      ctx.strokeStyle='#ffda8b';ctx.lineWidth=4;ctx.beginPath();
      ctx.arc(cursor.x*W,cursor.y*H,48,0,7);ctx.stroke();
    }
    dirty=false;
  }
  function place(p){
    if(!onTree(p))return toast(T('请放在圣诞树的枝叶上','Choose a branch on the tree.'));
    remember();
    model.pieces.push(piece(p));sound.effect('chime');dirty=true;toolbar();
  }
  function loadPhoto(src) {
    return treePicture(src).then(img=>{artwork[src]=img;dirty=true;});
  }
  Promise.all([treePicture(art('scene',2)),...[4,5,6,7].map(i=>treePicture(art('item',i)))]).then(([img,...set])=>{
    background=img;
    set.forEach((a,i)=>artwork[i]=a);
    dirty=true;
  });
  const sources=new Set(model.pieces.concat(...model.history).filter(o=>o.src).map(o=>o.src));
  if(model.photo)sources.add(model.photo);
  sources.forEach(loadPhoto);
  let last=0;
  loop(t=>{
    if(dirty||(!reduced.matches&&t-last>60&&model.pieces.some(p=>p.kind===4))){
      paint(t);last=t;
    }
  });
  function select(i) {
    if(i===5){$('#photo').click();return;}
    model.selected=i;toolbar();
  }
  let dragged=false;
  items.forEach((el,i)=>{
    el.onclick=e=>{
      if(dragged&&e.detail!==0){dragged=false;return;}
      select(i);
    };
    el.onpointerdown=e=>{
      dragged=false;
      if(e.button!==0||(i===5&&!model.photo))return;
      if(i===5){model.selected=i;toolbar();}else select(i);
      pointer={start:e.clientX,top:e.clientY,choice:true};
      el.setPointerCapture(e.pointerId);
    };
    el.onpointermove=e=>{
      if(!pointer?.choice||Math.hypot(e.clientX-pointer.start,e.clientY-pointer.top)<7)return;
      if(!ghost){
        ghost=el.firstElementChild.cloneNode(true);
        ghost.classList.add('float-piece');document.body.append(ghost);
      }
      ghost.style.left=e.clientX+'px';ghost.style.top=e.clientY+'px';
    };
    el.onpointerup=e=>{
      if(ghost){dragged=true;place(coords(e));ghost.remove();ghost=null;}
      pointer=null;
    };
    el.onpointercancel=()=>{ghost?.remove();ghost=null;pointer=null;};
  });
  cleanup(()=>ghost?.remove());
  $('#photo').onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    const url=URL.createObjectURL(file);
    try{
      const img=await imageFile(url);
      if(here.aborted)return;
      framePhoto(img,async print=>{
        try{
          await loadPhoto(print);
          model.photo=print;
          model.selected=5;
          if(!here.aborted){
            toolbar();
            toast(T('轻点树枝，挂上拍立得照片','Tap a branch to hang your print.'));
          }
        } catch {toast(T('照片载入失败，请重试','Could not load this print. Please try again.'));}
      });
    } catch {toast(T('这张照片无法读取，请换一张。','Please try another photo.'));}
    finally {URL.revokeObjectURL(url);e.target.value='';}
  };
  canvas.onpointerdown=e=>{
    if(e.button!==0||!background)return;
    const p=coords(e);
    cursor=null;
    const target=hit(p);
    hover=null;dirty=true;
    pointer={target,p};canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove=e=>{
    const p=coords(e);
    if(pointer?.target){
      if(!pointer.moved){remember();pointer.moved=true;}
      if(onTree(p))Object.assign(pointer.target,pointer.target.kind===5?printPosition(p):p);
    } else if(!pointer?.choice) {
      const item=hit(p);
      canvas.style.cursor=item?'grab':'crosshair';
      hover=!item&&onTree(p)?piece(p):null;
      if(hover)hover.angle=0;
    }
    dirty=true;
  };
  canvas.onpointerleave=()=>{hover=null;dirty=true;};
  canvas.onpointerup=e=>{
    if(!pointer)return;
    const p=coords(e);
    if(!pointer.target)place(p);
    else if(pointer.moved&&!onTree(p))model.pieces.splice(model.pieces.indexOf(pointer.target),1);
    pointer=null;hover=null;toolbar();dirty=true;
  };
  canvas.onpointercancel=()=>{pointer=null;hover=null;dirty=true;toolbar();};
  canvas.onkeydown=e=>{
    if(!['Enter',' ','ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();cursor??={x:.5,y:.52};
    if(e.key==='Enter'||e.key===' ')place(cursor);
    else {
      cursor.y=clamp(cursor.y+({ArrowUp:-.05,ArrowDown:.05}[e.key]||0),.06,.92);
      cursor.x=clamp(cursor.x+({ArrowLeft:-.03,ArrowRight:.03}[e.key]||0),.49-.167*cursor.y,.51+.167*cursor.y);
    }
    dirty=true;
  };
  canvas.onblur=()=>{cursor=null;dirty=true;};
  clear.onclick=()=>{remember(); model.pieces=[];dirty=true;toolbar();};
  undo.onclick=()=>{model.pieces=model.history.pop()||[];dirty=true;toolbar();};
  $('#keep').onclick=()=>{
    if(!background)return;
    paint(0,true);
    canvasDownload(canvas,'Maison-Noel-Tree');
    dirty=true;
  };
  toolbar();
}
