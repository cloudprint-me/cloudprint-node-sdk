# Imprimer des étiquettes ZPL avec Node.js

Votre application Node.js envoie les commandes ZPL à l’API CloudPrint en mode RAW. CloudPrint Agent les transmet à l’imprimante d’étiquettes depuis un ordinateur déjà configuré pour imprimer sur ce périphérique.

[Lire ce guide dans une autre langue](../README.md#zpl-label-printing)

## Vérifier la compatibilité de l’imprimante

Créez un compte CloudPrint. Installez CloudPrint Agent sur l’ordinateur qui a accès à l’imprimante, associez-le à votre compte et vérifiez que l’agent et l’imprimante sont en ligne. Dans la liste renvoyée par l’API, recherchez un profil `zpl` dans `capabilities.language_profiles` et vérifiez que `endpoint.raw_passthrough_available` vaut `true`. Vérifiez ces deux critères sur votre imprimante Zebra ou sur tout autre modèle compatible ZPL.

Utilisez Node.js 22 ou une version ultérieure.

```sh
npm install @cloudprint/sdk
```

Créez un client API CloudPrint avec les autorisations `printers:read`, `documents:write`, `print_jobs:write` et `print_jobs:read`. Conservez le secret client côté serveur.

## Imprimer une étiquette avec un code-barres Code 128

Enregistrez l’exemple sous `print-zpl.mjs`. Définissez `CLOUDPRINT_CLIENT_ID` et `CLOUDPRINT_CLIENT_SECRET`, puis lancez `node print-zpl.mjs` sans définir `CLOUDPRINT_PRINTER_ID` pour lister les imprimantes compatibles en ligne.

Renseignez `CLOUDPRINT_PRINTER_ID` avec le `printer_id` choisi et attribuez à cette tâche une clé unique via `CLOUDPRINT_PRINT_KEY`. Chargez des étiquettes d’environ 100 × 50 mm pour une imprimante à 203 ppp, puis relancez `node print-zpl.mjs` pour envoyer une étiquette de test.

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

Le script contient le modèle ZPL de 800 × 400 points avec le texte `CLOUDPRINT DEMO` et un code-barres pour `ORDER-1042`. Aucun fichier ZPL local n’est nécessaire. Adaptez les dimensions et les positions dans le modèle si le support ou la résolution change. `createPrintJobFromBase64()` transmet les octets du ZPL encodés en Base64 avec `document_format: 'raw'` et `document_raw_language: 'zpl'`.

Conservez le `print_job_id` pour suivre la tâche avec `getPrintJob()`. L’état `printed` indique que la file d’impression du système a accepté la tâche. Avant le déploiement, contrôlez l’étiquette imprimée et scannez le code-barres. Si aucune imprimante n’apparaît, vérifiez l’agent, la file d’impression, le profil ZPL et le mode RAW.

Si l’envoi expire, renvoyez les mêmes données avec la même clé. Pour une nouvelle impression volontaire, utilisez une nouvelle clé.

[Imprimer des étiquettes avec CloudPrint (en anglais)](https://cloudprint.me/docs/guides/label-printing/) · [Formats et langages d’impression RAW (en anglais)](https://cloudprint.me/docs/guides/print-formats/) · [SDK Node.js sur npm](https://www.npmjs.com/package/@cloudprint/sdk)
