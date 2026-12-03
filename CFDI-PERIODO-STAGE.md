# Beta: periodo global y fecha de emisión

No desplegar en producción. Los endpoints de stage conservan la arquitectura actual y no deben usarse para timbrar pruebas reales. La fecha del XML nuevo es la real del servidor; las operaciones globales pueden identificar su periodo. Los XML pendientes conservan su fecha, periodo y huella originales. Validación de periodo: 10 casos ejecutados en JavaScript, 10 correctos. Pendientes: compilación Deno, verificar forma del borrador devuelto, integración con entorno aislado y Finkok DEMO, concurrencia y zona horaria por código postal. El límite de 72 horas no autoriza falsear fechas de generación.

## Revisión 3 de diciembre

Validación ampliada: 14/14 casos correctos, ejecutados sobre una versión JS cotejada con el archivo TypeScript guardado. Se acepta el año actual o el inmediato anterior, sin afirmar que el plazo fiscal permita cualquier operación tardía. Confirmado que el borrador de factura-api contiene client_snapshot.rfc. La beta bloquea explícitamente el timbrado real en ambos endpoints; no se ha desplegado. Falta implementar/verificar un entorno DEMO real, compilación completa y revisión fiscal antes de habilitar el timbrado.