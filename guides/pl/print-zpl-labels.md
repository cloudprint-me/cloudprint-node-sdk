# Jak drukować etykiety ZPL z Node.js

Jeśli Twój system magazynowy lub sklep generuje etykiety ZPL, możesz zlecać ich wydruk z serwera Node.js. Aplikacja przekazuje polecenia jako dane RAW do API CloudPrint, a CloudPrint Agent na komputerze z dostępem do zgodnej drukarki przesyła je do urządzenia.

[Przeczytaj poradnik w innym języku](../README.md#zpl-label-printing)

## Przygotuj drukarkę i zainstaluj SDK

Zaloguj się do CloudPrint. Zainstaluj CloudPrint Agent na komputerze, z którego możesz już drukować etykiety, i połącz go z kontem. Sprawdź, czy agent i drukarka są online. Na liście `capabilities.language_profiles` drukarki musi być profil `zpl`, a `endpoint.raw_passthrough_available` musi mieć wartość `true`. Sprawdź te parametry także w przypadku drukarki Zebra, ponieważ sama marka nie potwierdza zgodności.

Użyj Node.js 22 lub nowszej wersji i zainstaluj SDK.

```sh
npm install @cloudprint/sdk
```

Utwórz klienta API z uprawnieniami `printers:read`, `documents:write`, `print_jobs:write` i `print_jobs:read`. Przechowuj sekret klienta wyłącznie na serwerze.

## Wydrukuj etykietę próbną z kodem kreskowym

1. Zapisz przykład jako `print-zpl.mjs`. Ustaw `CLOUDPRINT_CLIENT_ID` i `CLOUDPRINT_CLIENT_SECRET`, a następnie uruchom `node print-zpl.mjs` bez ustawiania `CLOUDPRINT_PRINTER_ID`. Skrypt wyświetli dostępne drukarki obsługujące ZPL i przesyłanie danych RAW.
2. Przypisz `printer_id` wybranej drukarki do `CLOUDPRINT_PRINTER_ID`. Ustaw `CLOUDPRINT_PRINT_KEY` na unikalny klucz idempotencji dla tego wydruku i uruchom `node print-zpl.mjs` ponownie.

Skrypt zawiera gotowy szablon ZPL z napisem `CLOUDPRINT DEMO` i kodem kreskowym Code 128 o wartości `ORDER-1042`. Szablon ma 800 × 400 punktów druku, czyli w przybliżeniu 100 × 50 mm przy 203 dpi. Użyj etykiet w tym rozmiarze. Jeśli używasz innego formatu lub rozdzielczości, dopasuj wymiary i położenie elementów w szablonie.

Przykład koduje polecenia ZPL w Base64 i wysyła je metodą `createPrintJobFromBase64()` z parametrami `document_format: 'raw'` oraz `document_raw_language: 'zpl'`.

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

Zapisz `print_job_id` i sprawdź stan zadania przez `getPrintJob()`. Status `printed` oznacza, że kolejka systemowa przyjęła zadanie. Przed wdrożeniem obejrzyj wydruk i zeskanuj kod kreskowy. Jeśli drukarki nie ma na liście, sprawdź połączenie agenta, kolejkę oraz obsługę ZPL i RAW.

Jeśli żądanie przekroczy limit czasu, wyślij ponownie te same dane z tym samym kluczem. Nowego klucza użyj, gdy chcesz wydrukować kolejną etykietę.

[Drukowanie etykiet i kodów kreskowych w CloudPrint](https://cloudprint.me/pl/docs/guides/label-printing/) · [PDF i języki drukarek RAW](https://cloudprint.me/pl/docs/guides/print-formats/) · [SDK Node.js w npm](https://www.npmjs.com/package/@cloudprint/sdk)
