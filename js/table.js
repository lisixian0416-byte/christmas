'use strict';
const dishes=[
  ['莳萝烟熏三文鱼','Dill & smoked salmon roses'],
  ['圣诞花环番茄沙拉','Caprese wreath'],
  ['雪梨蓝纹芝士沙拉','Winter pear & blue cheese'],
  ['肉豆蔻南瓜浓汤','Pumpkin soup with nutmeg'],
  ['栗子野菌浓汤','Chestnut & woodland mushroom soup'],
  ['芝士焗法式洋葱汤','French onion soup with Gruyère'],
  ['蔓越莓迷迭香烤火鸡','Cranberry & rosemary turkey'],
  ['威灵顿牛排','Christmas beef Wellington'],
  ['橙香蜜汁火腿','Honey & orange glazed ham'],
  ['松子菠菜圣诞酥皮派','Spinach & pine nut pastry tree'],
  ['奶油焗土豆','Golden potato gratin'],
  ['培根红莓抱子甘蓝','Sprouts with bacon & cranberries'],
  ['巧克力圣诞树桩蛋糕','Chocolate Yule log'],
  ['冬青圣诞布丁','Holly Christmas pudding'],
  ['莓果花环蛋白霜蛋糕','Winter berry pavlova'],
  ['姜饼人与肉桂星星','Gingerbread & cinnamon stars']
];
const courses=[
  [['冷盘','Starter'],[0,1,2]],
  [['汤品','Soup'],[3,4,5]],
  ...[1,2,3].map(n=>[['主菜 '+n,'Main '+n],[6,7,8,9]]),
  [['配菜','Side'],[10,11]],
  [['甜品','Dessert'],[12,13,14,15]]
];
const validPlan=p=>Array.isArray(p)&&p.length===7&&
  p.every((n,i)=>courses[i][1].includes(n))&&new Set(p).size===7;

