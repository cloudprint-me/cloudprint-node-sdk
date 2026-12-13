# Alternatywa dla Google Cloud Print w Node.js

Jeśli Twoja aplikacja w Node.js wysyłała pliki PDF na zdalną drukarkę przez Google Cloud Print, możesz przenieść drukowanie do CloudPrint. Serwer tworzy zadanie przez API CloudPrint, a CloudPrint Agent przekazuje je do drukarki z komputera, na którym jest ona już skonfigurowana.

[Przeczytaj poradnik w innym języku](../README.md)

## Co trzeba zmienić przy migracji

Google zakończył obsługę Google Cloud Print w styczniu 2021 roku. Aby przejść na CloudPrint, zaktualizuj integrację, utwórz nowe dane uwierzytelniające API i zastąp dotychczasowe identyfikatory drukarek tymi nadanymi przez CloudPrint. [Informacja Google o zakończeniu usługi](https://support.google.com/chrome/a/answer/9633006?hl=pl)

## Podłącz drukarkę i zainstaluj SDK dla Node.js

1. Załóż konto CloudPrint lub zaloguj się. Zainstaluj CloudPrint Agent na komputerze, który już może drukować na wybranej drukarce. Połącz agenta z kontem i sprawdź, czy drukarka jest widoczna jako online.
2. Użyj Node.js w wersji 22 lub nowszej. Uruchom w katalogu projektu polecenie instalacji.

   ```sh
   npm install @cloudprint/sdk
   ```

3. Na koncie CloudPrint utwórz dane uwierzytelniające klienta API z uprawnieniami `printers:read`, `documents:write`, `print_jobs:write` i `print_jobs:read`. Przechowuj sekret klienta na serwerze. Wywołaj `listPrinters()`, aby odczytać `printer_id` wybranej drukarki.

## Jak wydrukować PDF z Node.js na zdalnej drukarce

Zapisz poniższy kod jako `print.mjs`. Ustaw `CLOUDPRINT_CLIENT_ID` i `CLOUDPRINT_CLIENT_SECRET`. Pierwszy raz uruchom `node print.mjs` bez zmiennej `CLOUDPRINT_PRINTER_ID`, aby wyświetlić listę drukarek.

Wpisz `printer_id` wybranej drukarki do `CLOUDPRINT_PRINTER_ID` i ustaw unikalny dla tego zadania klucz `CLOUDPRINT_PRINT_KEY`. Umieść gotowy do druku plik `document.pdf` w katalogu roboczym i ponownie uruchom `node print.mjs`.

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

Metoda `getPrintJob()` zwraca stan zadania w chwili odczytu. Zadanie może wówczas czekać w kolejce. Status `printed` oznacza, że dokument przyjęła kolejka wydruku systemu operacyjnego.

Jeśli upłynie limit czasu podczas wysyłania zadania, ponów żądanie z tym samym `document_id` i kluczem idempotencji. W środowisku produkcyjnym zapisz obie wartości przed wysłaniem zadania, aby móc bezpiecznie je ponowić. Każde uruchomienie przykładowego skryptu z ustawioną zmienną `CLOUDPRINT_PRINTER_ID` przesyła dokument od nowa.

Pełny opis przejścia i konfiguracji znajdziesz w [poradniku migracji do CloudPrint](https://cloudprint.me/pl/docs/migration/google-cloud-print/). Pakiet jest dostępny na [stronie SDK dla Node.js w npm](https://www.npmjs.com/package/@cloudprint/sdk).
