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
 if(r.status===429)throw Error('Đợi vài giây rồi gửi lại nhé.')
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
 try{const p=profile(n,g);set(await post({...p,round,correct,total}));N(n);G(g)}catch(e){M(e instanceof Error&&e.message.startsWith('Đợi')?e.message:'Chưa gửi được điểm. Kiểm tra kết nối và quyền lưu trên máy rồi thử lại.')}finally{B(false)}
 }
 return <div className="award"><h3>⭐ Lượt này · {points} điểm</h3>
 {!correct?<p>Thử lại nhé! Mỗi câu hoặc cặp đúng được 10 điểm.</p>:scores?<div role="status"><strong>Đã ghi điểm cho {name} {group}</strong>{scores.map((s,i)=><div key={i}>{labels[i]} · {s} điểm · {Math.floor(s/100)} ⭐</div>)}<progress max={100} value={scores[2]%100} aria-label="Tiến độ sao tiếp theo trong tháng"/><p>Còn {100-scores[2]%100} điểm để nhận sao tiếp theo trong tháng.</p><a href="/#vinh-danh">Xem bảng vinh danh</a></div>:<>
 <h4>Thông tin người tham gia · Không bắt buộc</h4>
 <p>100 điểm đổi được 1 sao. Dùng cùng tên và lớp trên trình duyệt này để cộng dồn qua các lượt.</p>
 <div className="awardFields"><label>Tên hoặc biệt danh<input autoComplete="off" maxLength={24} placeholder="Ví dụ Mây Xanh" value={name} disabled={busy} onChange={e=>N(e.target.value)}/></label><label>Lớp (tùy chọn)<input autoComplete="off" maxLength={12} placeholder="Ví dụ 5A5" disabled={busy} value={group} onChange={e=>G(e.target.value)}/></label></div>
 <p>Khi bấm gửi, tên, lớp và điểm sẽ hiện công khai. Em nên dùng biệt danh và hỏi người lớn trước khi tham gia. Có thể bỏ qua để chơi tiếp.</p>
 <button className="primary" disabled={busy} onClick={submit}>{busy?'Đang gửi…':'Gửi điểm lên bảng vinh danh'}</button>
 <div role="status">{note}</div></>}
 </div>
}
export function Honor(){
 const [tab,T]=useState(0),[boards,set]=useState<Board[]>(),[refresh,R]=useState(0),[error,E]=useState(false),[message,M]=useState('')
 useEffect(()=>{
 const ac=new AbortController()
 E(false)
 fetch(url,{cache:'no-store',signal:ac.signal}).then(async r=>{if(!r.ok)throw Error();const d=await r.json();if(!Array.isArray(d.boards))throw Error();if(!ac.signal.aborted)set(d.boards)}).catch(()=>{if(!ac.signal.aborted)E(true)})
 const update=()=>R(v=>v+1)
 window.addEventListener('sk-board',update)
 if(location.hash==='#vinh-danh')document.getElementById('vinh-danh')?.scrollIntoView()
 return()=>{ac.abort();window.removeEventListener('sk-board',update)}
 },[refresh])
 const b=boards?.[tab]
 return <section id="vinh-danh"><div className="honorTitle"><Trophy size={30}/><h2>Bảng vinh danh</h2><button aria-label="Làm mới bảng" onClick={()=>R(refresh+1)}><RefreshCw size={18}/></button></div>
 <p>Học tập và trò chơi · 10 điểm mỗi câu hoặc cặp đúng · 100 điểm = 1 ⭐</p>
 <div className="periods">{labels.map((l,i)=><button key={l} aria-pressed={i===tab} onClick={()=>{T(i);R(refresh+1)}}>{l}</button>)}</div>
 {error?<p role="status">Chưa tải được bảng. Hãy kiểm tra kết nối rồi bấm làm mới.</p>:!b?<p>Đang tải bảng…</p>:<>
 <small>{tab===2?'Tháng ':tab===1?'Từ thứ Hai ':'Ngày '}{b.label.split('-').reverse().join('/')} · Giờ Việt Nam</small>
 {!b.entries.length?<p className="emptyHonor">Chưa có điểm trong kỳ này. Hoàn thành một lượt rồi chọn “Gửi điểm lên bảng vinh danh” nhé!</p>:b.entries.map((row,i)=><div className="honorRow" key={i}><strong>{['','🥇','🥈','🥉'][row.rank]||'#'+row.rank}</strong><b>{row.name} <small>{row.group}</small></b><span>{row.points} điểm</span><span><Star size={17}/>{Math.floor(row.points/100)}</span></div>)}</>}
 <details><summary>Cách tính điểm và gỡ tên</summary><p>Mỗi lượt hoàn thành chỉ gửi được một lần. Chơi lại được cộng thêm điểm. Ba bảng tính riêng từ 0 giờ hôm nay, thứ Hai và ngày đầu tháng. Cùng điểm thì đồng hạng. Hiển thị tối đa 20 dòng mỗi bảng. Điểm còn dư tiếp tục cộng trong từng kỳ.</p><p>Điểm dùng để khích lệ, không phải điểm học bạ. Tên và lớp được nhớ trên máy này để gỡ tên. Hãy gỡ trước khi xóa dữ liệu trình duyệt. Dữ liệu trên máy chủ hết hạn khi kết thúc từng kỳ.</p>
 {read().map(p=><button key={p.secret} onClick={async()=>{if(!confirm('Gỡ '+p.name+' khỏi cả ba bảng và xóa điểm vinh danh?'))return;try{await post({...p,action:'remove'});save(read().filter(x=>x.secret!==p.secret));M('Đã gỡ tên.');R(v=>v+1)}catch{M('Chưa gỡ được. Hãy thử lại.')}}}>Gỡ {p.name} {p.group}</button>)}<p role="status">{message}</p></details></section>
}
