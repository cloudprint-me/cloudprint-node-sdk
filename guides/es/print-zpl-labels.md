# Cómo imprimir etiquetas ZPL desde Node.js

Con el SDK de CloudPrint puedes enviar comandos ZPL desde tu servidor Node.js a una impresora de etiquetas. La API recibe los comandos como datos RAW y CloudPrint Agent los entrega a la impresora desde un equipo que ya puede imprimir en ella.

[Leer esta guía en otro idioma](../README.md#zpl-label-printing)

## Prepara la impresora y las credenciales

1. Crea una cuenta de CloudPrint e instala CloudPrint Agent en el equipo que usa la impresora. Vincula el agente a tu cuenta y comprueba que tanto el agente como la impresora aparezcan en línea.
2. Verifica que `capabilities.language_profiles` incluya `zpl` y que `endpoint.raw_passthrough_available` sea `true`. La compatibilidad con el envío directo de comandos RAW depende de la impresora y de su cola de impresión.
3. Usa Node.js 22 o posterior. Crea un cliente de API con los permisos `printers:read`, `documents:write`, `print_jobs:write` y `print_jobs:read`. Guarda el secreto en el servidor e instala el SDK.

   ```sh
   npm install @cloudprint/sdk
   ```

## Imprime una etiqueta ZPL con código de barras

Guarda el ejemplo como `print-zpl.mjs` y configura `CLOUDPRINT_CLIENT_ID` y `CLOUDPRINT_CLIENT_SECRET`. Ejecuta `node print-zpl.mjs` sin definir `CLOUDPRINT_PRINTER_ID` para listar las impresoras en línea compatibles con ZPL y RAW. Asigna el `printer_id` elegido a `CLOUDPRINT_PRINTER_ID` y una clave única para ese trabajo a `CLOUDPRINT_PRINT_KEY`. Ejecuta `node print-zpl.mjs` otra vez para enviar una etiqueta de prueba.

La plantilla incluida mide 800 × 400 puntos, unos 100 × 50 mm a 203 ppp. Contiene el texto `CLOUDPRINT DEMO` y un código de barras Code 128 para `ORDER-1042`. Carga etiquetas del tamaño correspondiente y ajusta las dimensiones y las posiciones si usas otro tamaño o resolución. `createPrintJobFromBase64()` envía los comandos ZPL codificados en Base64 con `document_format: 'raw'` y `document_raw_language: 'zpl'`.

```js
import { CloudPrintClient } from '@cloudprint/sdk';

const {
  CLOUDPRINT_CLIENT_ID: clientId,
  CLOUDPRINT_CLIENT_SECRET: clientSecret,
  CLOUDPRINT_PRINTER_ID: printerId,
  CLOUDPRINT_PRINT_KEY: printKey,
} = process.env;

const client = new CloudPrintClient({
  auth: {
    type: 'clientCredentials',
    clientId,
    clientSecret,
    scopes: ['printers:read', 'documents:write', 'print_jobs:write', 'print_jobs:read'],
  },
});

if (!printerId) {
  const { printers } = await client.listPrinters({ query: { limit: 100 } });
  const compatible = printers.filter((printer) =>
    printer.status === 'online' &&
    printer.agent_status === 'online' &&
    printer.endpoint.raw_passthrough_available &&
    printer.capabilities.language_profiles.some(({ language }) => language === 'zpl'),
  );
  console.table(compatible.map(({ printer_id, name }) => ({ printer_id, name })));
} else {
  if (!printKey) throw new Error('Set CLOUDPRINT_PRINT_KEY before printing.');

  const zpl = [
    '^XA',
    '^PW800',
    '^LL400',
    '^FO40,50^A0N,36,36^FDCLOUDPRINT DEMO^FS',
    '^FO40,112^BY2^BCN,96,Y,N,N^FD>:ORDER-1042^FS',
    '^PQ1',
    '^XZ',
  ].join('\n');

  const { print_job_id } = await client.createPrintJobFromBase64({
    body: {
      printer_id: printerId,
      document_base64: Buffer.from(zpl, 'ascii').toString('base64'),
      document_filename: 'test-label.zpl',
      document_format: 'raw',
      document_raw_language: 'zpl',
    },
    idempotencyKey: printKey,
  });
  console.log({ print_job_id });

  const { status } = await client.getPrintJob({ printJobId: print_job_id });
  console.log({ status });
}
```

Si la impresora no aparece en la lista, revisa si el agente está conectado y si la cola admite ZPL en RAW.

Guarda el `print_job_id` y consulta el estado con `getPrintJob()`. El estado `printed` indica que la cola de impresión aceptó el trabajo. Antes de pasar a producción, revisa la etiqueta impresa y escanea el código de barras. Si se agota el tiempo de espera al enviar el trabajo, reinténtalo con los mismos datos y la misma clave. Usa una clave nueva para volver a imprimir de forma intencional.

[Guía de impresión de etiquetas](https://cloudprint.me/es/docs/guides/label-printing/) · [Formatos de impresión y lenguajes RAW](https://cloudprint.me/es/docs/guides/print-formats/) · [SDK para Node.js en npm](https://www.npmjs.com/package/@cloudprint/sdk)
