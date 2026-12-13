# Alternativa a PrintNode per stampare da Node.js

Per migrare da PrintNode, fai creare al server Node.js i lavori di stampa tramite l’API di CloudPrint. CloudPrint Agent li invia alla stampante scelta da un computer già configurato per usarla.

[Tutte le guide e le lingue disponibili](../README.md#printnode)

## Come migrare da PrintNode a CloudPrint

- **Autenticazione.** Passa dalla chiave API di PrintNode usata con HTTP Basic alle credenziali di un nuovo client API CloudPrint. L’SDK ottiene il token tramite OAuth 2.0 Client Credentials.
- **Stampante.** Sostituisci il `printerId` di PrintNode con il `printer_id` restituito da `listPrinters()` e salva il nuovo ID nella configurazione.
- **Documento.** In PrintNode invii `contentType: 'pdf_base64'` e i dati in `content`. Con l’SDK di CloudPrint, chiama `createPrintJobFromBase64()` e passa il PDF in `body.document_base64`. [Riferimento API di PrintNode (in inglese)](https://www.printnode.com/en/docs/api/curl)

Prova il passaggio su una sola stampante. Durante la migrazione, assegna ogni ordine a un solo servizio di stampa per evitare duplicati.

## Collega la stampante e installa l’SDK

1. Crea un account CloudPrint o accedi al tuo account. Installa CloudPrint Agent su un computer da cui puoi già stampare, collegalo all’account e verifica che la stampante risulti online.
2. Usa Node.js 22 o una versione successiva e installa l’SDK nel progetto.

   ```sh
   npm install @cloudprint/sdk
   ```

3. Crea le credenziali del client API con i permessi `printers:read`, `documents:write`, `print_jobs:write` e `print_jobs:read`. Conserva il segreto del client sul server.

## Come stampare un PDF da Node.js

Copia l’esempio in `print.mjs` e imposta `CLOUDPRINT_CLIENT_ID` e `CLOUDPRINT_CLIENT_SECRET`. Esegui `node print.mjs` senza impostare `CLOUDPRINT_PRINTER_ID` per vedere le stampanti disponibili.

Imposta `CLOUDPRINT_PRINTER_ID` con il `printer_id` scelto e `CLOUDPRINT_PRINT_KEY` con una chiave univoca per il lavoro. Salva un piccolo PDF pronto per la stampa come `document.pdf` nella directory di lavoro e riesegui `node print.mjs`. L’esempio invia nome e contenuto Base64 del file in un’unica richiesta, poi legge lo stato con `getPrintJob()`.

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
  const { print_job_id } = await client.createPrintJobFromBase64({
    body: {
      printer_id: printerId,
      document_base64: file.toString('base64'),
      document_filename: 'document.pdf',
    },
    idempotencyKey: printKey,
  });
  console.log({ print_job_id });

  const { status } = await client.getPrintJob({ printJobId: print_job_id });
  console.log({ status });
}
```

Salva il `print_job_id` per controllare lo stato in seguito. Il lavoro può trovarsi ancora in coda. Lo stato `printed` indica che lo spooler di stampa del sistema operativo ha accettato il documento.

Se l’invio va in timeout, usa la stessa chiave di idempotenza per ripetere la richiesta con gli stessi dati, inclusi il contenuto del PDF, il nome del file e la stampante. Per una nuova stampa, usa una nuova chiave.

[Guida completa alla migrazione (in inglese)](https://cloudprint.me/docs/migration/printnode/) · [SDK per Node.js su npm](https://www.npmjs.com/package/@cloudprint/sdk)