// Recover compatible dishes from the original order, leaving the two new mains open.
function restoreDishes(p){
  if(!Array.isArray(p)||p.length!==7) return Array(7).fill(null);
  const reordered=[p[0],p[1],p[2],p[3]===9?9:null,null,p[3],p.slice(4).find(Number.isInteger)];
  const raw=(p[3]>=10||p[4]>=12||p[5]>=12)?reordered:p;
  return courses.map(([,options],i)=>
    options.includes(raw[i])&&raw.indexOf(raw[i])===i?raw[i]:null);
}
const dinnerPlan={picks:restoreDishes(state.get('dinner',[])),when:'',where:'',preview:false};
function dinner(guest=false) {
  const plan=guest?{
    picks:(params.get('food')||'').split('.').map(n=>/^\d{1,2}$/.test(n)?Number(n):-1),
    when:(params.get('when')||'').slice(0,40),
    where:(params.get('where')||'').slice(0,56),preview:true
  }:dinnerPlan;
  // Previously sent invitations are read-only. Keep the original dishes and
  // display their course names without silently changing a guest’s invitation.
  const earlyInvite=guest&&plan.picks.length===7&&
    [[0,1,2],[3,4,5],[6,7,8,9],[9,10,11],...[0,1,2].map(()=>[12,13,14,15])]
      .every((options,i)=>options.includes(plan.picks[i]));
  const labels=courses.map(([type])=>type);
  plan.labels=earlyInvite?[labels[0],labels[1],['主菜','Main'],labels[5],labels[6],labels[6],labels[6]]:labels;
  if(guest&&!validPlan(plan.picks)&&!earlyInvite){
    scene('banquet',head(T('邀请链接不完整','Incomplete invitation'))+
      `<a class="btn" href="#dinner">${T('制作自己的菜单','Plan your own dinner')}</a>`);
    return;
  }
  function table(){
    plan.preview=false;
    const count=plan.picks.filter(Number.isInteger).length;
    scene('banquet',head(T('我的圣诞晚宴','Christmas Dinner'),T('轻触餐盘，选一道冷盘、一碗汤、三道主菜、一道配菜和一道甜品。','Choose a starter, soup, three mains, a side and one dessert.'))+`
      <div class="table-art"><div class="place-settings">
        ${courses.map(([group],i)=>{
          const dish=plan.picks[i];
          const name=label(group);
          return `<button class="setting" data-place="${i}" aria-label="${name} · ${dish!=null?label(dishes[dish]):T('添加','Add')}">
            <span class="plate">${dish!=null?pic('dish',dish):'<b>+</b>'}</span>
            <span class="course-label">${dish!=null?label(dishes[dish]):name}</span></button>`;
        }).join('')}
      </div></div>
      <div class="actions"><span class="count">${count} / 7</span>
        ${count?`<button class="textlink" id="reset-menu">${T('重新选菜','Clear menu')}</button>`:''}
        <button id="preview-menu" class="btn">${T('查看我的圣诞菜单','View my menu')}</button>
      </div>`);
    $$('.setting').forEach((b,i)=>b.onclick=()=>choose(i));
    const reset=$('#reset-menu');
    if(reset)reset.onclick=()=>{
      plan.picks=Array(7).fill(null);
      state.put('dinner',plan.picks);
      table();
    };
    $('#preview-menu').onclick=()=>{
      const missing=plan.picks.indexOf(null);
      if(missing!==-1){choose(missing);return;}
      if(!validPlan(plan.picks))return;
      invitation();
    };
  }
  function choose(i){
    const [course,options]=courses[i];
    modal(`<h2>${T('选择','Choose ')}${label(course)}</h2>
      <div class="tasting">${options.map(k=>`<button class="course-option" data-meal="${k}" aria-pressed="${plan.picks[i]===k}" ${plan.picks.includes(k)&&plan.picks[i]!==k?'disabled':''}>
        ${pic('dish',k)}<span>${label(dishes[k])}</span>
        ${plan.picks.includes(k)?`<small>${plan.picks[i]===k?T('已选择','Selected'):label(courses[plan.picks.indexOf(k)][0])+T(' 已选',' · Taken')}</small>`:''}</button>`).join('')}</div>`);
    $$('.course-option').forEach((b,j)=>b.onclick=()=>{
      plan.picks[i]=options[j];state.put('dinner',plan.picks);
      sheet.close();sound.effect('chime');table();
    });
  }
  function invitation(){
    plan.preview=true;
    const name=T('圣诞晚宴邀请函','A Christmas Dinner');
    const welcome=T('这个圣诞，来和我一起吃顿饭吧。','Join me for Christmas dinner.');
    const url=()=>urlFor('invitation',{food:plan.picks.join('.'),when:plan.when,where:plan.where});
    scene('invitation',`
      <article class="menu-card">
        <img src="star.svg" alt="" class="star">
        <h2>${name}</h2><p>${welcome}</p>
        <ol>${plan.labels.map((type,i)=>`<li><span>${label(type)}</span><b></b><span>${label(dishes[plan.picks[i]])}</span></li>`).join('')}</ol>
        ${guest?`<p class="time-place">${escapeText(plan.when)}<br>${escapeText(plan.where)}</p>`:
          `<div class="invite-fields"><label>${T('时间','When')}<input id="invite-time" maxlength="40" placeholder="${T('如 12 月 24 日 18:30','e.g. 24 December, 6:30 pm')}"></label>
          <label>${T('地点','Where')}<input id="invite-place" maxlength="56" placeholder="${T('添加晚宴地点（可选）','Add a venue (optional)')}"></label></div>`}
        <img class="menu-town" src="art/paris-border.webp" alt="">
      </article>
      <div class="actions">
        ${guest?`<a class="outline" href="#dinner">${T('制作我的菜单','Plan my dinner')}</a>`:`<button class="outline" id="revise">${T('返回选菜','Edit dishes')}</button>`}
        <button class="outline" id="save-invite">${T('保存图片','Save image')}</button>
        <button class="btn" id="share-invite">${T('分享邀请','Share invitation')}</button>
      </div>`);
    if(!guest){
      const time=$('#invite-time'),place=$('#invite-place');
      time.value=plan.when;place.value=plan.where;
      time.oninput=()=>plan.when=time.value;
      place.oninput=()=>plan.where=place.value;
      $('#revise').onclick=table;
    }
    $('#save-invite').onclick=()=>saveInvitation(plan,name,welcome);
    $('#share-invite').onclick=()=>{
      modal(`<h2>${T('邀请亲友','Invite your guests')}</h2>
        <p>${T('拿到链接的人可查看菜单和你填写的时间、地点。','Anyone with this link can see your menu, time and venue.')}</p>
        <div class="actions">
          <button id="invite-url" class="btn">${T('复制邀请链接','Copy invitation link')}</button>
          ${navigator.share?`<button class="outline" id="native">${T('系统分享','Share…')}</button>`:''}
        </div>`);
      $('#invite-url').onclick=e=>copyLink(url(),e.currentTarget);
      if($('#native'))$('#native').onclick=async e=>{
        try{await navigator.share({title:name,text:welcome,url:url()});}
        catch(err){if(err.name!=='AbortError')copyLink(url(),$('#invite-url'));}
      };
    };
  }
  if(plan.preview&&(earlyInvite||validPlan(plan.picks)))invitation();else table();
}
// An independent print composition keeps the full invitation legible on a phone.
async function saveInvitation(plan,name,welcome){
  const c=document.createElement('canvas');c.width=1200;c.height=1600;
  const g=c.getContext('2d');
  try{
    const [town,star]=await Promise.all([imageFile('art/paris-border.webp'),imageFile('star.svg'),document.fonts.ready]);
    g.fillStyle='#fdf7e8';g.fillRect(0,0,1200,1600);
    g.lineWidth=4;g.strokeStyle='#b58b4f';g.strokeRect(45,45,1110,1510);
    g.lineWidth=1;g.strokeRect(55,55,1090,1490);
    g.drawImage(star,543,80,114,114);
    const type='Cormorant,"Songti SC","Noto Serif CJK SC",serif';
    g.textAlign='center';g.fillStyle='#182947';g.font='76px '+type;
    g.fillText(name,600,282,990);
    g.font='39px '+type;g.fillText(welcome,600,365,976);
    plan.picks.forEach((n,i)=>{
      const y=494+93*i;
      g.font='34px '+type;g.fillStyle='#924030';g.textAlign='left';
      g.fillText(label(plan.labels[i]),133,y,206);
      g.textAlign='right';g.font='46px '+type;g.fillStyle='#142544';
      g.fillText(label(dishes[n]),1067,y,721);
      g.strokeStyle='#cdac75';g.beginPath();g.moveTo(133,y+24);g.lineTo(1067,y+24);g.stroke();
    });
    g.textAlign='center';g.fillStyle='#7b2e24';g.font='42px '+type;
    g.fillText(plan.when,600,1168,944);g.fillText(plan.where,600,1233,950);
    g.drawImage(town,61,1240,1078,304);
    canvasDownload(c,'Maison-Noel-Invitation');
  } catch {toast(T('无法保存，请在网站中重试。','Could not export. Try again on the hosted site.'));}
}
