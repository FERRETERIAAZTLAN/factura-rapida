// Solo comprueba el constructor puro del XML; no inicia Deno.serve ni llama a un PAC.
import { validateGlobalPeriod } from "../supabase/functions/cfdi-period-stage/period.ts";
const source=await Deno.readTextFile(new URL("../supabase/functions/cfdi-period-stage/index.ts",import.meta.url));
const defs=source.split("\n").filter(l=>/^function (buildXml|conceptXml|taxesXml|xe)|^const fmt|^const num/.test(l));
if(defs.length!==6)throw Error("Cambió el constructor del XML; revisar la prueba");
const js=defs.join("\n").replace(/:ReturnType<typeof validateGlobalPeriod>/g,"").replace(/:(?:unknown|any|string|number)\b/g,"");
const build=new Function(js+"\nreturn buildXml;")();
const payload={FormaPago:"01",SubTotal:100,Total:116,TipoDeComprobante:"I",Exportacion:"01",MetodoPago:"PUE",LugarExpedicion:"63000",Emisor:{Rfc:"AAA010101AAA",Nombre:"EMISOR PRUEBA",RegimenFiscal:"601"},Receptor:{Rfc:"XAXX010101000",Nombre:"PUBLICO EN GENERAL",DomicilioFiscalReceptor:"63000",RegimenFiscalReceptor:"616",UsoCFDI:"S01"},Conceptos:[{ClaveProdServ:"01010101",Cantidad:1,ClaveUnidad:"ACT",Descripcion:"PRUEBA & SIMULACION",ValorUnitario:100,Importe:100,ObjetoImp:"02",Impuestos:{Traslados:[{Base:100,Impuesto:"002",TipoFactor:"Tasa",TasaOCuota:0.16,Importe:16}]}}],Impuestos:{TotalImpuestosTrasladados:16,Traslados:[{Base:100,Impuesto:"002",TipoFactor:"Tasa",TasaOCuota:0.16,Importe:16}]}};
const now="2026-12-03T16:19:00",period=validateGlobalPeriod({month:"2026-11",periodicity:"04"},true,now);
const x=build(payload,"TEST",1,now,period),y=build({...payload,Receptor:{...payload.Receptor,Rfc:"AAA010101AAA"}},"TEST",2,now,null);
const checks:[string,boolean][]=[["Fecha real",x.includes('Fecha="'+now+'"')],["Periodo noviembre",x.includes('<cfdi:InformacionGlobal Periodicidad="04" Meses="11" Año="2026"/>')],["Total",x.includes('Total="116.00"')],["Escapar XML",x.includes("PRUEBA &amp; SIMULACION")],["IVA",x.includes('TasaOCuota="0.160000"')],["Factura individual",!y.includes("<cfdi:InformacionGlobal")],["Sin sello",x.includes('Sello=""')],["Sin timbre",!x.includes("TimbreFiscalDigital")]];
for(const [name,ok] of checks)Deno.test(name,()=>{if(!ok)throw Error("Falló: "+name)});
