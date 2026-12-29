import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalize, retrieve, selectModel, makeMessages } from '../site/assets/js/assistant-core.mjs';
import { readFileSync } from 'node:fs';
const emulators=JSON.parse(readFileSync(new URL('../data/emulators.json',import.meta.url))).emulators.map(e=>({...e,url:`https://github.com/${e.repo}`}));
const games=JSON.parse(readFileSync(new URL('../data/games.json',import.meta.url))).games;
const reports=JSON.parse(readFileSync(new URL('../data/compatibility.json',import.meta.url))).reports;
const data={emulators,games,reports,generatedAt:'2026-12-28'};
test('GTA VI not mistaken for GTA V, English and Arabic',()=>{
  for(const q of ['Is GTA VI playable?','هل جي تي اي ٦ تشتغل؟']) {
    const f=retrieve(data,q);assert(f.some(d=>d.title.includes('Grand Theft Auto VI')));assert(!f.some(d=>/Grand Theft Auto V\b/.test(d.title)));assert(f.some(d=>d.text.includes('In-Game')));assert(!f.some(d=>d.text.includes('Playable (reported)')));
  }
});
test('GTA V includes source-backed SharpEmu Playable report',()=>{const f=retrieve(data,'What about GTA 5?');assert(f.some(d=>d.title.includes('SharpEmu')&&d.text.includes('Playable (reported)')));assert(f.some(d=>d.href.includes('sharpemu-site/pull/403')));});
test('platform lookup returns Android projects, not arbitrary projects',()=>{const f=retrieve(data,'PS5 emulator for Android');assert(f.length>0);assert(f.every(d=>d.text.includes('Android')));});
test('unsupported question does not produce fabricated context',()=>{assert.deepEqual(retrieve(data,'weather in Baghdad'),[]);});
test('keep model allowlist and prefer available workers',()=>{const list=[{id:'uncensored-roleplay',context_length:50000,x_horde:{workers:10,queued:0}},{id:'koboldcpp/Qwen3-8B',context_length:8192,x_horde:{workers:0,queued:0}},{id:'koboldcpp/Llama-3.2-3B-Instruct',context_length:8192,x_horde:{workers:2,queued:0}}];assert.equal(selectModel(list),'koboldcpp/Llama-3.2-3B-Instruct');assert.equal(selectModel(list.slice(0,2)),null);});
test('request tells model to cite and distinguish evidence; bounded record list',()=>{const f=retrieve(data,'GTA VI');const m=makeMessages('GTA VI',f,{generatedAt:'2026-12-28'});assert(f.length<=8);assert(m[0].content.includes('In-Game is NOT'));assert(m[1].content.includes('[S1]'));assert(!m[1].content.includes('https://github.com/user-attachments/files'));});
