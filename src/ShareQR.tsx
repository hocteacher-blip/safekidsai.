import { useMemo,useRef,useState } from 'react'
import { QrCode, Download, Printer, Copy, X } from 'lucide-react'
import {createPortal} from 'react-dom'
import qrcode from './qrcode.mjs'
import './share.css'
const home='https://safekidsai.vercel.app/'
export function ShareQR({paths}:{paths:string[]}) {
 const [open,setOpen]=useState(false)
 return <><button className="skShare" aria-label="Mã QR SAFE KIDS AI" title="Mã QR SAFE KIDS AI" onClick={()=>setOpen(true)}><QrCode size={21}/> QR</button>{open&&createPortal(<Panel paths={paths} close={()=>setOpen(false)}/>,document.body)}</>
}
function Panel({paths,close}:{paths:string[],close:()=>void}){
 const [url,set]=useState(home),[note,msg]=useState('')
 const current=new URL(location.pathname,home).href
 const image=useMemo(()=>{
  const code=qrcode(0,'Q');code.addData(url);code.make()
  const n=code.getModuleCount(),c=document.createElement('canvas'),ctx=c.getContext('2d')!
  c.width=c.height=(n+8)*24;ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle='#06395c'
  for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(code.isDark(i,j))ctx.fillRect((j+4)*24,(i+4)*24,24,24)
  return c.toDataURL('image/png')
 },[url])
 const dialog=useRef<HTMLDialogElement>(null)
 function change(s:string){set(s);msg('')}
 return <dialog ref={el=>{dialog.current=el;if(el&&!el.open)el.showModal()}} className="skQR" aria-labelledby="qrTitle" onClose={close} onClick={e=>{if(e.target===dialog.current)dialog.current.close()}}>
 <div className="qrBody"><button className="qrX" aria-label="Đóng" onClick={close}><X size={19}/></button>
 <small>TRƯỜNG TIỂU HỌC QUANG TRUNG</small>
 <h2 id="qrTitle">Mã QR truy cập SAFE KIDS AI</h2>
 <p>Dùng camera điện thoại quét mã để mở trang học tập.</p>
 <div className="qrRow"><button aria-pressed={url===home} onClick={()=>change(home)}>Trang chủ</button><button disabled={current===home||!paths.includes(location.pathname)} aria-pressed={url===current&&current!==home} onClick={()=>change(current)}>Trang hiện tại</button></div>
 <article id="skPrint"><strong>SAFE KIDS AI</strong><div>Trường Tiểu học Quang Trung</div><img src={image} alt={'Mã QR mở '+url}/><div>{url}</div></article>
 <div className="qrRow"><button onClick={async()=>{try{await navigator.clipboard.writeText(url);msg('Đã sao chép liên kết.')}catch{msg('Hãy chọn và sao chép địa chỉ bên dưới mã QR.')}}}><Copy size={16}/>Sao chép liên kết</button><a download="SAFE-KIDS-AI-QR.png" href={image}><Download size={16}/>Tải ảnh QR</a></div>
 {note&&<p role="status">{note}</p>}
 <div className="qrRow"><button className="qrPrint" onClick={()=>window.print()}><Printer size={17}/>In thẻ QR</button><button className="qrDone" onClick={close}>Xong</button></div>
 </div></dialog>
}
