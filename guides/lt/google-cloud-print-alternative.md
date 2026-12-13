# „Google Cloud Print“ alternatyva Node.js programoms

Jei anksčiau PDF dokumentus iš Node.js serverio siuntėte į nuotolinį spausdintuvą per „Google Cloud Print“, šią funkciją galite perkelti į „CloudPrint“ API. Spausdinimo užduotį sukuria jūsų serveris. Ją spausdintuvui perduoda „CloudPrint Agent“, veikiantis kompiuteryje, iš kurio tuo spausdintuvu jau galite spausdinti.

[Skaityti šį vadovą kita kalba](../README.md)

## Kas keičiasi pereinant prie „CloudPrint“

„Google Cloud Print“ palaikymas baigėsi 2021 m. sausį. Pereidami prie „CloudPrint“ atnaujinkite spausdinimo integraciją, sukurkite naujus API prisijungimo duomenis ir senus spausdintuvų identifikatorius pakeiskite „CloudPrint“ identifikatoriais. [Oficialios „Google“ rekomendacijos](https://support.google.com/chrome/a/answer/9633006?hl=lt)

## Prijunkite spausdintuvą ir įdiekite Node.js SDK

1. Susikurkite „CloudPrint“ paskyrą arba prisijunkite prie turimos. Įdiekite „CloudPrint Agent“ kompiuteryje, iš kurio jau galite spausdinti pasirinktu spausdintuvu. Susiekite agentą su paskyra ir patikrinkite, ar paskyroje spausdintuvas rodomas kaip pasiekiamas.
2. Naudokite Node.js 22 arba naujesnę versiją. Projekto kataloge paleiskite šią komandą.

   ```sh
   npm install @cloudprint/sdk
   ```

3. „CloudPrint“ paskyroje sukurkite API kliento prisijungimo duomenis ir suteikite jam `printers:read`, `documents:write`, `print_jobs:write` ir `print_jobs:read` teises. API kliento slaptąjį raktą laikykite serveryje. Spausdintuvo identifikatorių `printer_id` rasite iškvietę `listPrinters()`.

## Kaip iš Node.js nusiųsti PDF į nuotolinį spausdintuvą

Išsaugokite pavyzdį faile `print.mjs` ir nustatykite aplinkos kintamuosius `CLOUDPRINT_CLIENT_ID` bei `CLOUDPRINT_CLIENT_SECRET`. Paleiskite `node print.mjs` nenustatę `CLOUDPRINT_PRINTER_ID`, kad pamatytumėte spausdintuvų sąrašą. Tada šiam kintamajam priskirkite pasirinkto spausdintuvo `printer_id`, o `CLOUDPRINT_PRINT_KEY` nustatykite į unikalią reikšmę šiai spausdinimo užduočiai. Į darbo katalogą įdėkite spausdinti paruoštą failą `document.pdf` ir dar kartą paleiskite `node print.mjs`.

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

`getPrintJob()` grąžina užduoties būseną užklausos metu. Užduotis dar gali laukti eilėje. Būsena `printed` reiškia, kad dokumentą priėmė operacinės sistemos spausdinimo eilė.

Jei pateikdami užduotį nesulaukėte atsakymo per nustatytą laiką, pakartokite užklausą su tuo pačiu `document_id` ir tuo pačiu idempotentiškumo raktu. Gamybinėje aplinkoje abi reikšmes išsaugokite dar prieš pateikdami užduotį, kad užklausą galėtumėte saugiai pakartoti. Paleidę pavyzdį dar kartą su nustatytu `CLOUDPRINT_PRINTER_ID`, įkelsite naują dokumento kopiją.

Išsamūs perėjimo ir sąrankos žingsniai aprašyti [„CloudPrint“ perėjimo vadove (anglų kalba)](https://cloudprint.me/docs/migration/google-cloud-print/). SDK rasite [npm kataloge](https://www.npmjs.com/package/@cloudprint/sdk).
