import {createHash} from 'node:crypto'
const DAY=86400000
export function periods(time=Date.now()){
 const d=new Date(time+7*3600000)
 const date=d.toISOString().slice(0,10)
 const monday=new Date(+d-((d.getUTCDay()+6)%7)*DAY).toISOString().slice(0,10)
 const month=date.slice(0,7)
 const next=Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+1,1)
 return [[date,Date.parse(date)+DAY],[monday,Date.parse(monday)+7*DAY],[month,next]].map(([label,end],i)=>({label,key:'sk:honor:v1:'+i+':'+label,until:end/1000-25200}))
}
export const writeScore=`
local member=ARGV[1]
if ARGV[2]=='remove' then
 for i=1,3 do redis.call('ZREM',KEYS[i],member) end
 return {}
end
if redis.call('EXISTS',KEYS[4])==0 then
 if not redis.call('SET',KEYS[5],'1','NX','EX',3) then return {-1} end
 redis.call('SET',KEYS[4],'1','EX',172800)
 for i=1,3 do
 redis.call('ZINCRBY',KEYS[i],ARGV[2],member)
 redis.call('EXPIREAT',KEYS[i],ARGV[i+2])
 end
end
local scores={}
for i=1,3 do scores[i]=tonumber(redis.call('ZSCORE',KEYS[i],member) or '0') end
return scores`
const digest=s=>createHash('sha256').update(s).digest('hex')
export async function honor(req,res){
 const send=(code,obj)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');return res.end(JSON.stringify(obj))}
 const fail=n=>send(n,{available:false})
 const env=process.env
 const prefix=env.UPSTASH_REDIS_REST_URL?.trim()&&env.UPSTASH_REDIS_REST_TOKEN?.trim()?'UPSTASH_REDIS_REST_':'KV_REST_API_'
 const url=env[prefix+'URL']?.trim(),token=env[prefix+'TOKEN']?.trim()
 if(!url?.startsWith('https://')||!token)return fail(503)
 async function redis(cmd){
 const r=await fetch(url,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(cmd),redirect:'error',signal:AbortSignal.timeout(6000)})
 if(!r.ok)throw Error()
 const data=await r.json();if(data.error||!Array.isArray(data.result))throw Error()
 return data.result
 }
 try{
 const periodsNow=periods()
 if(req.method==='GET'){
 const boards=await Promise.all(periodsNow.map(async p=>{
 const rows=await redis(['ZREVRANGE',p.key,0,19,'WITHSCORES'])
 let rank=0
 const entries=[]
 for(let i=0;i<rows.length;i+=2){
 const [,name,group]=JSON.parse(rows[i]),points=Number(rows[i+1])
 if(!i||points!==entries.at(-1).points)rank=i/2+1
 entries.push({rank,name,group,points})
 }
 return {label:p.label,entries}
 }))
 return send(200,{boards})
 }
 if(req.method!=='POST')return fail(405)
 if(!req.headers.origin||new URL(req.headers.origin).host!==req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return fail(403)
 let b
 try{b=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{return fail(400)}
 if(!b||typeof b.name!=='string'||typeof b.group!=='string'||typeof b.secret!=='string'||!/^[-a-f0-9]{36}$/.test(b.secret))return fail(400)
 const name=b.name.normalize('NFC').trim().replace(/ +/g,' '),group=b.group.normalize('NFC').trim().replace(/ +/g,' ')
 if(!/^[\p{L}][\p{L} 0-9-]{0,23}$/u.test(name)||!/^[\p{L} 0-9.-]{0,12}$/u.test(group)||(name+group).replace(/\D/g,'').length>5)return fail(400)
 const remove=b.action==='remove'
 if(!remove&&(!Number.isInteger(b.correct)||!Number.isInteger(b.total)||b.total>30||b.correct<1||b.correct>b.total||typeof b.round!=='string'||!/^[-a-f0-9]{36}$/.test(b.round)))return fail(400)
 const id=digest(b.secret),member=JSON.stringify([id,name,group])
 const result=await redis(['EVAL',writeScore,5,...periodsNow.map(p=>p.key),'sk:played:'+digest(b.round||id),'sk:cool:'+id,member,remove?'remove':String(b.correct*10),...periodsNow.map(p=>String(p.until))])
 if(result[0]===-1)return fail(429)
 return send(200,{scores:result})
 }catch{return fail(503)}
}
