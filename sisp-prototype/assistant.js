import {answerQuestion} from './assistant-answers.js';
const button=document.querySelector('#assistantToggle'),panel=document.querySelector('#sispAssistant'),input=document.querySelector('#assistantInput'),messages=document.querySelector('#assistantMessages');let loading=false,renderer;
function append(text,role='assistant'){const p=document.createElement('p');p.className='chat-message '+role;p.textContent=(role==='user'?'คุณ: ':'SISP: ')+text;messages.append(p);while(messages.children.length>40)messages.firstChild.remove();messages.scrollTop=messages.scrollHeight;}
async function open(){panel.hidden=false;button.setAttribute('aria-expanded','true');input.focus();if(!loading){loading=true;try{const {mountMascot}=await import('./mascot-view.js');renderer=await mountMascot(document.querySelector('#mascotStage'),()=>!panel.hidden);}catch{document.querySelector('.mascot-loading').textContent='แสดงโมเดลไม่ได้ · ช่องตอบคำถามยังใช้งานได้';}}}
function close(){panel.hidden=true;button.setAttribute('aria-expanded','false');button.focus();}
button.onclick=()=>panel.hidden?open():close();document.querySelector('#assistantClose').onclick=close;panel.addEventListener('keydown',e=>{if(e.key==='Escape')close();});
function ask(q){if(!q.trim())return;append(q,'user');const context={news:[...document.querySelectorAll('#newsGrid .card-body h3')].map(e=>e.textContent),alerts:[...document.querySelectorAll('#hazardList h4')].map(e=>e.textContent)};append(answerQuestion(q,context));input.value='';}
document.querySelector('#assistantForm').onsubmit=e=>{e.preventDefault();ask(input.value);};document.querySelectorAll('[data-ask]').forEach(b=>b.onclick=()=>ask(b.dataset.ask));
append('สวัสดีครับ ผมเป็นมาสคอต SISP ช่วยตอบคำถามเบื้องต้นเกี่ยวกับสถาบันและการใช้เว็บไซต์ได้ครับ');
document.querySelectorAll('[data-social]').forEach(b=>b.onclick=()=>{document.querySelector('#socialStatus').textContent=b.dataset.social+' · ยังไม่ได้เปิดช่องทาง ติดตามได้เร็ว ๆ นี้';});
