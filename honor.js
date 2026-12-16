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
export function schoolYear(time=Date.now()){
 const day=new Date(time+7*3600000).toISOString().slice(0,10)
 const year=Number(day.slice(0,4))-(day.slice(5)<'09-05'?1:0)
 const months=Array.from({length:9},(_,i)=>new Date(Date.UTC(year,8+i,1)).toISOString().slice(0,7))
 const until=Date.UTC(year+1,8,5)/1000-25200
 return {year,months,active:day<(year+1)+'-06-01',until,day}
}
const archiveKey=m=>'sk:medals:v1:'+m
function ranking(rows){
 const entries=[]
 let rank=0
 for(let i=0;i<rows.length;i+=2){
 const [,name,group]=JSON.parse(rows[i]),points=Number(rows[i+1])
 if(!i||points!==entries.at(-1).points)rank++
 entries.push({rank,name,group,points})
 }
 return entries
}
// Snapshot only the first three distinct scores, including ties.
// The monthly score key still expires on the first of next month.
const snapshot=`
local function snapshot(source,target,deadline)
 local out={}
 local rank=0
 local last=nil
 local pos=0
 repeat
 local batch=redis.call('ZREVRANGE',source,pos,pos+63,'WITHSCORES')
 for i=1,#batch,2 do
 if batch[i+1]~=last then rank=rank+1;last=batch[i+1] end
 if rank>3 then break end
 out[#out+1]=batch[i]
 out[#out+1]=last
 end
 pos=pos+64
 until rank>3 or #batch<128
 if #out>0 then
 redis.call('SET',target,table.concat(out,'|'))
 redis.call('EXPIREAT',target,deadline)
 end
end
`
export const seed=snapshot+`
if redis.call('EXISTS',KEYS[2])==0 then snapshot(KEYS[1],KEYS[2],ARGV[1]) end
return {}
`
export const writeScore=snapshot+`
local member=ARGV[1]
if redis.call('EXISTS',KEYS[4])==0 then
 if not redis.call('SET',KEYS[5],'1','NX','EX',3) then return {-1} end
 redis.call('SET',KEYS[4],'1','EX',172800)
 for i=1,3 do
 redis.call('ZINCRBY',KEYS[i],ARGV[2],member)
 redis.call('EXPIREAT',KEYS[i],ARGV[i+2])
 end
end
snapshot(KEYS[3],KEYS[6],ARGV[6])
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
 const now=Date.now(),periodsNow=periods(now),school=schoolYear(now)
 const {year,months,active,until,day}=school
 const firstDay=year+'-09-05'
 if(active&&periodsNow[1].label<firstDay)periodsNow[1].label=firstDay
 const month=periodsNow[2].label
 const archive=archiveKey(month)
 if(req.method==='GET'){
const closed=months.filter(m=>m<month)
 const boards=await Promise.all(periodsNow.map(async (p,i)=>{
 const rows=active?await redis(['ZREVRANGE',p.key,0,19,'WITHSCORES']):[]
 if(i===2&&rows.length)await redis(['EVAL',seed,2,p.key,archive,String(until)])
 return {label:p.label,entries:ranking(rows)}
 }))
 const saved=closed.length?await redis(['MGET',...closed.map(archiveKey)]):[]
 const history=closed.map((label,i)=>({label,entries:saved[i]?ranking(saved[i].split('|')):[]}))
 return send(200,{boards,year,active,history,day})
 }
 if(req.method!=='POST')return fail(405)
 if(!req.headers.origin||new URL(req.headers.origin).host!==req.headers.host||!req.headers['content-type']?.startsWith('application/json'))return fail(403)
 let b
 try{b=typeof req.body==='string'?JSON.parse(req.body):req.body}catch{return fail(400)}
 if(!b||typeof b.name!=='string'||typeof b.group!=='string'||typeof b.secret!=='string'||!/^[-a-f0-9]{36}$/.test(b.secret))return fail(400)
 const name=b.name.normalize('NFC').trim().replace(/ +/g,' '),group=b.group.normalize('NFC').trim().replace(/ +/g,' ')
 if(!/^[\p{L}][\p{L} 0-9-]{0,23}$/u.test(name)||!/^[\p{L} 0-9.-]{0,12}$/u.test(group)||(name+group).replace(/\D/g,'').length>5)return fail(400)
 if(b.action)return fail(400);if(!active)return fail(409)
 if((!Number.isInteger(b.correct)||!Number.isInteger(b.total)||b.total>30||b.correct<1||b.correct>b.total||typeof b.round!=='string'||!/^[-a-f0-9]{36}$/.test(b.round)))return fail(400)
 const id=digest(b.secret),member=JSON.stringify([id,name,group])
 const result=await redis(['EVAL',writeScore,6,...periodsNow.map(p=>p.key),'sk:played:'+digest(b.round||id),'sk:cool:'+id,archive,member,String(b.correct*10),...periodsNow.map(p=>String(p.until)),String(until)])
 if(result[0]===-1)return fail(429)
 return send(200,{scores:result})
 }catch{return fail(503)}
}
