# Alternative à Google Cloud Print pour Node.js

Si votre application Node.js utilisait Google Cloud Print pour imprimer des PDF à distance, vous pouvez reprendre ce flux d’impression avec l’API CloudPrint. Votre serveur crée la tâche d’impression. CloudPrint Agent la transmet ensuite à l’imprimante depuis un ordinateur déjà configuré pour l’utiliser.

[Lire ce guide dans une autre langue](../README.md)

## Ce qui change lors de la migration

Google a mis fin à la prise en charge de Google Cloud Print en janvier 2021. Pour passer à CloudPrint, adaptez votre code d’impression, créez de nouveaux identifiants d’accès à l’API et remplacez les anciens identifiants d’imprimante par ceux de CloudPrint. [Guide de migration de Google](https://support.google.com/chrome/a/answer/9633006?hl=fr)

## Connecter une imprimante et installer le SDK Node.js

1. Créez un compte CloudPrint ou connectez-vous. Installez CloudPrint Agent sur un ordinateur depuis lequel vous pouvez déjà utiliser l’imprimante cible. Associez l’agent à votre compte et vérifiez que l’imprimante apparaît en ligne.
2. Utilisez Node.js 22 ou une version ultérieure. Exécutez la commande suivante dans votre projet.

   ```sh
   npm install @cloudprint/sdk
   ```

3. Créez les identifiants du client API dans votre compte CloudPrint avec les autorisations `printers:read`, `documents:write`, `print_jobs:write` et `print_jobs:read`. Conservez le secret client côté serveur. Utilisez `listPrinters()` pour récupérer le `printer_id` de votre imprimante dans CloudPrint.

## Imprimer un PDF à distance avec Node.js

Enregistrez l’exemple sous `print.mjs`. Définissez `CLOUDPRINT_CLIENT_ID` et `CLOUDPRINT_CLIENT_SECRET`, laissez `CLOUDPRINT_PRINTER_ID` non définie, puis lancez `node print.mjs` pour afficher les imprimantes disponibles.

Placez un PDF prêt à imprimer dans votre répertoire de travail sous le nom `document.pdf`. Renseignez `CLOUDPRINT_PRINTER_ID` avec le `printer_id` de l’imprimante choisie et définissez une valeur `CLOUDPRINT_PRINT_KEY` unique pour cette tâche. Relancez `node print.mjs` pour envoyer le PDF à l’imprimante.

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

La méthode `getPrintJob()` renvoie l’état de la tâche au moment de la consultation. Celle-ci peut encore être en attente. L’état `printed` indique que le gestionnaire d’impression du système d’exploitation a accepté le document.

Si la requête de création d’une tâche expire, renvoyez cette même requête avec le même `document_id` et la même clé d’idempotence. En production, enregistrez ces deux valeurs avant l’envoi pour pouvoir réessayer la requête. Chaque nouvelle exécution de l’exemple avec `CLOUDPRINT_PRINTER_ID` définie envoie le PDF à l’API et récupère un nouvel identifiant de document.

Pour les étapes détaillées de configuration et de migration, consultez le [guide CloudPrint en anglais](https://cloudprint.me/docs/migration/google-cloud-print/). Le [SDK Node.js est disponible sur npm](https://www.npmjs.com/package/@cloudprint/sdk).
