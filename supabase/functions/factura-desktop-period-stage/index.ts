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
  active=active.replace(route,"/functions/v1/cfdi-issue-period-stage");
  const replacement=`let globalPeriod;
  if(String(d.client_snapshot?.rfc||'').toUpperCase()==='XAXX010101000'){
    const now=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mazatlan',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
    const month=prompt('Periodo de ventas (AAAA-MM). Fecha de emisión: fecha real de generación.',now.slice(0,7));
    if(month===null)throw Error('Emisión cancelada.');
    const periodicity=prompt('Periodicidad: 01 diaria, 02 semanal, 04 mensual. Excluir operaciones ya facturadas.','01');
    if(periodicity===null)throw Error('Emisión cancelada.');
    if(!/^\\d{4}-(0[1-9]|1[0-2])$/.test(month)||month>now.slice(0,7)||!['01','02','04'].includes(periodicity))throw Error('Periodo inválido.');
    if(!confirm('Fecha de emisión: '+now+' · Periodo: '+month+' · Periodicidad: '+periodicity+'. ¿Confirmas que las operaciones corresponden al periodo y no están facturadas?'))throw Error('Emisión cancelada.');
    globalPeriod={month,periodicity};
  }
  const r=await issueApi('timber',{draftId:d.id,globalPeriod});`;
  active=active.replace(old,replacement);
  html=html.slice(0,start)+active+html.slice(end);
  return new Response(html,{headers:{...CORS,"Content-Type":"text/html; charset=UTF-8","Cache-Control":"no-store","X-Factura-Rapida-UI":"period-stage"}});
 }catch(e){console.error(e);return new Response("Interfaz de pruebas no disponible.",{status:503,headers:CORS});}
});