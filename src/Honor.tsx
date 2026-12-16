import {useEffect,useState} from 'react'
import {Trophy,Star,RefreshCw} from 'lucide-react'
import './honor.css'
const labels=['Hôm nay','Tuần này','Tháng này']
const url='/api/honor'
type Entry={name:string;group:string;points:number;rank:number}
type Board={label:string;entries:Entry[]}
type Profile={name:string;group:string;secret:string}
const storage='sk-honor-v1'
function read():Profile[]{
 try{const a=JSON.parse(localStorage.getItem(storage)||'[]');if(Array.isArray(a))return a.filter(x=>x&&typeof x.name==='string'&&typeof x.group==='string'&&typeof x.secret==='string')}catch{return []}
 return []
}
const clean=(x:string)=>x.normalize('NFC').trim().replace(/ +/g,' ')
const valid=(name:string,group:string)=>/^[\p{L}][\p{L} 0-9-]{0,23}$/u.test(name)&&/^[\p{L} 0-9.-]{0,12}$/u.test(group)&&(name+group).replace(/\D/g,'').length<=5
function save(a:Profile[]){localStorage.setItem(storage,JSON.stringify(a))}
function profile(name:string,group:string){
 const a=read(),p=a.find(x=>x.name===name&&x.group===group)
 if(p)return p
 const next={name,group,secret:crypto.randomUUID()}
 save([...a,next]);return next
}
async function post(payload:object){
 const r=await fetch(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(9000)})
 if(r.status===409)throw Error('Năm học mới bắt đầu ngày 5/9. Em vẫn có thể học và chơi trong hè.');if(r.status===429)throw Error('Đợi vài giây rồi gửi lại nhé.')
 if(!r.ok)throw Error('Chưa gửi được. Em có thể thử lại khi có mạng.')
 const data=await r.json()
 if(!Array.isArray(data.scores))throw Error()
 window.dispatchEvent(new Event('sk-board'))
 return data.scores as number[]
}
export function Award({correct,total}:{correct:number;total:number}){
 const [round]=useState(()=>crypto.randomUUID()),[name,N]=useState(''),[group,G]=useState(''),[scores,set]=useState<number[]>(),[busy,B]=useState(false),[note,M]=useState('')
 const points=correct*10
 async function submit(){
 const n=clean(name),g=clean(group)
 if(!valid(n,g)){M('Nhập tên hoặc biệt danh bằng chữ. Không nhập số điện thoại, email hay địa chỉ.');return}
 B(true);M('')
 try{const p=profile(n,g);set(await post({...p,round,correct,total}));N(n);G(g)}catch(e){M(e instanceof Error&&/^(Đợi|Năm học)/.test(e.message)?e.message:'Chưa gửi được điểm. Kiểm tra kết nối và quyền lưu trên máy rồi thử lại.')}finally{B(false)}
 }
 return <div className="award"><h3>⭐ Lượt này · {points} điểm</h3>
 {!correct?<p>Thử lại nhé! Mỗi câu hoặc cặp đúng được 10 điểm.</p>:scores?<div role="status"><strong>Đã ghi điểm cho {name} {group}</strong>{scores.map((s,i)=><div key={i}>{labels[i]} · {s} điểm · {Math.floor(s/100)} ⭐</div>)}<progress max={100} value={scores[2]%100} aria-label="Tiến độ sao tiếp theo trong tháng"/><p>Còn {100-scores[2]%100} điểm để nhận sao tiếp theo trong tháng.</p><a href="/#vinh-danh">Xem bảng vinh danh</a></div>:<>
 <h4>Thông tin người tham gia · Không bắt buộc</h4>
 <p>100 điểm đổi được 1 sao. Dùng cùng tên và lớp trên trình duyệt này để cộng dồn qua các lượt.</p>
 <div className="awardFields"><label>Tên hoặc biệt danh<input autoComplete="off" maxLength={24} placeholder="Ví dụ Mây Xanh" value={name} disabled={busy} onChange={e=>N(e.target.value)}/></label><label>Lớp (tùy chọn)<input autoComplete="off" maxLength={12} placeholder="Ví dụ 5A5" disabled={busy} value={group} onChange={e=>G(e.target.value)}/></label></div>
 <p>Khi bấm gửi, tên, lớp và điểm sẽ hiện công khai. Ba hạng cao nhất mỗi tháng được lưu đến 5/9 năm học tiếp theo. Em nên dùng biệt danh và hỏi người lớn trước khi tham gia. Có thể bỏ qua để chơi tiếp.</p>
 <button className="primary" disabled={busy} onClick={submit}>{busy?'Đang gửi…':'Gửi điểm lên bảng vinh danh'}</button>
 <div role="status">{note}</div></>}
 </div>
}
type Data={boards:Board[];year:number;active:boolean;history:Board[];day:string}
function Rows({entries}:{entries:Entry[]}){
 return <>{entries.map((row,i)=><div className="honorRow" key={i}><strong aria-label={'Hạng '+row.rank}>{['','🥇','🥈','🥉'][row.rank]||'#'+row.rank}</strong><b>{row.name} <small>{row.group}</small></b><span>{row.points} điểm</span><span><Star size={17}/>{Math.floor(row.points/100)}</span></div>)}</>
}
export function Honor(){
 const [last,stamp]=useState('')
 const [tab,T]=useState(0),[data,set]=useState<Data>(),[refresh,R]=useState(0),[error,E]=useState(false)
 useEffect(()=>{
 const ac=new AbortController()
 E(false)
 fetch(url,{cache:'no-store',signal:ac.signal}).then(async r=>{if(!r.ok)throw Error();const d=await r.json();if(!Array.isArray(d.boards)||!Array.isArray(d.history))throw Error();if(!ac.signal.aborted){set(d);stamp(new Intl.DateTimeFormat("vi-VN",{timeZone:"Asia/Ho_Chi_Minh",hour:"2-digit",minute:"2-digit",hourCycle:"h23"}).format(new Date()))}}).catch(()=>{if(!ac.signal.aborted)E(true)})
 const update=()=>R(v=>v+1)
 const hour=3600000
 const started=Date.now()
 const next=(Math.floor(started/hour)+1)*hour
 const visible=()=>{if(!document.hidden&&Date.now()>=next)update()}
 const online=()=>{if(!document.hidden)update();else pending=true}
 let pending=false
 const resume=()=>{if(!document.hidden){if(pending)update();else visible()}}
 const timer=setTimeout(visible,next-started+250)
 document.addEventListener('visibilitychange',resume)
 window.addEventListener('online',online)
 window.addEventListener('pageshow',resume)
 window.addEventListener('sk-board',update)
 return()=>{clearTimeout(timer);ac.abort();document.removeEventListener('visibilitychange',resume);window.removeEventListener('online',online);window.removeEventListener('pageshow',resume);window.removeEventListener('sk-board',update)}
 },[refresh])
 useEffect(()=>{if(location.hash==='#vinh-danh')document.getElementById('vinh-danh')?.scrollIntoView()},[])
 const b=data?.boards[tab]
 return <section id="vinh-danh"><div className="honorTitle"><Trophy size={30}/><h2>Bảng vinh danh</h2><button aria-label="Làm mới bảng" onClick={()=>R(refresh+1)}><RefreshCw size={18}/></button></div>
 <p>10 điểm mỗi câu hoặc cặp đúng · 100 điểm = 1 ⭐</p>
 <div className="periods">{[...labels,'Lưu danh'].map((l,i)=><button key={l} aria-pressed={i===tab} onClick={()=>{T(i);R(refresh+1)}}>{l}</button>)}</div>
 {error?<p role="status">Chưa tải được bảng. Hãy kiểm tra kết nối rồi bấm làm mới.</p>:!data?<p>Đang tải bảng…</p>:tab===3?<div className="hall">
 <h3>🏆 Lưu danh năm học {data.year} – {data.year+1}</h3>
 <p>Ba hạng cao nhất của từng tháng · 05/09/{data.year} – 31/05/{data.year+1}</p>
 {!data.history.length&&<p className="emptyHonor">Kết quả tháng 9 sẽ có từ ngày 1/10.</p>}
 {data.history.map(m=><div key={m.label} className="monthCard"><h4>Tháng {m.label.split('-').reverse().join('/')}</h4>{m.entries.length?<Rows entries={m.entries}/>:<small>Chưa có kết quả được lưu.</small>}</div>)}
 </div>:!data.active?<p className="emptyHonor">Bảng điểm đang nghỉ hè. Em xem lại thành tích ở mục Lưu danh nhé! Kỳ mới bắt đầu ngày 5/9.</p>:b&&<>
 <small>{tab===2?'Tháng ':tab===1?'Từ ngày ':'Ngày '}{b.label.split('-').reverse().join('/')} · Giờ Việt Nam</small>{tab===0&&last&&<div><small>Đã cập nhật lúc {last} · Tự làm mới mỗi giờ</small></div>}
 {!b.entries.length?<p className="emptyHonor">Chưa có điểm trong kỳ này. Hoàn thành một lượt rồi chọn “Gửi điểm lên bảng vinh danh” nhé!</p>:<Rows entries={b.entries}/>}</>}
 <details><summary>Cách tính điểm</summary><p>Mỗi lượt chỉ gửi một lần. Em có thể chơi lại để tích thêm điểm. Bảng ngày bắt đầu lúc 0 giờ, bảng tuần bắt đầu vào thứ Hai và bảng tháng bắt đầu vào ngày 1. Bằng điểm thì cùng hạng. Mỗi bảng đang tính điểm hiển thị tối đa 20 dòng.</p>
 <p>Năm học tính từ 5/9 đến hết 31/5. Khi sang tháng mới, các bạn hạng 1, 2, 3 được lưu danh đến hết ngày 4/9 trước năm học tiếp theo.</p></details></section>
}
