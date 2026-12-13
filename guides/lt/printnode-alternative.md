# „PrintNode“ alternatyva Node.js programoms

Jei iš Node.js serverio spausdinate PDF dokumentus per „PrintNode“, šią integraciją galite perkelti į „CloudPrint“. Jūsų serveris sukuria užduotį per „CloudPrint“ API, o „CloudPrint Agent“ ją perduoda pasirinktam spausdintuvui iš kompiuterio, kuris jau gali juo spausdinti.

[Vadovai kitomis kalbomis](../README.md#printnode)

## Kas keičiasi pereinant nuo „PrintNode“

- „PrintNode“ API raktą, naudojamą su HTTP Basic, pakeiskite naujais „CloudPrint“ API kliento prisijungimo duomenimis. SDK pasirūpina autentifikavimu per OAuth 2.0 Client Credentials.
- Pagal `listPrinters()` rezultatą susiekite kiekvieną spausdintuvą su jo nauju `printer_id` ir išsaugokite šį identifikatorių savo programoje. Seną `printerId` pakeiskite naująja reikšme.
- Jei per „PrintNode“ siuntėte `contentType: 'pdf_base64'` ir `content`, naudokite `createPrintJobFromBase64()` ir perduokite PDF duomenis lauke `body.document_base64`. [„PrintNode“ API dokumentacija (anglų kalba)](https://www.printnode.com/en/docs/api/curl)

Pirmiausia išbandykite perėjimą su vienu spausdintuvu. Kiekvieną užsakymą siųskite per vieną paslaugą, kad pereinamuoju laikotarpiu jis nebūtų išspausdintas dukart.

## Paruoškite spausdintuvą ir įdiekite SDK

1. Susikurkite „CloudPrint“ paskyrą arba prisijunkite prie turimos. Įdiekite „CloudPrint Agent“ kompiuteryje, iš kurio jau galite spausdinti pasirinktu spausdintuvu. Susiekite agentą su paskyra ir patikrinkite, ar spausdintuvas rodomas kaip pasiekiamas.
2. „CloudPrint“ paskyroje sukurkite API kliento prisijungimo duomenis ir suteikite jam `printers:read`, `documents:write`, `print_jobs:write` ir `print_jobs:read` teises. Kliento slaptąjį raktą laikykite tik serveryje.
3. Naudokite Node.js 22 arba naujesnę versiją. Projekto kataloge paleiskite šią komandą.

   ```sh
   npm install @cloudprint/sdk
   ```

## Kaip iš Node.js išspausdinti PDF

Išsaugokite pavyzdį faile `print.mjs` ir nustatykite `CLOUDPRINT_CLIENT_ID` bei `CLOUDPRINT_CLIENT_SECRET`. Paleiskite `node print.mjs` nenustatę `CLOUDPRINT_PRINTER_ID`, kad pamatytumėte spausdintuvų sąrašą. Tada šiam kintamajam priskirkite pasirinkto spausdintuvo `printer_id`, o `CLOUDPRINT_PRINT_KEY` nustatykite į unikalią reikšmę šiai užduočiai. Į darbo katalogą įdėkite nedidelį, spausdinti paruoštą `document.pdf` ir vėl paleiskite `node print.mjs`.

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

Pavyzdys vienu API iškvietimu perduoda failo pavadinimą ir Base64 formatu užkoduotus PDF duomenis. Išsaugokite gautą `print_job_id` ir stebėkite užduotį per `getPrintJob()`. Funkcija grąžina būseną užklausos metu, tad užduotis dar gali laukti eilėje. Būsena `printed` reiškia, kad užduotį priėmė operacinės sistemos spausdinimo eilė.

Jei pateikdami užduotį laiku negavote atsakymo, pakartokite užklausą tuo pačiu idempotentiškumo raktu tik tada, kai failo turinys, jo pavadinimas ir spausdintuvas sutampa. Jei kopiją norite išspausdinti dar kartą, naudokite naują raktą.

Išsamūs perėjimo žingsniai aprašyti [„CloudPrint“ perėjimo nuo „PrintNode“ vadove (anglų kalba)](https://cloudprint.me/docs/migration/printnode/). SDK rasite [npm kataloge](https://www.npmjs.com/package/@cloudprint/sdk).
