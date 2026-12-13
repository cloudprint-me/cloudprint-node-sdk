# Node.js için PrintNode alternatifi

Node.js sunucunuz PDF belgelerini uzak yazıcılara PrintNode üzerinden gönderiyorsa bu iş akışını CloudPrint’e taşıyabilirsiniz. Sunucunuz CloudPrint API üzerinden yazdırma işini oluşturur. Hedef yazıcıdan çıktı alabilen bir bilgisayarda çalışan CloudPrint Agent da işi seçtiğiniz yazıcıya iletir.

[Bu kılavuzu başka bir dilde okuyun](../README.md#printnode)

## PrintNode’dan geçerken neler değişir?

- **Kimlik doğrulama.** HTTP Basic kimlik doğrulamasında kullandığınız PrintNode API anahtarı yerine CloudPrint’te yeni bir API istemcisi oluşturun. SDK, OAuth 2.0 Client Credentials akışıyla erişim belirtecini alır.
- **Yazıcı seçimi.** CloudPrint yazıcılarını `listPrinters()` ile listeleyin. Her yazıcı için CloudPrint’in verdiği `printer_id` değerini kaydedin ve PrintNode’dan gelen `printerId` değerini değiştirin.
- **Belge gönderimi.** PrintNode’a `contentType: 'pdf_base64'` ile `content` alanında gönderdiğiniz Base64 verisini `createPrintJobFromBase64()` çağrısında `body.document_base64` alanına yazın. [PrintNode API başvurusu (İngilizce)](https://www.printnode.com/en/docs/api/curl)

Önce tek bir yazıcıyla deneme yapın. Geçiş sırasında her siparişin yazdırma işini yalnızca bir servis üzerinden göndererek çift çıktı almayı önleyin.

## CloudPrint’i hazırlayın ve SDK’yı kurun

CloudPrint hesabı oluşturun veya mevcut hesabınızla oturum açın. CloudPrint Agent’ı hedef yazıcıdan çıktı alabilen bir bilgisayara kurup hesabınıza bağlayın. Yazıcının çevrimiçi göründüğünü kontrol edin. API istemcinize `printers:read`, `documents:write`, `print_jobs:write` ve `print_jobs:read` izinlerini verin. İstemcinin gizli anahtarını yalnızca sunucunuzda saklayın.

Node.js 22 veya daha yeni bir sürüm kullanın ve projenizin dizininde şu komutu çalıştırın.

```sh
npm install @cloudprint/sdk
```

## Node.js ile PDF yazdırma

1. Örneği `print.mjs` olarak kaydedin. `CLOUDPRINT_CLIENT_ID` ve `CLOUDPRINT_CLIENT_SECRET` ortam değişkenlerini ayarlayın. Yazıcıları listelemek için `CLOUDPRINT_PRINTER_ID` ayarlamadan `node print.mjs` komutunu çalıştırın.
2. Seçtiğiniz `printer_id` değerini `CLOUDPRINT_PRINTER_ID` değişkenine atayın. Bu yazdırma işine özgü bir `CLOUDPRINT_PRINT_KEY` belirleyin. Yazdırmaya hazır küçük bir PDF dosyasını çalışma dizinine `document.pdf` adıyla koyun. Dosya adını ve Base64 içeriğini tek istekte göndermek için `node print.mjs` komutunu tekrar çalıştırın.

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

Dönen `print_job_id` değerini kaydedip `getPrintJob()` ile işin o anki durumunu sorgulayın. İş hâlâ bekliyor olabilir. `printed` durumu, işletim sisteminin yazdırma kuyruğunun işi kabul ettiğini gösterir. Fiziksel çıktıyı ayrıca kontrol edin.

Gönderim zaman aşımına uğrarsa PDF içeriğini, dosya adını ve yazıcıyı değiştirmeden aynı isteği ve idempotency anahtarını kullanın. İş kimliği elinizdeyse yeniden göndermeden önce durumu sorgulayın. Bilerek yeni bir çıktı almak istediğinizde yeni bir anahtar kullanın.

[CloudPrint geçiş kılavuzu (İngilizce)](https://cloudprint.me/docs/migration/printnode/) · [npm’deki Node.js SDK’sı](https://www.npmjs.com/package/@cloudprint/sdk)
