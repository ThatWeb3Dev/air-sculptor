// POST /api/ask {kind:'read'|'solve', image?:base64 PNG, text?:string} -> JSON
// Needs two environment variables: ANTHROPIC_API_KEY and ACCESS_CODE.
import {createHash,timingSafeEqual} from 'node:crypto';
import {READ,SOLVE} from '../prompts.js';

const hash=s=>createHash('sha256').update(String(s)).digest();
const dec=s=>{try{return decodeURIComponent(s)}catch{return ''}};

export function parse(t){
  const a=t.indexOf('{'),b=t.lastIndexOf('}');
  if(a<0||b<a)throw Error('no json');
  return JSON.parse(t.slice(a,b+1));
}

export default async function handler(req,res){
  const say=(status,body)=>{res.setHeader('Cache-Control','no-store');res.status(status).json(body)};
  const {ANTHROPIC_API_KEY:key,ACCESS_CODE:code,CLAUDE_MODEL}=process.env;
  if(req.method==='GET')return say(200,{ready:!!(key&&code)});
  if(req.method!=='POST')return say(405,{error:'method'});
  if(!key||!code)return say(503,{error:'not_set_up'}); // never run open to everyone
  if(!timingSafeEqual(hash(dec(req.headers['x-access-code']||'')),hash(code)))return say(401,{error:'bad_code'});
  let b;try{b=req.body||{}}catch{return say(400,{error:'invalid'})}
  const {kind,image,text}=b;
  const okImg=typeof image==='string'&&image.length<4e6&&/^[A-Za-z0-9+/=]+$/.test(image),okTxt=typeof text==='string'&&text.trim()&&text.length<=4000;
  if(!['read','solve'].includes(kind)||(!okImg&&!okTxt))return say(400,{error:'invalid'});
  const content=[];
  if(okImg)content.push({type:'image',source:{type:'base64',media_type:'image/png',data:image}});
  content.push({type:'text',text:(kind==='read'?READ:SOLVE)+(okImg?'':'\n\nWhat the student wrote:\n'+text)});
  try{
    const r=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'content-type':'application/json','x-api-key':key,'anthropic-version':'2023-06-01'},body:JSON.stringify({model:CLAUDE_MODEL||'claude-sonnet-5-6',max_tokens:12000,messages:[{role:'user',content}]})});
    if(!r.ok){console.error('Claude API',r.status,(await r.text()).slice(0,300));return say(502,{error:r.status===429?'rate_limited':[401,403].includes(r.status)?'not_set_up':'upstream'})}
    const d=await r.json();
    try{return say(200,parse((d.content||[]).filter(c=>c.type==='text').map(c=>c.text).join('')))}catch{return say(502,{error:'invalid_json'})}
  }catch(e){console.error(e);return say(502,{error:'upstream'})}
}
