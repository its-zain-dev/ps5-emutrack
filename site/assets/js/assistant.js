import { API, retrieve, selectModel, makeMessages } from './assistant-core.mjs';
const $=s=>document.querySelector(s);
const form=$('#ai-form'), field=$('#ai-question'), send=$('#ai-send'), cancel=$('#ai-cancel'), status=$('#ai-status'), log=$('#ai-log'), clear=$('#ai-clear');
let snapshot=null, active=null, lastQuestion='', models=null, modelAt=0;
const setStatus=(s)=>{status.textContent=s;};
function bubble(role,text) {
  const el=document.createElement('article');el.className=`ai-message ${role}`;
  const heading=document.createElement('strong');heading.textContent=role==='user'?'You':'EmuTrack AI';el.append(heading);
  const body=document.createElement('p');body.dir='auto';body.textContent=text;el.append(body);log.append(el);return el;
}
function sources(el,facts) {
  if(!facts.length)return;const details=document.createElement('details');details.className='ai-sources';details.open=true;
  const heading=document.createElement('summary');heading.textContent=`Tracker evidence (${facts.length})`;details.append(heading);
  const ul=document.createElement('ul');for(const f of facts){const li=document.createElement('li'),a=document.createElement('a');a.href=f.href;a.textContent=`[${f.id}] ${f.title}`;if(f.href.startsWith('https://')){a.target='_blank';a.rel='noopener noreferrer';}const p=document.createElement('p');p.textContent=`${f.kind}: ${f.text}`;li.append(a,p);ul.append(li);}details.append(ul);el.append(details);
}
function busy(value){send.disabled=value;field.disabled=value;cancel.hidden=!value;clear.disabled=value;}
async function loadSnapshot(signal){if(snapshot)return snapshot;const r=await fetch('../data.json',{signal,cache:'no-cache'});if(!r.ok)throw new Error('Tracker data unavailable');snapshot=await r.json();return snapshot;}
async function loadModels(signal){if(models&&Date.now()-modelAt<60000)return models;const r=await fetch(`${API}/models`,{signal,credentials:'omit'});if(!r.ok)throw new Error(`Cloud model list unavailable (${r.status})`);models=(await r.json()).data||[];modelAt=Date.now();return models;}
function endText(text, model, elapsed, facts){const el=bubble('ai',text);const meta=document.createElement('p');meta.className='ai-meta';meta.textContent=model?`AI Horde · ${model} · ${elapsed}s`:'Tracker data only · No AI answer';el.append(meta);sources(el,facts);return el;}
form.addEventListener('submit',async e=>{
  e.preventDefault();if(active)return;const question=field.value.trim().slice(0,600);if(!question)return;
  if(!$('#ai-consent').checked){setStatus('Please confirm the cloud processing notice before sending.');$('#ai-consent').focus();return;}
  const prior=lastQuestion;field.value='';bubble('user',question);busy(true);const controller=new AbortController();active=controller;const timer=setTimeout(()=>controller.abort('timeout'),120000);let facts=[];let elapsed=0;
  try{
    setStatus('Searching the tracker snapshot…');const data=await loadSnapshot(controller.signal);facts=retrieve(data,question,prior);
    if(!facts.length){endText('I could not find relevant emulator or game records. Try a project name, game title, platform, or release.',null,0,[]);return;}
    lastQuestion=question;
    setStatus('Finding an available cloud model…');const model=selectModel(await loadModels(controller.signal),question);
    if(!model){endText('No supported volunteer model is online right now. These are the matching tracker records; try the AI again later.',null,0,facts);return;}
    setStatus(`Waiting for ${model.replace('koboldcpp/','')} in the free cloud queue…`);const started=performance.now();
    const r=await fetch(`${API}/chat/completions`,{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({model,messages:makeMessages(question,facts,{generatedAt:data.generatedAt,previousQuestion:prior}),max_tokens:384,temperature:0.2,stream:false}),signal:controller.signal});
    elapsed=Math.round((performance.now()-started)/100)/10;
    if(!r.ok){const retry=r.headers.get('Retry-After');throw new Error(`Cloud returned ${r.status}${retry?`; retry after ${retry} seconds`:''}`);}
    const result=await r.json();const answer=result.choices?.[0]?.message?.content;
    if(typeof answer!=='string'||!answer.trim())throw new Error('The cloud returned no usable answer');
    const truncated = result.choices?.[0]?.finish_reason === 'length';
    endText(answer.trim() + (truncated ? '\n\nThe model reached its response limit. Check the source records below.' : ''),result.model||model,elapsed,facts);
  }catch(error){
    const cancelled=controller.signal.aborted;const text=cancelled?(controller.signal.reason==='timeout'?'Free cloud request timed out.':'Stopped waiting for the cloud response.'):'Cloud AI unavailable. '+String(error.message||'Try again later.').slice(0,150);
    endText(`${text} ${facts.length?'Here are the matching tracker records.':''}`,null,elapsed,facts);
  }finally{clearTimeout(timer);active=null;busy(false);setStatus('Ready. AI answers can be wrong; check the tracker evidence.');field.focus();}
});
cancel.addEventListener('click',()=>active?.abort('cancelled'));
clear.addEventListener('click',()=>{if(active)return;log.replaceChildren();lastQuestion='';field.value='';setStatus('Ready.');field.focus();});
for(const button of document.querySelectorAll('[data-ai-prompt]'))button.addEventListener('click',()=>{field.value=button.dataset.aiPrompt;field.focus();});

send.disabled=false;setStatus("Ready. Ask a question about the tracker.");
