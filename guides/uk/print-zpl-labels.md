# Як друкувати етикетки ZPL з Node.js

Серверний застосунок на Node.js надсилає готові команди ZPL до CloudPrint API у форматі RAW. CloudPrint Agent передає команди принтеру етикеток із комп’ютера, з якого вже можна друкувати на цьому пристрої.

[Читати іншою мовою](../README.md#zpl-label-printing)

## Підготуйте принтер і встановіть SDK

Створіть обліковий запис CloudPrint, установіть CloudPrint Agent на комп’ютері з доступом до принтера й під’єднайте агент до облікового запису. Перевірте, чи агент і принтер у мережі. Підтримка ZPL залежить від моделі й налаштувань черги друку. У даних принтера перевірте дві ознаки. У `capabilities.language_profiles` має бути профіль із `language: 'zpl'`, а `endpoint.raw_passthrough_available` має дорівнювати `true`.

Установіть пакет у проєкті з Node.js 22 або новішою версією.

```sh
npm install @cloudprint/sdk
```

Створіть облікові дані API-клієнта з дозволами `printers:read`, `documents:write`, `print_jobs:write` і `print_jobs:read`. Секрет клієнта зберігайте на сервері.

## Надрукуйте тестову етикетку зі штрихкодом

1. Збережіть приклад як `print-zpl.mjs` і задайте `CLOUDPRINT_CLIENT_ID` та `CLOUDPRINT_CLIENT_SECRET`. Запустіть `node print-zpl.mjs` без змінної `CLOUDPRINT_PRINTER_ID`. Скрипт покаже доступні принтери з підтримкою ZPL і прямого передавання RAW.
2. Запишіть `printer_id` вибраного принтера у `CLOUDPRINT_PRINTER_ID` і задайте унікальний ключ ідемпотентності `CLOUDPRINT_PRINT_KEY` для цього завдання. Завантажте етикетки відповідного розміру й знову запустіть `node print-zpl.mjs`.

Шаблон уже є в коді. Він друкує текст `CLOUDPRINT DEMO` і штрихкод Code 128 зі значенням `ORDER-1042`. Розмір макета становить 800 × 400 точок, тобто приблизно 100 × 50 мм за роздільної здатності 203 dpi. Для інших розмірів етикетки або іншої роздільної здатності змініть розміри макета й координати полів у командах ZPL. Метод `createPrintJobFromBase64()` передає байти ZPL у кодуванні Base64 з параметрами `document_format: 'raw'` і `document_raw_language: 'zpl'`.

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

Збережіть отриманий `print_job_id` і перевірте стан завдання через `getPrintJob()`. Статус `printed` означає, що черга друку операційної системи прийняла завдання. Перед запуском у роботу перевірте надруковану етикетку й зчитайте штрихкод сканером.

Якщо принтер не з’явився у списку, перевірте стан агента, чергу друку, профіль ZPL і доступність прямого передавання RAW. Якщо сплив час очікування відповіді на запит, повторіть його з тими самими даними й тим самим ключем. Для навмисного повторного друку задайте новий ключ.

- [Друк етикеток у CloudPrint (англійською)](https://cloudprint.me/docs/guides/label-printing/)
- [PDF і формати RAW у CloudPrint (англійською)](https://cloudprint.me/docs/guides/print-formats/)
- [CloudPrint SDK у каталозі npm](https://www.npmjs.com/package/@cloudprint/sdk)
