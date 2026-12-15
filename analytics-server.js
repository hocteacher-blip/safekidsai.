// Anonymous aggregate counters; no IP, user agent or chat content is stored.
const paths = ['/', '/tro-ly','/khoa-hoc','/day-thi','/bao-ve','/choi','/kiem-tra','/giong-noi','/sos','/phu-huynh','/giao-vien','/tien-do','/offline','/rieng-tu','/kiem-chung'];
const prefix = 'safe-kids:analytics:v1:';
export function dates(now = Date.now()) {
  const local = new Date(now + 7 * 3600000);
  const day = i => new Date(local.getTime() - i * 86400000).toISOString().slice(0,10);
  return { days: Array.from({length:30}, (_,i)=>day(i)), week: (local.getUTCDay()+6)%7+1, month:local.getUTCDate() };
}
export const script = `
local p=ARGV[1]; local id=ARGV[2]; local now=tonumber(ARGV[3]); local day=ARGV[4]; local page=ARGV[5]
local session=p..'session:'..id
if redis.call('SET',session,'1','NX','EX',1800) then
 redis.call('INCR',p..'total'); redis.call('INCR',p..'day:'..day)
 redis.call('EXPIRE',p..'day:'..day,34560000)
else redis.call('EXPIRE',session,1800) end
redis.call('ZADD',p..'online',now,id)
redis.call('ZREMRANGEBYSCORE',p..'online','-inf',now-60000)
if page~='' and redis.call('SET',p..'view:'..id..':'..page,'1','NX','EX',30) then redis.call('HINCRBY',p..'pages',page,1) end
return 1`;
export async function analytics(req,res,action) {
  const send=(code,data)=>{res.statusCode=code;res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','no-store');return res.end(JSON.stringify(data));};
  const url=process.env.UPSTASH_REDIS_REST_URL, token=process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return send(503,{available:false});
  const redis=async (command)=>{
    const response=await fetch(url,{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(5000)});
    if(!response.ok) throw Error('Redis unavailable');
    const data=await response.json(); if(data.error) throw Error('Redis command failed'); return data.result;
  };
  try {
    const now=Date.now(), {days,week,month}=dates(now);
    if(action==='stats' && req.method==='GET') {
      const allDays=Array.from({length:Math.max(30,month)},(_,i)=>new Date(now+7*3600000-i*86400000).toISOString().slice(0,10));
      const [total,online,counts,pages]=await Promise.all([redis(['GET',prefix+'total']),redis(['ZCOUNT',prefix+'online',now-60000,'+inf']),redis(['MGET',...allDays.map(d=>prefix+'day:'+d)]),redis(['HGETALL',prefix+'pages'])]);
      const nums=counts.map(x=>Number(x||0)); const sum=n=>nums.slice(0,n).reduce((a,b)=>a+b,0);
      return send(200,{available:true,total:Number(total||0),online:Number(online),today:nums[0],yesterday:nums[1],week:sum(week),month:sum(month),days:days.map((date,i)=>({date,count:nums[i]})),pages});
    }
    if(!['visit','heartbeat'].includes(action)||req.method!=='POST') return send(405,{available:false});
    if(req.headers.origin && new URL(req.headers.origin).host!==req.headers.host) return send(403,{available:false});
    if(/bot|spider|crawler|headless/i.test(req.headers['user-agent']||''))return send(403,{available:false});const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
    if(!body||typeof body.id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(body.id)) return send(400,{available:false});
    const page=action==='visit'&&paths.includes(body.page)?body.page:'';
    const allowed=await redis(['SET',prefix+'rate:'+body.id+':'+action+page,'1','NX','EX',3]);
    if(allowed) await redis(['EVAL',script,0,prefix,body.id,now,days[0],page]);
    return send(200,{available:true});
  } catch {return send(503,{available:false});}
}
