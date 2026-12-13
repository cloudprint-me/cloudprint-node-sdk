# PrintNode-Alternative für Node.js

Wenn Ihr Node.js-Backend PDF-Dateien über PrintNode druckt, können Sie den Druckablauf auf CloudPrint umstellen. Ihr Server legt den Druckauftrag über die CloudPrint-API an. Der CloudPrint Agent leitet ihn von einem Rechner vor Ort an den ausgewählten Drucker weiter.

[Weitere Sprachen und Anleitungen](../README.md#printnode)

## Von PrintNode zu CloudPrint wechseln

- **Anmeldung an der API.** Ersetzen Sie den PrintNode-API-Schlüssel für HTTP Basic durch Zugangsdaten für einen CloudPrint-API-Client. Das SDK übernimmt die Anmeldung per OAuth 2.0 mit Client Credentials.
- **Druckerzuordnung.** Ermitteln Sie mit `listPrinters()` die CloudPrint-`printer_id`. Ersetzen Sie damit in der Anwendung die bisherige PrintNode-`printerId`.
- **PDF-Daten.** Wenn Sie bisher `contentType: pdf_base64` und `content` übergeben haben, verwenden Sie jetzt `createPrintJobFromBase64()` mit `body.document_base64`. [PrintNode-API-Referenz (Englisch)](https://www.printnode.com/en/docs/api/curl)

Testen Sie die Umstellung zuerst mit einem Drucker. Schicken Sie jeden Auftrag während des Wechsels nur über einen Anbieter. So vermeiden Sie doppelte Ausdrucke.

## Drucker und Zugangsdaten einrichten

Sie brauchen ein CloudPrint-Konto und Node.js 22 oder neuer. Installieren Sie den CloudPrint Agent auf einem Rechner, der bereits auf dem gewünschten Drucker drucken kann. Verbinden Sie den Agent mit dem Konto und prüfen Sie, ob der Drucker online ist. Geben Sie Ihrem API-Client die Berechtigungen `printers:read`, `documents:write`, `print_jobs:write` und `print_jobs:read`. Bewahren Sie das Client-Secret ausschließlich auf dem Server auf.

```sh
npm install @cloudprint/sdk
```

## PDF aus Node.js drucken

Speichern Sie den Beispielcode als `print.mjs`. Setzen Sie `CLOUDPRINT_CLIENT_ID` und `CLOUDPRINT_CLIENT_SECRET` und starten Sie `node print.mjs` zunächst ohne `CLOUDPRINT_PRINTER_ID`. Das Skript listet die verfügbaren Drucker auf.

Setzen Sie `CLOUDPRINT_PRINTER_ID` auf die gewünschte `printer_id` und `CLOUDPRINT_PRINT_KEY` auf einen eindeutigen Schlüssel für den Druckauftrag. Legen Sie eine kleine druckfertige Datei namens `document.pdf` ins Arbeitsverzeichnis und starten Sie erneut `node print.mjs`. Das Skript sendet Dateiname und Base64-Daten in einer Anfrage und liest danach mit `getPrintJob()` den aktuellen Status.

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

Wenn die Anfrage zum Anlegen eines Auftrags wegen eines Timeouts unbeantwortet bleibt, wiederholen Sie sie mit demselben Schlüssel nur bei identischem Dateiinhalt, Dateinamen und Drucker. Für einen bewusst neuen Druckauftrag verwenden Sie einen neuen Schlüssel. Speichern Sie die zurückgegebene `print_job_id` für weitere Statusabfragen. Ein Auftrag kann zunächst `pending` sein. Bei `printed` hat die Druckwarteschlange des Betriebssystems den Auftrag angenommen.

[Vollständige Anleitung zum Umstieg](https://cloudprint.me/de/docs/migration/printnode/) · [CloudPrint SDK auf npm](https://www.npmjs.com/package/@cloudprint/sdk)
