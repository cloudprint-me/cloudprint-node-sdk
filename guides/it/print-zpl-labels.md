# Come stampare etichette ZPL da Node.js

Con CloudPrint puoi stampare etichette da un server Node.js inviando comandi ZPL in formato RAW tramite l’API. CloudPrint Agent inoltra il lavoro alla stampante da un computer già configurato per usarla.

[Leggi la guida in un’altra lingua](../README.md#zpl-label-printing)

## Verifica la compatibilità della stampante

Installa CloudPrint Agent, collegalo al tuo account CloudPrint e verifica che l’agente e la stampante risultino online. Nell’elenco delle stampanti, controlla che `capabilities.language_profiles` includa `zpl` e che `endpoint.raw_passthrough_available` sia `true`. Il supporto per ZPL e l’inoltro RAW dipendono dalla stampante e dalla configurazione della coda di stampa.

Con Node.js 22 o successivo, installa l’SDK nel progetto.

```sh
npm install @cloudprint/sdk
```

Crea un client API CloudPrint con i permessi `printers:read`, `documents:write`, `print_jobs:write` e `print_jobs:read`. Conserva il segreto del client sul server.

## Stampa un’etichetta ZPL con codice a barre

Salva l’esempio in `print-zpl.mjs` e imposta `CLOUDPRINT_CLIENT_ID` e `CLOUDPRINT_CLIENT_SECRET`. Esegui `node print-zpl.mjs` senza impostare `CLOUDPRINT_PRINTER_ID` per elencare le stampanti online compatibili con ZPL e RAW. Imposta `CLOUDPRINT_PRINTER_ID` sul `printer_id` scelto e assegna a `CLOUDPRINT_PRINT_KEY` una chiave univoca per il lavoro. Esegui di nuovo `node print-zpl.mjs` per inviare un’etichetta di prova.

Il modello ZPL è incluso nel codice e contiene il testo `CLOUDPRINT DEMO` e il codice a barre Code 128 per `ORDER-1042`. Carica etichette di circa 100 × 50 mm per il modello da 800 × 400 punti a 203 dpi. Se cambi formato o risoluzione, adatta dimensioni e posizioni nel modello. L’SDK invia i byte ZPL codificati in Base64 con `createPrintJobFromBase64()`, `document_format: 'raw'` e `document_raw_language: 'zpl'`.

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

Salva `print_job_id` e controlla lo stato con `getPrintJob()`. Lo stato `printed` indica che la coda del sistema operativo ha accettato il lavoro. Prima di usare l’integrazione in produzione, verifica che sia uscita una sola etichetta e prova a leggere il codice a barre con uno scanner. Se la stampante non compare, controlla agente, coda, profilo ZPL e disponibilità del passaggio RAW. Se la richiesta va in timeout, ripeti l’invio con gli stessi dati e la stessa chiave. Usa una chiave nuova per una ristampa intenzionale.

- [Stampa di etichette via API (in inglese)](https://cloudprint.me/docs/guides/label-printing/)
- [Formati di stampa e linguaggi RAW (in inglese)](https://cloudprint.me/docs/guides/print-formats/)
- [CloudPrint SDK per Node.js su npm](https://www.npmjs.com/package/@cloudprint/sdk)
