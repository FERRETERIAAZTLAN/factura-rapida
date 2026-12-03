export function validateGlobalPeriod(input: unknown,isGlobal: boolean,nowLocal: string){
 if(input==null)return isGlobal?{month:nowLocal.slice(0,7),periodicity:"01"}:null;
 if(!isGlobal||typeof input!=="object"||Array.isArray(input))throw Error("El periodo solo aplica a público en general.");
 const {month,periodicity}=input as Record<string, unknown>;
 if(typeof month!=="string"||!/^\d{4}-(0[1-9]|1[0-2])$/.test(month)||month>nowLocal.slice(0,7))throw Error("Mes inválido o futuro.");
 if(typeof periodicity!=="string"||!["01","02","04"].includes(periodicity))throw Error("Periodicidad inválida.");
 const year=Number(nowLocal.slice(0,4)),selected=Number(month.slice(0,4));
 if(selected!==year&&!(selected===year-1&&nowLocal.slice(5,7)==="01"))throw Error("Año del periodo no admitido.");
 return {month,periodicity};
}
