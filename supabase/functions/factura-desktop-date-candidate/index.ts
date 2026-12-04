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
    const manual=document.getElementById('frIssueManual');
    const date=document.getElementById('frIssueDate');
    const time=document.getElementById('frIssueTime');
    if(fromNewInvoice&&(!manual||!date||!time))throw Error('No se cargó el selector de fecha. Recarga la página.');
    if(fromNewInvoice&&manual.checked){
      if(!date.value||!time.value)throw Error('Selecciona la fecha y la hora de emisión.');
      issueDate=date.value+'T'+time.value;
      if(/^\\d{4}-\\d{2}-\\d{2}T\\d{2}:\\d{2}$/.test(issueDate))issueDate+=':00';
      const n=Date.parse(now+'Z'),t=Date.parse(issueDate+'Z');
      if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,19)!==issueDate||t>n||n-t>=72*3600000)throw Error('Fecha inválida, futura o fuera de 72 horas.');
      confirmIssueDate=confirm('Confirmo que '+issueDate+' es la fecha fiscal de emisión que corresponde a este comprobante y que procede su uso conforme a mi contadora.');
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
  if(active.split("async function stampDraft(d){").length!==2||active.split("const d=await saveCurrent();await stampDraft(d)").length!==2)throw Error("Flujo de factura nueva incompatible");
  active=active.replace("async function stampDraft(d){","async function stampDraft(d,fromNewInvoice=false){").replace("const d=await saveCurrent();await stampDraft(d)","const d=await saveCurrent();await stampDraft(d,true)");
  active=active.replace(old,replacement);
  if(!active.includes("if(!r?.uuid)"))throw Error("No se encontró validación de UUID");
  active=active.replace("try{cart=[];renderCart()}catch{}","try{window.frResetIssueDate?.();cart=[];renderCart()}catch{}");
  html=html.slice(0,start)+active+html.slice(end);
  html=html.replace('</body>','<div style="position:fixed;bottom:8px;left:8px;z-index:9999;background:#fff3df;color:#754100;border:1px solid #deb771;border-radius:8px;padding:6px 10px;font:12px sans-serif">Factura Rápida · versión independiente de fecha fiscal · emite CFDI reales si confirmas</div></body>');
  html=html.replace('</body>',"<style>#frIssueFields{grid-column:1/-1;border:1px solid #efc49f;background:#fffaf5;border-radius:12px;padding:13px;margin:0 0 10px;min-width:0}#frIssueFields[hidden]{display:none!important}#frIssueFields .frDateGrid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:10px}#frIssueFields input{min-width:0;max-width:100%}#frIssueFields .frDateToggle{display:flex;align-items:center;gap:8px;margin:10px 0;font-size:13px}#frIssueFields .frDateToggle input{width:auto}#frIssueHelp{font-size:12px;color:#697583;margin:8px 0 0}@media(max-width:420px){#frIssueFields .frDateGrid{grid-template-columns:1fr}}</style>\n<script data-fr-date-visible=\"2\">\n(function(){\nfunction nowLocal(){return new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mazatlan',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'}).format(new Date()).replace(' ','T')}\nfunction init(){\n const payment=document.getElementById('paymentForm');\n if(!payment||document.getElementById('frIssueFields'))return;\n const field=document.createElement('section');field.id='frIssueFields';\n field.innerHTML='<strong>Fecha de emisión</strong><label class=\"frDateToggle\"><input id=\"frIssueManual\" type=\"checkbox\"> Cambiar fecha y hora de emisión</label><div class=\"frDateGrid\"><label>Fecha<input class=\"field\" type=\"date\" id=\"frIssueDate\" disabled></label><label>Hora<input class=\"field\" type=\"time\" step=\"1\" id=\"frIssueTime\" disabled></label></div><p id=\"frIssueHelp\">Automática: se usa la fecha y hora actual de Tepic al facturar.</p>';\n const label=payment.closest('label');if(!label||!label.parentElement)return;label.parentElement.insertBefore(field,label);\n const manual=document.getElementById('frIssueManual'),date=document.getElementById('frIssueDate'),time=document.getElementById('frIssueTime'),help=document.getElementById('frIssueHelp');\n function sync(){const now=nowLocal();let admin=false;try{admin=isAdmin()}catch{};manual.disabled=!admin;if(!admin)manual.checked=false;date.disabled=time.disabled=!manual.checked;date.max=now.slice(0,10);date.min=new Date(Date.parse(now+'Z')-72*3600000).toISOString().slice(0,10);if(!manual.checked){date.value=now.slice(0,10);time.value=now.slice(11,19)}help.textContent=!admin?'Solo el administrador puede cambiar la fecha.':manual.checked?'Selecciona la fecha fiscal que corresponda. Máximo 72 horas; no se permiten fechas futuras.':'Automática: se usa la fecha y hora actual de Tepic al facturar.'}\n manual.addEventListener('change',sync);window.frResetIssueDate=function(){manual.checked=false;sync()};sync();setInterval(sync,1000);\n}\nif(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();\n})();\n</script>"+'</body>');
  return new Response(html,{headers:{...CORS,"Content-Type":"text/html; charset=UTF-8","Cache-Control":"no-store","X-Factura-Rapida-UI":"date-candidate-v2"}});
 }catch(e){console.error(e);return new Response("Interfaz de pruebas no disponible.",{status:503,headers:CORS});}
});