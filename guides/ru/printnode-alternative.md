# Альтернатива PrintNode для Node.js

Если ваше приложение на Node.js отправляет PDF на удалённый принтер через PrintNode, этот сценарий можно перенести в CloudPrint. Сервер создаёт задание через CloudPrint API, а CloudPrint Agent на компьютере с доступом к принтеру передаёт задание на печать.

[Все руководства и языки](../README.md#printnode)

## Что заменить при переходе с PrintNode

- **Доступ к API.** Создайте учётные данные API-клиента CloudPrint. Вместо ключа PrintNode в HTTP Basic SDK использует OAuth 2.0 Client Credentials и сам получает токен.
- **Идентификатор принтера.** Вызовите `listPrinters()` и сохраните `printer_id` нужного принтера. Старый `printerId` из PrintNode для вызовов CloudPrint не подходит.
- **Отправка PDF.** В PrintNode документ передаётся в `content` с типом `contentType: 'pdf_base64'`. В CloudPrint передайте PDF в Base64 через `body.document_base64` при вызове `createPrintJobFromBase64()`. [Справочник API PrintNode](https://www.printnode.com/en/docs/api/curl)

Начните с одного принтера. Во время перехода отправляйте каждый заказ через один сервис, чтобы не напечатать его дважды.

## Настройте аккаунт и установите SDK

1. Создайте аккаунт CloudPrint или войдите в кабинет. Установите CloudPrint Agent на компьютер, с которого уже можно печатать на нужном принтере. Подключите агент к аккаунту и убедитесь, что принтер отображается в кабинете со статусом `online`. [Создать аккаунт](https://my.cloudprint.by/?mode=register) · [Скачать CloudPrint Agent](https://cloudprint.by/download-agent/)
2. Используйте Node.js 22 или новее. Выполните команду в каталоге проекта.

   ```sh
   npm install @cloudprint/sdk
   ```

3. Выдайте API-клиенту права `printers:read`, `documents:write`, `print_jobs:write` и `print_jobs:read`. Храните секрет API-клиента только на сервере.

## Как отправить PDF на печать из Node.js

1. Сохраните пример в файле `print.mjs` и задайте `CLOUDPRINT_CLIENT_ID` и `CLOUDPRINT_CLIENT_SECRET`. Запустите `node print.mjs` без переменной `CLOUDPRINT_PRINTER_ID`, чтобы получить список принтеров.
2. Запишите `printer_id` выбранного принтера в `CLOUDPRINT_PRINTER_ID`. Задайте уникальный ключ идемпотентности `CLOUDPRINT_PRINT_KEY` для этого задания. Положите в рабочий каталог небольшой готовый к печати `document.pdf` и снова запустите `node print.mjs`.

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

По умолчанию SDK обращается к `https://public-api.cloudprint.me`. Если основной адрес недоступен, импортируйте `MIRROR_API` из SDK и укажите `baseUrl: MIRROR_API` в настройках `CloudPrintClient`, чтобы использовать зеркало `https://public-api.cloudprint.by`.

SDK передаёт имя PDF и содержимое в Base64 одним запросом. Сохраните полученный `print_job_id` и проверяйте статус через `getPrintJob()`. Сразу после отправки задание может ещё быть в очереди. Статус `printed` означает, что подсистема печати операционной системы приняла задание.

Если запрос завершился по тайм-ауту, повторите его с тем же ключом и теми же данными, включая содержимое PDF, имя файла и принтер. Для новой печати используйте новый ключ.

Подробности переноса и проверки печати приведены в документации. [Руководство по переходу с PrintNode](https://cloudprint.by/docs/migration/printnode/) · [SDK для Node.js на npm](https://www.npmjs.com/package/@cloudprint/sdk)
