import preview from "./api/preview.js";
export default async function handler(req,res){
  const path=new URL(req.url,"http://localhost").searchParams.get("path") ?? req.query?.path ?? "";
  if(req.method==="POST" && req.body===undefined && (path==="api/honor"|| /^api\/analytics\/(visit|heartbeat)$/.test(path))){
    let body="";
    for await(const chunk of req){
      body+=chunk;
      if(body.length>1024){res.statusCode=413;return res.end()}
    }
    req.body=body;
  }
  return preview({headers:req.headers,method:req.method,body:req.body,query:{path}},res)
}
