# Альтернатива Google Cloud Print для Node.js

Если ваше приложение на Node.js отправляло документы на удалённый принтер через Google Cloud Print, этот сценарий можно перенести в CloudPrint. Сервер создаёт задание через API, а CloudPrint Agent на компьютере, с которого уже доступен принтер, передаёт задание на печать.

[Читать на другом языке](../README.md)

## Что меняется при переходе

Google прекратил поддержку сервиса «Google Виртуальный принтер» в январе 2021 года. При переходе на CloudPrint обновите код отправки заданий, создайте новые учётные данные API и замените прежние идентификаторы принтеров на `printer_id` из CloudPrint. [Справка Google](https://support.google.com/chrome/a/answer/9633006?hl=ru)

## Подключите принтер и установите SDK

1. Создайте аккаунт CloudPrint или войдите в свой кабинет. Установите CloudPrint Agent на компьютер, с которого уже можно печатать на нужном принтере. Подключите агент к аккаунту и убедитесь, что принтер отображается в кабинете со статусом `online`. [Создать аккаунт](https://my.cloudprint.by/?mode=register) · [Скачать CloudPrint Agent](https://cloudprint.by/download-agent/)
2. Используйте Node.js 22 или новее. Выполните команду в каталоге проекта.

   ```sh
   npm install @cloudprint/sdk
   ```

3. Создайте учётные данные API-клиента с правами `printers:read`, `documents:write`, `print_jobs:write` и `print_jobs:read`. Храните секрет API-клиента на сервере.

## Как напечатать PDF из Node.js на удалённом принтере

1. Сохраните пример в файле `print.mjs` и задайте переменные `CLOUDPRINT_CLIENT_ID` и `CLOUDPRINT_CLIENT_SECRET`. Запустите `node print.mjs` без `CLOUDPRINT_PRINTER_ID`, чтобы получить список принтеров.
2. Запишите `printer_id` выбранного принтера в `CLOUDPRINT_PRINTER_ID`. Задайте уникальный ключ `CLOUDPRINT_PRINT_KEY` для этого задания и положите готовый к печати файл `document.pdf` в рабочий каталог. Снова запустите `node print.mjs`, чтобы отправить PDF на печать.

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

По умолчанию SDK обращается к `https://public-api.cloudprint.me`. Если основной адрес недоступен, добавьте `MIRROR_API` в импорт из SDK и укажите `baseUrl: MIRROR_API` в настройках `CloudPrintClient`, чтобы использовать зеркало `https://public-api.cloudprint.by`.

Метод `getPrintJob()` возвращает текущий статус. Сразу после отправки задание может ещё быть в очереди. Статус `printed` означает, что подсистема печати операционной системы приняла задание.

Если запрос на создание задания завершился по тайм-ауту, повторите тот же запрос с прежними `document_id` и ключом идемпотентности. В рабочей интеграции сохраняйте оба значения перед отправкой. При повторном запуске примера с заданным `CLOUDPRINT_PRINTER_ID` PDF загружается заново.

Подробные шаги перехода и настройки описаны в документации. [Руководство по переходу на CloudPrint](https://cloudprint.by/docs/migration/google-cloud-print/) · [SDK для Node.js на npm](https://www.npmjs.com/package/@cloudprint/sdk)
