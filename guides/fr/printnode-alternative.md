# Alternative à PrintNode pour Node.js

CloudPrint permet d’imprimer des PDF à distance depuis un serveur Node.js. Votre application crée une tâche via l’API CloudPrint. CloudPrint Agent l’envoie à l’imprimante choisie depuis un ordinateur déjà configuré pour l’utiliser.

[Lire ce guide dans une autre langue](../README.md#printnode)

## Migrer depuis PrintNode

- Remplacez la clé API PrintNode utilisée avec l’authentification HTTP Basic par des identifiants de client API CloudPrint. Le SDK obtient le jeton OAuth 2.0 avec le flux Client Credentials.
- Remplacez chaque `printerId` PrintNode par le `printer_id` renvoyé par `listPrinters()` dans CloudPrint.
- Si votre intégration envoie un PDF avec `contentType` à `pdf_base64`, transmettez la valeur de `content` dans `body.document_base64` via `createPrintJobFromBase64()`.

Commencez par une seule imprimante et acheminez chaque tâche par un seul service pendant la bascule pour éviter les doubles impressions. [Référence de l’API PrintNode (en anglais)](https://www.printnode.com/en/docs/api/curl)

## Installer le SDK et connecter l’imprimante

Créez un compte CloudPrint. Installez CloudPrint Agent sur l’ordinateur qui a accès à l’imprimante, associez-le à votre compte et vérifiez que l’imprimante est en ligne. Utilisez Node.js 22 ou une version ultérieure.

```sh
npm install @cloudprint/sdk
```

Créez un client API CloudPrint avec les autorisations `printers:read`, `documents:write`, `print_jobs:write` et `print_jobs:read`. Conservez le secret client côté serveur.

## Imprimer un PDF avec Node.js

Enregistrez l’exemple sous `print.mjs`. Définissez `CLOUDPRINT_CLIENT_ID` et `CLOUDPRINT_CLIENT_SECRET`, puis lancez `node print.mjs` sans définir `CLOUDPRINT_PRINTER_ID` pour lister les imprimantes.

Placez un petit PDF prêt à imprimer dans le répertoire de travail sous le nom `document.pdf`. Renseignez `CLOUDPRINT_PRINTER_ID` avec le `printer_id` choisi et attribuez une clé unique à cette tâche via `CLOUDPRINT_PRINT_KEY`. Relancez `node print.mjs`.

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

L’exemple transmet le nom du fichier et le PDF encodé en Base64 dans une même requête. Enregistrez le `print_job_id` renvoyé pour consulter l’état de la tâche avec `getPrintJob()`. Elle peut être encore en attente. L’état `printed` indique que le gestionnaire d’impression du système a accepté le document.

Si l’envoi expire, renvoyez la même requête avec la même clé uniquement si le contenu, le nom du fichier et l’imprimante sont identiques. Pour lancer une nouvelle impression, utilisez une nouvelle clé.

[Guide de migration CloudPrint (en anglais)](https://cloudprint.me/docs/migration/printnode/) · [SDK Node.js sur npm](https://www.npmjs.com/package/@cloudprint/sdk)
