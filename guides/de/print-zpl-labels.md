# ZPL-Etiketten mit Node.js drucken

Mit dem CloudPrint SDK können Sie ein ZPL-Etikett mit Barcode aus Ihrem Node.js-Backend an einen entfernten Etikettendrucker senden. Ihre Anwendung bereitet die ZPL-Befehle vor und übermittelt sie als RAW-Daten an die CloudPrint-API. Der CloudPrint Agent gibt den Auftrag auf einem Computer mit Zugriff auf den Drucker weiter.

[Anleitung in einer anderen Sprache lesen](../README.md#zpl-label-printing)

## Drucker anschließen und SDK installieren

1. Melden Sie sich bei CloudPrint an und installieren Sie den CloudPrint Agent auf einem Computer, von dem aus Sie bereits auf dem Etikettendrucker drucken können. Verbinden Sie den Agent mit Ihrem Konto. Der Agent und der Drucker müssen online sein.
2. Prüfen Sie die gemeldeten Druckerfunktionen. Unter `capabilities.language_profiles` muss `zpl` stehen, und `endpoint.raw_passthrough_available` muss `true` sein. Prüfen Sie beides auch bei einem Zebra-Drucker.
3. Erstellen Sie API-Zugangsdaten mit `printers:read`, `documents:write`, `print_jobs:write` und `print_jobs:read`. Bewahren Sie das Client-Geheimnis auf dem Server auf. Installieren Sie das SDK in einem Projekt mit Node.js 22 oder neuer.

   ```sh
   npm install @cloudprint/sdk
   ```

## Ein ZPL-Etikett mit Code-128-Barcode drucken

Speichern Sie das Beispiel als `print-zpl.mjs` und setzen Sie `CLOUDPRINT_CLIENT_ID` und `CLOUDPRINT_CLIENT_SECRET`. Lassen Sie `CLOUDPRINT_PRINTER_ID` zunächst frei und führen Sie `node print-zpl.mjs` aus. Das Skript listet erreichbare ZPL-Drucker mit RAW-Durchleitung auf.

Übernehmen Sie die gewählte `printer_id` in `CLOUDPRINT_PRINTER_ID` und setzen Sie `CLOUDPRINT_PRINT_KEY` auf einen eindeutigen Schlüssel für diesen Auftrag. Führen Sie `node print-zpl.mjs` erneut aus. Die Vorlage ist im Skript enthalten. Sie druckt `CLOUDPRINT DEMO` und einen Code-128-Barcode für `ORDER-1042` auf 800 × 400 Druckpunkten. Bei 203 dpi entspricht das ungefähr 100 × 50 mm. Legen Sie passendes Etikettenmaterial ein und passen Sie bei anderen Maßen oder einer anderen Auflösung die Vorlage an.

`createPrintJobFromBase64()` überträgt die Base64-kodierten ZPL-Daten mit `document_format: 'raw'` und `document_raw_language: 'zpl'`.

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

Speichern Sie die zurückgegebene `print_job_id` und fragen Sie den Status mit `getPrintJob()` ab. Bei `printed` hat die Druckwarteschlange des Betriebssystems den Auftrag angenommen. Prüfen Sie vor dem Einsatz einen Testdruck und scannen Sie den Barcode. Fehlt der Drucker in der Liste, prüfen Sie Agent, Warteschlange, ZPL-Profil und RAW-Durchleitung.

Bleibt die Antwort beim Senden aus, wiederholen Sie die Anfrage mit denselben Daten und demselben Schlüssel. Verwenden Sie für einen beabsichtigten weiteren Druck einen neuen Schlüssel.

[Etiketten über die CloudPrint-API drucken](https://cloudprint.me/de/docs/guides/label-printing/) · [Druckformate und RAW-Druckersprachen](https://cloudprint.me/de/docs/guides/print-formats/) · [CloudPrint SDK auf npm](https://www.npmjs.com/package/@cloudprint/sdk)
