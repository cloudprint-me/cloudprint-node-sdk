# Печать ZPL-этикеток из Node.js

С помощью CloudPrint SDK можно отправить этикетку со штрихкодом из приложения на Node.js на удалённый принтер. Сервер передаёт готовые ZPL-команды как RAW-данные через CloudPrint API. CloudPrint Agent отправляет их на принтер с компьютера, на котором этот принтер уже настроен.

[Все руководства и языки](../README.md#zpl-label-printing)

## Как выбрать принтер для ZPL

Создайте аккаунт CloudPrint или войдите в кабинет. Установите CloudPrint Agent на компьютер, с которого уже можно печатать на нужном принтере, и подключите его к аккаунту. Проверьте, что агент и принтер в сети. [Создать аккаунт](https://my.cloudprint.by/?mode=register) · [Скачать CloudPrint Agent](https://cloudprint.by/download-agent/)

Пример отбирает принтеры по данным API. У принтера должен быть профиль с `language: 'zpl'` в `capabilities.language_profiles`, а `endpoint.raw_passthrough_available` должен быть равен `true`.

## Настройте проект Node.js

В проекте на Node.js 22 или новее установите пакет.

```sh
npm install @cloudprint/sdk
```

Создайте API-клиента CloudPrint с правами `printers:read`, `documents:write`, `print_jobs:write` и `print_jobs:read`. Храните секрет API-клиента на сервере.

## Отправьте пробную этикетку со штрихкодом

1. Сохраните пример как `print-zpl.mjs` и задайте `CLOUDPRINT_CLIENT_ID` и `CLOUDPRINT_CLIENT_SECRET`. Запустите `node print-zpl.mjs` без переменной `CLOUDPRINT_PRINTER_ID`, чтобы посмотреть список доступных ZPL-принтеров с поддержкой RAW-печати.
2. Запишите `printer_id` выбранного принтера в `CLOUDPRINT_PRINTER_ID`. Задайте уникальный ключ `CLOUDPRINT_PRINT_KEY` для этого задания. Загрузите этикетки подходящего размера и снова выполните `node print-zpl.mjs`.

В примере ZPL-макет уже находится в коде. Это этикетка 800 × 400 точек, примерно 100 × 50 мм при 203 dpi, с надписью `CLOUDPRINT DEMO` и штрихкодом Code 128 для `ORDER-1042`. Если у принтера другое разрешение или вы используете этикетки другого размера, скорректируйте размеры и координаты в макете.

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

Метод `createPrintJobFromBase64()` передаёт ZPL в Base64 с параметрами `document_format: 'raw'` и `document_raw_language: 'zpl'`. Если принтер не появился в списке, проверьте состояние агента и очереди, профиль ZPL и поддержку RAW-печати.

Сохраните `print_job_id` и проверяйте состояние задания через `getPrintJob()`. Статус `printed` означает, что системная очередь печати приняла задание. Перед тем как запускать печать в работе, распечатайте одну пробную этикетку и проверьте, что штрихкод считывается. Если запрос завершился по тайм-ауту, повторите его с теми же данными и ключом. Для новой печати используйте новый ключ.

SDK по умолчанию использует `https://public-api.cloudprint.me`. Если основной адрес недоступен, импортируйте `MIRROR_API` из SDK и укажите `baseUrl: MIRROR_API` в настройках клиента, чтобы подключиться к зеркалу `https://public-api.cloudprint.by`.

[Печать этикеток и штрихкодов](https://cloudprint.by/docs/guides/label-printing/) · [PDF и RAW-языки принтеров](https://cloudprint.by/docs/guides/print-formats/) · [SDK для Node.js на npm](https://www.npmjs.com/package/@cloudprint/sdk)
