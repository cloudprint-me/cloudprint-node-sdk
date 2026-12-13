# Альтернатива Google Cloud Print для Node.js

Якщо ваш сервер на Node.js надсилав PDF на віддалений принтер через Google Cloud Print, ви можете перенести друк на CloudPrint API. Сервер створює завдання, а CloudPrint Agent передає його принтеру з комп’ютера, на якому друк уже налаштовано.

[Прочитати інструкцію іншою мовою](../README.md)

## Що змінюється під час переходу

Google припинив підтримку Google Cloud Print у січні 2021 року. Для переходу на CloudPrint потрібно оновити інтеграцію друку, створити облікові дані для нового API й замінити старі ідентифікатори принтерів на ті, які видає CloudPrint. [Рекомендації Google щодо переходу](https://support.google.com/chrome/a/answer/9633006?hl=uk)

## Під’єднання принтера й встановлення SDK для Node.js

1. Створіть обліковий запис CloudPrint або увійдіть у наявний. Встановіть CloudPrint Agent на комп’ютері, з якого вже можна друкувати на потрібному принтері. Під’єднайте агент до свого облікового запису й перевірте, чи принтер відображається як доступний.
2. У проєкті з Node.js 22 або новішою версією виконайте команду.

   ```sh
   npm install @cloudprint/sdk
   ```

3. В обліковому записі CloudPrint створіть облікові дані клієнта API з дозволами `printers:read`, `documents:write`, `print_jobs:write` і `print_jobs:read`. Зберігайте секрет клієнта на сервері. Щоб дізнатися `printer_id` потрібного принтера, викличте `listPrinters()`.

## Як надрукувати PDF з Node.js на віддаленому принтері

Збережіть код прикладу як `print.mjs` і задайте змінні середовища `CLOUDPRINT_CLIENT_ID` та `CLOUDPRINT_CLIENT_SECRET`. Щоб отримати список принтерів, запустіть `node print.mjs`, залишивши `CLOUDPRINT_PRINTER_ID` незаданою. Потім задайте в ній `printer_id` вибраного принтера й виберіть унікальний ключ `CLOUDPRINT_PRINT_KEY` для цього завдання. Збережіть готовий до друку PDF як `document.pdf` у робочому каталозі. Ще раз запустіть `node print.mjs`, щоб надіслати PDF на друк.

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

Метод `getPrintJob()` повертає стан завдання на момент запиту. Завдання може ще чекати в черзі. Стан `printed` означає, що операційна система прийняла документ у чергу друку.

Якщо час очікування відповіді на запит створення завдання вичерпано, повторіть цей запит із тим самим `document_id` і ключем ідемпотентності. У робочій інтеграції зберігайте обидва значення перед надсиланням запиту, щоб його можна було безпечно повторити. Кожен запуск прикладу в режимі друку завантажує документ заново.

Усі кроки й налаштування описано в [інструкції CloudPrint щодо переходу (англійською)](https://cloudprint.me/docs/migration/google-cloud-print/). Пакет доступний у [каталозі npm](https://www.npmjs.com/package/@cloudprint/sdk).
