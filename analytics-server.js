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
  const env=process.env;
  const prefixName=env.UPSTASH_REDIS_REST_URL?.trim()&&env.UPSTASH_REDIS_REST_TOKEN?.trim()?'UPSTASH_REDIS_REST_':'KV_REST_API_';
  const url=env[prefixName+'URL']?.trim(),token=env[prefixName+'TOKEN']?.trim();
  function fail(reason){console.warn('analytics',action,reason);return send(503,{available:false,reason})}
  if(!url||!token)return fail('missing_config');
  if(!url.startsWith('https://'))return fail('invalid_url');
  const redis=async (command)=>{
    const response=await fetch(url,{redirect:'error',method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify(command),signal:AbortSignal.timeout(5000)});
    if(!response.ok) throw Error([401,403].includes(response.status)?'access_denied':response.status===429?'rate_limit':'redis_http');
    const data=await response.json(); if(data.error) throw Error('command_failed'); return data.result;
  };
  try {
    const now=Date.now(), {days,week,month}=dates(now);
    if(action==='stats' && req.method==='GET') {
      const allDays=Array.from({length:Math.max(30,month)},(_,i)=>new Date(now+7*3600000-i*86400000).toISOString().slice(0,10));
      const [total,online,counts,pages]=await Promise.all([redis(['GET',prefix+'total']),redis(['ZCOUNT',prefix+'online',now-60000,'+inf']),redis(['MGET',...allDays.map(d=>prefix+'day:'+d)]),redis(['HGETALL',prefix+'pages'])]);
      const nums=counts.map(x=>Number(x||0)); const sum=n=>nums.slice(0,n).reduce((a,b)=>a+b,0);
      return send(200,{available:true,total:Number(total||0),online:Number(online),today:nums[0],yesterday:nums[1],week:sum(week),month:sum(month),views:pages.reduce((n,x,i)=>i%2?n+Number(x):n,0),days:days.map((date,i)=>({date,count:nums[i]})),pages});
    }
    if(!['visit','heartbeat'].includes(action)||req.method!=='POST') return send(405,{available:false});
    if(req.headers.origin && new URL(req.headers.origin).host!==req.headers.host) return send(403,{available:false});
    if(/bot|spider|crawler|headless/i.test(req.headers['user-agent']||''))return send(403,{available:false});const body=typeof req.body==='string'?JSON.parse(req.body):req.body;
    if(!body||typeof body.id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(body.id)) return send(400,{available:false});
    const page=action==='visit'&&paths.includes(body.page)?body.page:'';
    const allowed=await redis(['SET',prefix+'rate:'+body.id+':'+action+page,'1','NX','EX',3]);
    if(allowed) await redis(['EVAL',script,0,prefix,body.id,now,days[0],page]);
    return send(200,{available:true});
  } catch(e){return fail(['access_denied','rate_limit','redis_http','command_failed'].includes(e.message)?e.message:'connection_failed')}
}
