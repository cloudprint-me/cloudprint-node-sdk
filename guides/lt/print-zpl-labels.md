# ZPL etikečių spausdinimas iš Node.js

Su „CloudPrint“ SDK galite iš Node.js serverio nusiųsti etiketę su brūkšniniu kodu į nuotolinį ZPL spausdintuvą. Programa pateikia paruoštas ZPL komandas „CloudPrint“ API kaip RAW duomenis. „CloudPrint Agent“ perduoda užduotį spausdintuvui iš kompiuterio, kuriame jau galima juo spausdinti.

[Skaityti šį vadovą kita kalba](../README.md#zpl-label-printing)

## Patikrinkite, ar spausdintuvas palaiko ZPL ir RAW spausdinimą

Susikurkite „CloudPrint“ paskyrą arba prisijunkite prie turimos. Įdiekite „CloudPrint Agent“ kompiuteryje, iš kurio galite spausdinti pasirinktu spausdintuvu, ir susiekite agentą su paskyra. Patikrinkite, ar agentas ir spausdintuvas pasiekiami.

Suderinamumą tikrinkite pagal API duomenis. Sąraše `capabilities.language_profiles` turi būti įrašas su `language: 'zpl'`, o `endpoint.raw_passthrough_available` reikšmė turi būti `true`.

## Įdiekite SDK ir išspausdinkite bandomąją etiketę

Naudokite Node.js 22 arba naujesnę versiją. Projekto kataloge įdiekite paketą.

```sh
npm install @cloudprint/sdk
```

Sukurkite „CloudPrint“ API kliento prisijungimo duomenis ir suteikite jam `printers:read`, `documents:write`, `print_jobs:write` ir `print_jobs:read` teises. Kliento slaptąjį raktą laikykite serveryje.

1. Išsaugokite pavyzdį faile `print-zpl.mjs` ir nustatykite `CLOUDPRINT_CLIENT_ID` bei `CLOUDPRINT_CLIENT_SECRET`. Paleiskite `node print-zpl.mjs` nenustatę `CLOUDPRINT_PRINTER_ID`. Pavyzdys parodys pasiekiamus spausdintuvus, palaikančius ZPL ir tiesioginį RAW duomenų perdavimą. Jei reikiamo spausdintuvo sąraše nėra, patikrinkite agentą, spausdinimo eilę ir abu suderinamumo laukus.
2. Priskirkite pasirinkto spausdintuvo `printer_id` kintamajam `CLOUDPRINT_PRINTER_ID`, o šiai užduočiai skirtą unikalų idempotentiškumo raktą įrašykite į `CLOUDPRINT_PRINT_KEY`. Įdėkite tinkamo dydžio etiketes ir dar kartą paleiskite `node print-zpl.mjs`.

Pavyzdyje jau įrašytas 800 × 400 taškų šablonas. Esant 203 dpi raiškai etiketė bus maždaug 100 × 50 mm. Joje yra užrašas `CLOUDPRINT DEMO` ir „Code 128“ brūkšninis kodas su reikšme `ORDER-1042`. Jei naudojate kitokio dydžio etiketes arba kitą spausdintuvo raišką, pakoreguokite šablono matmenis ir elementų koordinates.

Metodas `createPrintJobFromBase64()` siunčia Base64 formatu užkoduotus ZPL baitus. Užduotyje nurodomi `document_format: 'raw'` ir `document_raw_language: 'zpl'`.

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

Išsaugokite `print_job_id` ir tikrinkite būseną per `getPrintJob()`. Būsena `printed` reiškia, kad užduotį priėmė operacinės sistemos spausdinimo eilė. Prieš pradėdami naudoti integraciją, patikrinkite atspausdintą bandomąją etiketę ir nuskaitykite brūkšninį kodą. Jei pateikdami užduotį laiku nesulaukėte atsakymo, pakartokite užklausą su tais pačiais duomenimis ir tuo pačiu raktu. Naują raktą naudokite, kai norite atspausdinti papildomą etiketę.

[Etikečių spausdinimas (anglų kalba)](https://cloudprint.me/docs/guides/label-printing/) · [PDF ir RAW spausdinimo formatai (anglų kalba)](https://cloudprint.me/docs/guides/print-formats/) · [Node.js SDK npm kataloge](https://www.npmjs.com/package/@cloudprint/sdk)
