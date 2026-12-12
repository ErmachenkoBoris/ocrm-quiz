'use strict';

const app = document.querySelector('#app');
const dialog = document.querySelector('#dialog');
const $ = selector => document.querySelector(selector);
let quiz, step = 0;
const icons = {
  user:'<circle cx="12" cy="7" r="4"/><path d="M4 21v-2a6 6 0 0 1 6-5h4a6 6 0 0 1 6 5v2"/>',
  closed:'<path d="M2 8q1 7 10 7t10-7M3 11l-2 2m7 2-1 3m9-3 1 3m4-7 2 2"/>',
  eye:'<path d="M2 12Q12 -4 22 12Q12 28 2 12Z"/><circle cx="12" cy="12" r="3.5"/>',
  search:'<circle cx="10.5" cy="10.5" r="8"/><path d="m17 17 5 5"/>',
  info:'<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M12 11v6m0-10v.5"/>',
  tick:'<path d="M4 12l5 5L20 6"/>',
  down:'<path d="m6 9 6 6 6-6"/>',
  close:'<path d="m5 5 14 14m0-14L5 19"/>',
  menu:'<path d="M3 6h18M3 12h18M3 18h18"/>',
  replay:'<path d="M3 11a9 9 0 1 1 2 7M3 5v6h6"/>',
  exit:'<path d="M11 3H4v18h7m-2-9h13m-5-5 5 5-5 5"/>',
  arrow:'<path d="M3 12h18m-6-6 6 6-6 6"/>',
  warn:'<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3v.45"/>'
};
function icon(name) {
  return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
}
const brand = '<div class="brand"><img src="./mark.svg" alt="">оСРМ<span>Демо</span></div>';
function paint(mode, content) {
  document.body.className = mode;
  app.innerHTML = content;
  window.scrollTo(0,0);
  $('h1')?.focus({preventScroll:true});
}
async function unlock(login,password) {
  const request = await fetch('./quiz.bin?v=2');
  if (!request.ok) throw Error();
  const data = new Uint8Array(await request.arrayBuffer());
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(login.trim().toLowerCase()+'\0'+password), 'PBKDF2',false,['deriveKey']);
  const key = await crypto.subtle.deriveKey({name:'PBKDF2',salt:data.slice(0,16),iterations:600000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['decrypt']);
  const plain = await crypto.subtle.decrypt({name:'AES-GCM',iv:data.slice(16,28)}, key, data.slice(28));
  return JSON.parse(new TextDecoder().decode(plain));
}
function loginPage() {
  quiz = undefined;
  step = 0;
  paint('auth',`${brand}
    <form class="card" autocomplete="off">
      <h1>Добро пожаловать!</h1>
      <label class="field"><input id="login" required placeholder=" " autocomplete="off" autocapitalize="off" spellcheck="false"><span>Логин</span>${icon('user')}</label>
      <div class="field"><input id="password" type="password" required placeholder=" " autocomplete="off"><label for="password">Пароль</label><button type="button" class="icon" aria-label="Показать пароль">${icon('closed')}</button></div>
      <p class="error" role="alert"></p>
      <button class="primary" type="submit" disabled>Войти</button>
    </form>
    <div class="footnote">Игровой вход · Используйте только тестовые данные</div>`);
  const form=$('form'), login=$('#login'), pass=$('#password'), toggle=$('.icon'), submit=$('.primary');
  let busy = false;
  function update(){
    submit.disabled = busy || !login.value.trim() || !pass.value;
  }
  form.oninput=()=>{ $('.error').textContent=''; update(); };
  toggle.onclick=()=>{
    const show = pass.type==='password';
    pass.type=show?'text':'password';
    toggle.innerHTML=icon(show?'eye':'closed');
    toggle.setAttribute('aria-label',show?'Скрыть пароль':'Показать пароль');
  };
  form.onsubmit=async e=>{
    e.preventDefault();
    if (busy) return;
    busy=true; update(); submit.textContent='Входим…';
    login.readOnly=pass.readOnly=true;
    try {
      quiz = await unlock(login.value,pass.value);
    } catch (error) {
      $('.error').textContent = error.name==='OperationError' ? 'Неверный логин или пароль. Попробуйте ещё раз.' : 'Не удалось открыть опрос. Обновите страницу и повторите вход.';
      login.readOnly=pass.readOnly=false;
      pass.value=''; busy=false; update(); submit.textContent='Войти'; pass.focus(); return;
    }
    form.reset();
    officePage();
  };
}
function officePage(){
  paint('auth',`${brand}<section class="card office">
    <h1 class="sr" tabindex="-1">Выберите рабочее место</h1>
    <div class="picker">
      <button class="field" id="pick" aria-expanded="false" aria-controls="option"><span>Рабочее место</span>${icon('search')}</button>
      <button id="option" hidden></button>
    </div>
    <button class="primary" disabled>Войти</button>
  </section>`);
  const pick=$('#pick'), option=$('#option'), enter=$('.primary');
  option.textContent=quiz.office;
  function expand(open){
    pick.setAttribute('aria-expanded',String(open)); option.hidden=!open;
    if (open) option.focus(); else pick.focus();
  }
  pick.onclick=()=>expand(option.hidden);
  $('.picker').onkeydown=e=>{if(e.key==='Escape') expand(false);};
  option.onclick=()=>{
    pick.querySelector('span').innerHTML='<small>Рабочее место</small>';
    pick.querySelector('span').append(quiz.office);
    expand(false); enter.disabled=false; enter.focus();
  };
  enter.onclick=workspace;
}
function popup(title,body,label='Понятно',action){
  dialog.innerHTML=`<button class="icon close" aria-label="Закрыть">${icon('close')}</button><h2 id="dialog-title"></h2><p></p><button class="primary"></button>`;
  dialog.querySelector('h2').textContent=title;
  dialog.querySelector('p').textContent=body;
  dialog.querySelector('.close').onclick=()=>dialog.close();
  const confirm=dialog.querySelector('.primary');
  confirm.textContent=label;
  confirm.onclick=()=>{ dialog.close(); action?.(); };
  dialog.showModal();
}
function workspace(){
  paint('desk',`
    <header><button class="icon menu" aria-label="Меню" aria-expanded="false">${icon('menu')}</button>${brand}
    <button id="profile"><span>Алексей<small></small></span>${icon('user')}</button></header>
    <div class="shade" hidden></div>
    <aside><nav>
      <button>Обращения</button><button>Задачи</button><button>Мой офис</button><button>Моя эффективность</button>
      <details open><summary>оСРМ ${icon('down')}</summary>
        <button aria-current="page">Опрос команды</button>
        <button>История ответов</button>
      </details>
      <button>Операции</button><button>Настройки</button><button>Тест операций</button>
      <button>Мониторинг</button><button>Регламент</button><button>Справочники</button><button>Операционные отчёты</button>
    </nav><button id="exit">${icon('exit')}Выйти</button></aside>
    <section class="content"><h1>Опрос команды оСРМ</h1><div id="quiz"></div></section>`);
  $('#profile small').textContent=quiz.office.split(' / ').pop();
  const exit=()=>popup('Выйти из системы?','При следующем входе опрос начнётся заново.','Выйти',loginPage);
  $('#profile').onclick=()=>popup('Алексей',quiz.office,'Выйти',loginPage);
  $('#exit').onclick=exit;
  function menu(open){
    $('aside').classList.toggle('open',open);
    $('.shade').hidden=!open;
    $('.menu').setAttribute('aria-expanded',String(open));
  }
  $('.menu').onclick=()=>menu(!$('aside').classList.contains('open'));
  $('.shade').onclick=()=>menu(false);
  $('aside').onkeydown=e=>{if(e.key==='Escape'){menu(false);$('.menu').focus();}};
  const sections={
    'Обращения':'Коллеги просят тебя пройти опрос. Срочность — высокая!',
    'Задачи':'Пройти опрос команды оСРМ. Срок — сегодня.',
    'Мой офис':quiz.office,
    'Моя эффективность':()=>`Верных ответов — ${step} из ${quiz.questions.length}.`,
    'История ответов':()=>quiz.questions.slice(0,step).map((q,i)=>`${i+1}. ${q.options[q.correct]}`).join('\n') || 'Пока нет верных ответов.',
    'Операции':'Доступна одна операция — пройти опрос команды.',
    'Настройки':'Попыток сколько угодно. Таймер выключен.',
    'Тест операций':'Кнопки работают. Проверено вручную!',
    'Мониторинг':'Все системы работают. Команда ждёт твоих ответов.',
    'Регламент':'Выбирай по одному ответу. Если ошибёшься, попробуй ещё раз.',
    'Справочники':'Фронты, бэки, тестеры — одна команда.',
    'Операционные отчёты':'Отчёт будет готов после последнего вопроса.'
  };
  for (const button of document.querySelectorAll('nav button')) button.onclick=()=>{
    menu(false);
    const name=button.textContent, info=sections[name];
    if (info) popup(name, typeof info==='function'?info():info);
    else $('#quiz h2').focus();
  };
  question();
}
function question(){
  const q=quiz.questions[step], total=quiz.questions.length;
  $('#quiz').innerHTML=`
    <ol class="steps">${quiz.questions.map((_,i)=>`<li class="${i===step?'now':i<step?'done':''}">${i<step?icon('tick'):''}Вопрос ${i+1}</li>`).join('')}</ol>
    <div class="panel">
      <div class="counter"><b>Вопрос ${step+1} из ${total}</b><button id="reset">${icon('replay')}Начать заново</button></div>
      <div class="info">${icon('info')}Выберите один вариант ответа</div>
      <h2 tabindex="-1"></h2>
      <div class="answers"></div>
      <p class="feedback" role="alert"></p>
    </div>`;
  $('h2').textContent=q.text;
  $('h2').focus({preventScroll:true});
  $('#reset').onclick=()=>popup('Начать заново?','Все ответы будут сброшены.','Начать заново',()=>{ step=0; question(); });
  q.options.forEach((value,i)=>{
    const choice=document.createElement('button');
    choice.className='answer'; choice.textContent=value;
    choice.onclick=()=>{
      if(i===q.correct){
        step++; reward(q); return;
      }
      $('.answer.wrong')?.classList.remove('wrong');
      choice.classList.add('wrong');
      $('.feedback').innerHTML=icon('warn');
      $('.feedback').append(q.error);
    };
    $('.answers').append(choice);
  });
  window.scrollTo(0,0);
}
function reward(q){
  const last=step===quiz.questions.length;
  $('#quiz').innerHTML=`<div class="reward">
    <h2 tabindex="-1">${icon('tick')}Верный ответ! Ай молодец!</h2>
    <img alt="">
    <button class="primary">${last?'Посмотреть результат':'Далее'}${icon('arrow')}</button>
  </div>`;
  const img=$('.reward img');
  img.alt=q.caption; img.src=quiz.photos[q.photo];
  $('.reward button').onclick=last?finale:question;
  $('h2').focus({preventScroll:true});
  window.scrollTo(0,0);
}
const layout = [
  [[5,2],[1],[4],[7,2],[13,2],[2],[11],[17,2]],
  [[6],[16,2],[3],[8],[14],[12,2],[10],[15],[9,2]]
];
const focus = {1:34,2:37,3:52,4:46,5:48,6:32,7:28,8:15,9:39,10:22,11:28,12:20,13:25,14:32,15:15,16:30,17:54};
const albumSrc=n=>quiz.photos['team'+String(n).padStart(2,'0')];
function showPhoto(number){
  dialog.className='viewer';
  dialog.innerHTML=`<img alt=""><div class="controls">
    <button class="icon previous" aria-label="Предыдущая">${icon('arrow')}</button>
    <span id="dialog-title" aria-live="polite"></span>
    <button class="icon next" aria-label="Следующая">${icon('arrow')}</button>
    <button class="icon dismiss" aria-label="Закрыть">${icon('close')}</button>
  </div>`;
  const order=layout.flat().map(([n])=>n);
  let current=order.indexOf(number);
  const draw=delta=>{
    current=(current+delta+order.length)%order.length;
    dialog.querySelector('img').src=albumSrc(order[current]);
    $('#dialog-title').textContent=(current+1)+' / '+order.length;
  };
  draw(0);
  $('.previous').onclick=()=>draw(-1);
  $('.next').onclick=()=>draw(1);
  $('.dismiss').onclick=()=>dialog.close();
  dialog.onclick=e=>{ if (e.target===dialog) dialog.close(); };
  dialog.onkeydown=e=>{
    if (e.key==='ArrowRight') draw(1);
    if (e.key==='ArrowLeft') draw(-1);
  };
  let start;
  dialog.ontouchstart=e=>{ start=e.touches[0].clientX; };
  dialog.ontouchend=e=>{
    const distance=e.changedTouches[0].clientX-start;
    if (Math.abs(distance)>55) draw(distance<0?1:-1);
  };
  dialog.onclose=()=>{
    dialog.className='';
    dialog.onclick=dialog.onkeydown=dialog.ontouchstart=dialog.ontouchend=dialog.onclose=null;
    dialog.replaceChildren();
  };
  dialog.showModal();
}
function mountAlbum(){
  const tilts=[-3,4,-5,2,-2,4,3,-4,4,-2,-4,3,-3,3,-2,-4,2];
  document.querySelectorAll('.album').forEach((group,i)=>{
    for (const [number,span=1] of layout[i]){
      const button=document.createElement('button');
      button.style.setProperty('--tilt',tilts[number-1]+'deg');
      button.style.gridColumn='span '+span;
      button.setAttribute('aria-label','Открыть фото '+number);
      const photo=document.createElement('img');
      photo.src=albumSrc(number); photo.alt='';
      photo.style.objectPosition='50% '+focus[number]+'%';
      button.append(photo);
      button.onclick=()=>showPhoto(number);
      group.append(button);
    }
  });
}
function finale(){
  paint('party',`
    <div class="album"></div>
    <section class="wish">
      <div class="success">${icon('tick')}Тест пройден!</div>
      <h1 tabindex="-1">Лёша, с днём<br>рождения!</h1>
      <div class="greeting"></div>
      <div class="signature">Твоя команда оСРМ <span>♥</span></div>
      <button id="again">${icon('replay')}Пройти ещё раз</button>
    </section>
    <div class="album"></div>
    <div class="confetti" aria-hidden="true"></div>`);
  for (const line of quiz.greeting){
    const p=document.createElement('p'); p.textContent=line; $('.greeting').append(p);
  }
  mountAlbum();
  for(let i=0;i<100;i++){
    const bit=document.createElement('i');
    bit.style.cssText=`left:${Math.random()*100}%;animation-delay:${Math.random()*2.5}s;animation-duration:${3+Math.random()*3}s;--drift:${Math.random()*210-105}px`;
    $('.confetti').append(bit);
  }
  $('#again').onclick=()=>{ step=0; workspace(); };
}
loginPage();
