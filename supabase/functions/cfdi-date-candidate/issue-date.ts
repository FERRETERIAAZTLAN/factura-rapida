export function validateIssueDate(input: unknown,nowLocal: string,postalCode: unknown){
 if(input==null||input==="")return nowLocal;
 if(typeof input!=="string"||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}$/.test(input))throw Error("Fecha y hora inválidas.");
 if(!/^63[01]\d{2}$/.test(String(postalCode)))throw Error("La fecha manual solo está habilitada para códigos postales de Tepic en esta beta.");
 const t=Date.parse(input+"Z"),n=Date.parse(nowLocal+"Z");
 if(!Number.isFinite(t)||new Date(t).toISOString().slice(0,19)!==input||!Number.isFinite(n))throw Error("Fecha y hora inválidas.");
 if(t>n)throw Error("No se permite una fecha futura.");
 if(n-t>=72*3600000)throw Error("La fecha está fuera del margen de 72 horas.");
 return input;
}
