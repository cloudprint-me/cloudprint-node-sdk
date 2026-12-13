# Node.js için Google Cloud Print alternatifi

Node.js sunucunuz Google Cloud Print üzerinden uzak bir yazıcıya PDF gönderiyorsa bu iş akışını CloudPrint API’ye taşıyabilirsiniz. Sunucunuz yazdırma işini oluşturur. CloudPrint Agent ise işi, yazıcıyı zaten kullanabilen bir bilgisayardan yazıcıya gönderir.

[Bu kılavuzu başka bir dilde okuyun](../README.md)

## CloudPrint’e geçerken neler değişir?

Google, Cloud Print desteğini Ocak 2021’de sonlandırdı. CloudPrint’e geçmek için yazdırma entegrasyonunuzu güncelleyin, yeni API kimlik bilgileri oluşturun ve eski yazıcı kimlikleri yerine CloudPrint’in verdiği kimlikleri kullanın. [Google’ın geçiş kılavuzu](https://support.google.com/chrome/a/answer/9633006?hl=tr)

## Yazıcıyı bağlayın ve Node.js SDK’sını kurun

1. CloudPrint hesabı oluşturun veya mevcut hesabınızla oturum açın. CloudPrint Agent’ı hedef yazıcıdan çıktı alabilen bir bilgisayara kurun. Agent’ı hesabınıza bağlayın ve yazıcının çevrimiçi göründüğünü kontrol edin.
2. Node.js 22 veya daha yeni bir sürüm kullanın. Projenizin dizininde şu komutu çalıştırın.

   ```sh
   npm install @cloudprint/sdk
   ```

3. CloudPrint hesabınızda `printers:read`, `documents:write`, `print_jobs:write` ve `print_jobs:read` izinleriyle API istemci kimlik bilgileri oluşturun. İstemci sırrını sunucunuzda saklayın. Yazıcının CloudPrint `printer_id` değerini `listPrinters()` ile bulabilirsiniz.

## Node.js ile uzak bir yazıcıda PDF yazdırma

Örneği `print.mjs` adıyla kaydedin ve `CLOUDPRINT_CLIENT_ID` ile `CLOUDPRINT_CLIENT_SECRET` ortam değişkenlerini ayarlayın. Yazıcıları listelemek için `CLOUDPRINT_PRINTER_ID` ayarlamadan `node print.mjs` komutunu çalıştırın. Ardından bu değişkeni seçtiğiniz `printer_id` değerine ayarlayın ve yazdırma işi için benzersiz bir `CLOUDPRINT_PRINT_KEY` belirleyin. Yazdırmaya hazır PDF’yi çalışma dizinine `document.pdf` adıyla koyun. PDF’yi göndermek için `node print.mjs` komutunu tekrar çalıştırın.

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

`getPrintJob()` işin o anki durumunu döndürür. Sorguladığınız anda iş hâlâ kuyrukta olabilir. `printed` durumu, işletim sisteminin yazdırma kuyruğunun belgeyi kabul ettiğini gösterir.

Bir yazdırma işi gönderilirken istek zaman aşımına uğrarsa aynı `document_id` ve aynı idempotency anahtarıyla isteği yeniden gönderin. Üretim ortamında güvenli biçimde yeniden deneyebilmek için bu iki değeri işi göndermeden önce saklayın. Örneği yazdırma modunda her çalıştırdığınızda yeni bir belge yüklenir.

Kurulum ve geçiş adımlarının tamamı için [CloudPrint geçiş kılavuzuna (İngilizce)](https://cloudprint.me/docs/migration/google-cloud-print/) ve [npm’deki Node.js SDK’sına](https://www.npmjs.com/package/@cloudprint/sdk) bakın.
