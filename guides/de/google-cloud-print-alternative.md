# Google Cloud Print ersetzen und PDFs aus Node.js drucken

Wenn Ihre Anwendung bisher über Google Cloud Print gedruckt hat, können Sie den Druck aus dem Node.js-Backend auf den eigenständigen Dienst CloudPrint umstellen. Ihr Server legt den Druckauftrag über die CloudPrint-API an. Der CloudPrint Agent gibt ihn auf einem Rechner vor Ort an den ausgewählten Drucker weiter. Google hat die Unterstützung für Google Cloud Print im Januar 2021 eingestellt. [Hinweise von Google zur Umstellung](https://support.google.com/chrome/a/answer/9633006?hl=de)

[Weitere Sprachen](../README.md)

## Drucker und API-Zugang einrichten

1. Legen Sie ein CloudPrint-Konto an. Installieren Sie den CloudPrint Agent auf einem Rechner, der bereits auf dem gewünschten Drucker drucken kann. Verbinden Sie den Agent mit dem Konto und prüfen Sie, ob der Drucker dort als online angezeigt wird.
2. Erstellen Sie in CloudPrint API-Zugangsdaten für Ihr Backend. Für den Ablauf brauchen Sie die Berechtigungen `printers:read`, `documents:write`, `print_jobs:write` und `print_jobs:read`. Speichern Sie das Client-Secret ausschließlich auf dem Server.
3. Stellen Sie den bisherigen Druckaufruf in Ihrer Anwendung auf das CloudPrint SDK um. Aktualisieren Sie dabei die OAuth-Zugangsdaten und die Zuordnung der gespeicherten Drucker-IDs.

## Eine PDF-Datei aus Node.js senden

Installieren Sie das Paket unter Node.js 22 oder neuer.

```sh
npm install @cloudprint/sdk
```

Speichern Sie den Beispielcode als `print.mjs`. Setzen Sie `CLOUDPRINT_CLIENT_ID` und `CLOUDPRINT_CLIENT_SECRET` auf die Werte Ihres API-Clients und lassen Sie `CLOUDPRINT_PRINTER_ID` zunächst ungesetzt. Starten Sie `node print.mjs`. Das Skript ruft mit `listPrinters()` die verfügbaren Drucker ab und zeigt deren IDs an.

Legen Sie dann eine druckfertige Datei namens `document.pdf` in das Arbeitsverzeichnis. Setzen Sie `CLOUDPRINT_PRINTER_ID` auf die `printer_id` des gewünschten Druckers und `CLOUDPRINT_PRINT_KEY` auf einen eindeutigen Schlüssel für diesen Druckauftrag. Führen Sie `node print.mjs` erneut aus.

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

`getPrintJob()` liefert den aktuellen Status. Direkt nach dem Absenden kann der Auftrag noch auf die Verarbeitung warten. Der Status `printed` bedeutet, dass die Druckwarteschlange des Betriebssystems den Auftrag angenommen hat.

Bleibt die Antwort beim Anlegen eines Auftrags aus, verwenden Sie für einen Wiederholungsversuch dieselben Anfragedaten mit derselben `document_id` und demselben Schlüssel. Bei einem neuen Skriptstart mit gesetzter Drucker-ID lädt das Beispiel die PDF-Datei erneut hoch und erhält eine neue Dokument-ID.

[Vollständige Anleitung zum Umstieg](https://cloudprint.me/de/docs/migration/google-cloud-print/) · [CloudPrint SDK auf npm](https://www.npmjs.com/package/@cloudprint/sdk)
