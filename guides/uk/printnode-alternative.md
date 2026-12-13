# Чим замінити PrintNode для друку з Node.js

Якщо ваш сервер на Node.js надсилає PDF на віддалені принтери через PrintNode, цей сценарій можна перенести на CloudPrint. Сервер створює завдання через CloudPrint API, а CloudPrint Agent передає його на вибраний принтер із комп’ютера, з якого вже можна на ньому друкувати.

[Читати іншою мовою](../README.md#printnode)

## Що змінюється під час переходу з PrintNode

- **Доступ до API.** Замість ключа PrintNode для HTTP Basic створіть облікові дані API-клієнта CloudPrint. SDK сам отримує токен через OAuth 2.0 Client Credentials.
- **Ідентифікатор принтера.** Викличте `listPrinters()` і збережіть `printer_id` потрібного принтера. Старий `printerId` із PrintNode для запитів до CloudPrint не підходить.
- **Надсилання PDF.** Якщо в PrintNode ви передаєте `contentType: 'pdf_base64'` і `content`, у CloudPrint передайте PDF у `body.document_base64` під час виклику `createPrintJobFromBase64()`. [Довідник API PrintNode англійською](https://www.printnode.com/en/docs/api/curl)

Почніть з одного принтера. Під час переходу друкуйте документи для кожного замовлення через один сервіс, щоб уникнути дублікатів.

## Під’єднайте принтер і встановіть SDK

Створіть обліковий запис CloudPrint або увійдіть у кабінет. Установіть CloudPrint Agent на комп’ютер, який уже може друкувати на потрібному принтері. Під’єднайте агент до облікового запису й перевірте, чи принтер має статус `online`. Створіть API-клієнта з дозволами `printers:read`, `documents:write`, `print_jobs:write` і `print_jobs:read`. Зберігайте секрет API-клієнта на сервері.

Виконайте команду в каталозі проєкту з Node.js 22 або новішою версією.

```sh
npm install @cloudprint/sdk
```

## Як надрукувати PDF із Node.js

1. Збережіть приклад у файлі `print.mjs` і задайте змінні `CLOUDPRINT_CLIENT_ID` та `CLOUDPRINT_CLIENT_SECRET`. Запустіть `node print.mjs` без змінної `CLOUDPRINT_PRINTER_ID`, щоб отримати список принтерів.
2. Запишіть `printer_id` вибраного принтера в `CLOUDPRINT_PRINTER_ID`. Задайте унікальний ключ `CLOUDPRINT_PRINT_KEY` для цього завдання. Покладіть невеликий готовий до друку `document.pdf` у робочий каталог і знову запустіть `node print.mjs`. Скрипт надішле ім’я файлу та вміст PDF у Base64 одним запитом.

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

Збережіть отриманий `print_job_id` і перевіряйте поточний статус через `getPrintJob()`. Відразу після надсилання завдання може ще чекати в черзі. Статус `printed` означає, що черга друку операційної системи прийняла завдання.

Якщо під час надсилання сплив час очікування відповіді, повторіть запит із тим самим ключем, вмістом PDF, іменем файлу й ідентифікатором принтера. Для нового друку задайте новий ключ.

[Посібник із переходу на CloudPrint англійською](https://cloudprint.me/docs/migration/printnode/) · [SDK для Node.js у npm](https://www.npmjs.com/package/@cloudprint/sdk)
