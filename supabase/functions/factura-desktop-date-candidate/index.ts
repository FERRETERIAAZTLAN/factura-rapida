const SOURCE="https://jojzhohqrshsjmlirkqz.supabase.co/functions/v1/factura-desktop-production-ui-v15";
const CORS={"Access-Control-Allow-Origin":"*","Access-Control-Allow-Methods":"GET, OPTIONS","Access-Control-Allow-Headers":"authorization, apikey, content-type, x-session-token"};
Deno.serve(async req=>{
 if(req.method==="OPTIONS")return new Response(null,{status:204,headers:CORS});
 if(req.method!=="GET")return new Response("Método no permitido",{status:405,headers:CORS});
 try{
  const r=await fetch(SOURCE,{headers:{accept:"text/html","cache-control":"no-cache"}});
  if(!r.ok)throw Error("Interfaz base no disponible");
  let html=await r.text();
  const open='<script data-fr-facturar-real="8">',start=html.indexOf(open),end=html.indexOf("</script>",start);
  if(start<0||end<0)throw Error("Controlador activo no encontrado");
  let active=html.slice(start,end);
  const route="/functions/v1/cfdi-issue-api",old="const r=await issueApi('timber',{draftId:d.id});";
  if(active.split(route).length!==2||active.split(old).length!==2)throw Error("Controlador incompatible");
  active=active.replace(route,"/functions/v1/cfdi-issue-date-candidate");
  const replacement=`let issueDate,globalPeriod,confirmIssueDate=false;
  if(isAdmin()){
    const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mazatlan',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T');
    const answer=prompt('Fecha fiscal de emisión. Deja vacío para usar la fecha actual. Si corresponde una fecha anterior, indica AAAA-MM-DDTHH:MM:SS (máximo 72 horas). Usa únicamente la fecha fiscal real aplicable.','');
    if(answer===null)return null;
    if(answer.trim()){
      issueDate=answer.trim().replace(' ','T');
      if(/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$/.test(issueDate))issueDate+=':00';
      if(!/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}:\\d{2}$/.test(issueDate))throw Error('Formato de fecha inválido.');
      const n=Date.parse(now+'Z'),t=Date.parse(issueDate+'Z');
      if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,19)!==issueDate||t>n||n-t>=72*3600000)throw Error('Fecha inválida, futura o fuera de 72 horas.');
      confirmIssueDate=confirm('Confirmo que '+issueDate+' es la fecha fiscal de emisión que corresponde a este comprobante y que procede su uso conforme a mi contadora. El sistema conservará la hora real del envío al PAC.');
      if(!confirmIssueDate)return null;
    }
    if(String(d.client_snapshot?.rfc||'').toUpperCase()==='XAXX010101000'){
      const month=prompt('Periodo de las operaciones (AAAA-MM).', (issueDate||now).slice(0,7));
      if(month===null)return null;
      const periodicity=prompt('Periodicidad: 01 diaria, 02 semanal, 04 mensual. Excluye operaciones ya facturadas.','01');
      if(periodicity===null)return null;
      if(!/^\\d{4}-(0[1-9]|1[0-2])$/.test(month)||month>(issueDate||now).slice(0,7)||!['01','02','04'].includes(periodicity))throw Error('Periodo inválido.');
      globalPeriod={month,periodicity};
    }
    if(!confirm('Emitir CFDI REAL · Fecha: '+(issueDate||'actual')+(globalPeriod?' · Periodo: '+globalPeriod.month:'')+'. ¿Continuar al timbrado?'))return null;
  }
  const r=await issueApi('timber',{draftId:d.id,issueDate,confirmIssueDate,globalPeriod});`;
  active=active.replace(old,replacement);
  html=html.slice(0,start)+active+html.slice(end);
  html=html.replace('</body>','<div style="position:fixed;bottom:8px;left:8px;z-index:9999;background:#fff3df;color:#754100;border:1px solid #deb771;border-radius:8px;padding:6px 10px;font:12px sans-serif">Factura Rápida · versión independiente de fecha fiscal · emite CFDI reales si confirmas</div></body>');
  return new Response(html,{headers:{...CORS,"Content-Type":"text/html; charset=UTF-8","Cache-Control":"no-store","X-Factura-Rapida-UI":"date-candidate"}});
 }catch(e){console.error(e);return new Response("Interfaz de pruebas no disponible.",{status:503,headers:CORS});}
});