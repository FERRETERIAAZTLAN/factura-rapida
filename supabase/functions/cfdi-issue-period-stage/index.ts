import { createClient } from "npm:@supabase/supabase-js@2.57.4";

const cors={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-session-token","Access-Control-Allow-Methods":"POST, OPTIONS"};
const json=(b:unknown,s=200)=>new Response(JSON.stringify(b),{status:s,headers:{...cors,"Content-Type":"application/json","Cache-Control":"no-store"}});
const db=createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,{auth:{persistSession:false,autoRefreshToken:false}});
const enc=new TextEncoder();
const hex=(a:ArrayBuffer)=>[...new Uint8Array(a)].map(b=>b.toString(16).padStart(2,"0")).join("");
const sha=async(s:string)=>hex(await crypto.subtle.digest("SHA-256",enc.encode(s)));
const clean=(v:unknown,m=300)=>String(v??"").trim().slice(0,m);
const CFDI=`${Deno.env.get("SUPABASE_URL")}/functions/v1/cfdi-period-stage`;
const DELIVERY=`${Deno.env.get("SUPABASE_URL")}/functions/v1/invoice-delivery-api`;

async function ctx(req:Request){
  const raw=req.headers.get("x-session-token")||"";if(!raw)return null;
  const h=await sha(raw),now=new Date().toISOString();
  const s=(await db.from("app_sessions").select("id,user_id,expires_at").eq("token_hash",h).gt("expires_at",now).maybeSingle()).data;if(!s)return null;
  const u=(await db.from("app_users").select("id,business_id,role,active").eq("id",s.user_id).eq("active",true).maybeSingle()).data;if(!u)return null;
  const b=(await db.from("businesses").select("id,auto_send_cfdi_email").eq("id",u.business_id).maybeSingle()).data;if(!b)return null;
  return {user:u,business:b};
}
function forwardHeaders(req:Request){const h:any={"Content-Type":"application/json"};for(const k of["authorization","apikey","x-session-token"]){const v=req.headers.get(k);if(v)h[k]=v}return h}
async function call(url:string,req:Request,payload:any){const r=await fetch(url,{method:"POST",headers:forwardHeaders(req),body:JSON.stringify(payload)});let d:any={};try{d=await r.json()}catch{}return{r,d}}

Deno.serve(async(req:Request)=>{
  if(req.method==="OPTIONS")return new Response("ok",{headers:cors});
  if(req.method!=="POST")return json({error:"Método no permitido"},405);
  let body:any={};try{body=await req.json()}catch{return json({error:"JSON inválido"},400)}
  const action=clean(body?.action,40);
  try{
    if(action==="health")return json({ok:true,service:"cfdi-issue-period-stage",version:1,realStampVia:"cfdi-api",autoDeliveryAfterUuid:true,emailFailureNeverInvalidatesCfdi:true,idempotentEmailGuard:true});
    const c=await ctx(req);if(!c)return json({error:"Sesión inválida o vencida"},401);
    if(action!=="timber")return json({error:"Acción desconocida"},400);
    return json({error:"Beta de pruebas: emisión fiscal deshabilitada.",code:"STAGE_STAMP_DISABLED"},403);
    const draftId=clean(body?.draftId??body?.draft_id,80);if(!draftId)return json({error:"Falta draftId"},400);

    const stamp=await call(CFDI,req,{action:"timber",draftId,globalPeriod:body.globalPeriod,issueDate:body.issueDate,fecha:body.fecha});
    if(!stamp.r.ok)return json(stamp.d,stamp.r.status);
    const out=stamp.d||{};
    if(!out.uuid||!out.id)return json({error:"El timbrado no devolvió UUID e invoiceId completos.",code:"STAMP_RESULT_INCOMPLETE",stamp:out},502);

    let delivery:any={sent:false,skipped:true,reason:"AUTO_SEND_DISABLED"};
    try{
      const inv=(await db.from("cfdi_invoices").select("id,business_id,email_sent_at,email_last_status").eq("id",String(out.id)).eq("business_id",c.business.id).maybeSingle()).data;
      if(!inv){delivery={sent:false,skipped:true,deliveryError:true,reason:"INVOICE_NOT_FOUND_AFTER_STAMP"};}
      else if(c.business.auto_send_cfdi_email===false){delivery={sent:false,skipped:true,reason:"AUTO_SEND_DISABLED"};}
      else if(inv.email_sent_at){delivery={sent:true,skipped:true,reason:"ALREADY_SENT",sentAt:inv.email_sent_at};}
      else{
        const d=await call(DELIVERY,req,{action:"autoAfterStamp",invoiceId:String(out.id)});
        delivery=d.d||{};
        if(!d.r.ok)delivery={sent:false,deliveryError:true,reason:"DELIVERY_API_ERROR",message:delivery.error||delivery.detail||`HTTP ${d.r.status}`};
      }
    }catch(e:any){delivery={sent:false,deliveryError:true,reason:"DELIVERY_EXCEPTION",message:String(e?.message||e).slice(0,250)};}

    return json({...out,delivery,message:out.message||"CFDI timbrado correctamente en Finkok producción."});
  }catch(e:any){console.error(e);return json({error:"Error del servidor",detail:String(e?.message||e).slice(0,350)},500)}
});