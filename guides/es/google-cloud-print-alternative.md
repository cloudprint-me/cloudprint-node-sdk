# Alternativa a Google Cloud Print para imprimir desde Node.js

Google retiró Google Cloud Print en enero de 2021. Si tu aplicación necesita seguir enviando PDF a una impresora remota, puedes usar CloudPrint, un servicio independiente que combina una API de servidor con un agente instalado en el equipo que imprime. [Aviso de Google](https://support.google.com/chrome/a/answer/9633006?hl=es)

[Leer en otro idioma](../README.md)

Para migrar, sustituye en tu backend las llamadas a la API de Google, crea credenciales OAuth para CloudPrint y guarda el nuevo `printer_id` de cada impresora. Tu aplicación envía el documento a la API y CloudPrint Agent lo entrega a la impresora elegida.

## Prepara tu cuenta y tu impresora

1. Crea una cuenta de CloudPrint. Instala CloudPrint Agent en un equipo que ya pueda imprimir en la impresora de destino. Vincula el agente a tu cuenta y comprueba que la impresora aparezca en línea.
2. Crea credenciales de API con los permisos `printers:read`, `documents:write`, `print_jobs:write` y `print_jobs:read`. Guarda el secreto de cliente en el servidor.
3. Usa Node.js 22 o posterior e instala el SDK.

```sh
npm install @cloudprint/sdk
```

## Imprime un PDF desde Node.js

Guarda este ejemplo como `print.mjs` y ejecútalo en dos pasos.

1. Define `CLOUDPRINT_CLIENT_ID` y `CLOUDPRINT_CLIENT_SECRET`, y deja `CLOUDPRINT_PRINTER_ID` sin definir. Ejecuta `node print.mjs` para ver las impresoras disponibles.
2. Pon el `printer_id` de la impresora elegida en `CLOUDPRINT_PRINTER_ID` y asigna a `CLOUDPRINT_PRINT_KEY` una clave única para este trabajo. Coloca `document.pdf` en el directorio desde el que ejecutas el script y vuelve a ejecutar `node print.mjs` para enviar el PDF a la impresora.

```js
import { readFile } from 'node:fs/promises';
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
  const { printers } = await client.listPrinters();
  console.table(printers.map(({ printer_id, name, status }) => ({ printer_id, name, status })));
} else {
  if (!printKey) throw new Error('Set CLOUDPRINT_PRINT_KEY before printing.');

  const file = await readFile('./document.pdf');
  const { document_id } = await client.uploadDocument({
    body: { file, filename: 'document.pdf' },
  });
  console.log({ document_id });

  const { print_job_id } = await client.createPrintJob({
    body: { printer_id: printerId, document_id },
    idempotencyKey: printKey,
  });
  console.log({ print_job_id });

  const { status } = await client.getPrintJob({ printJobId: print_job_id });
  console.log({ status });
}
```

La primera consulta con `getPrintJob()` puede mostrar que el trabajo sigue en cola. El estado `printed` indica que el servicio de impresión del sistema operativo aceptó el trabajo.

Si una solicitud de creación queda sin respuesta, conserva el `document_id` de la primera carga y reenvía la misma solicitud con la misma clave. Cada nueva ejecución con `CLOUDPRINT_PRINTER_ID` definido vuelve a cargar el PDF y obtiene otro `document_id`.

- [Guía de migración desde Google Cloud Print](https://cloudprint.me/es/docs/migration/google-cloud-print/)
- [CloudPrint SDK para Node.js en npm](https://www.npmjs.com/package/@cloudprint/sdk)
