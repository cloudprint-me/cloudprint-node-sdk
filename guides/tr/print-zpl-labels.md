# Node.js ile ZPL etiket yazdırma

CloudPrint SDK ile bir Node.js sunucusundan ZPL destekli bir etiket yazıcısına barkodlu etiket gönderebilirsiniz. Uygulamanız ZPL komutlarını hazırlar ve CloudPrint API’ye RAW olarak gönderir. CloudPrint Agent, işi hedef yazıcıya erişebilen bir bilgisayardan yazıcıya iletir.

[Bu kılavuzu başka bir dilde okuyun](../README.md#zpl-label-printing)

## Yazıcının ZPL ve RAW desteğini kontrol edin

Bir CloudPrint hesabı oluşturun veya mevcut hesabınızla oturum açın. CloudPrint Agent’ı hedef yazıcıdan çıktı alabilen bir bilgisayara kurup hesabınıza bağlayın. Agent’ın ve yazıcının çevrimiçi olduğunu doğrulayın. Zebra modelleri dahil olmak üzere uyumluluğu yazıcının bildirdiği özelliklerden kontrol edin. `capabilities.language_profiles` listesinde `zpl` profili yer almalı ve `endpoint.raw_passthrough_available` değeri `true` olmalıdır.

CloudPrint’te `printers:read`, `documents:write`, `print_jobs:write` ve `print_jobs:read` izinlerine sahip bir API istemcisi oluşturun. İstemci sırrını sunucunuzda saklayın. Node.js 22 veya üzerini kullanan projenizde paketi yükleyin.

```sh
npm install @cloudprint/sdk
```

## Code 128 barkodlu deneme etiketi yazdırın

1. Örneği `print-zpl.mjs` olarak kaydedin. `CLOUDPRINT_CLIENT_ID` ve `CLOUDPRINT_CLIENT_SECRET` değişkenlerini ayarlayın. RAW iletimini destekleyen çevrimiçi ZPL yazıcıları listelemek için `CLOUDPRINT_PRINTER_ID` ayarlanmadan `node print-zpl.mjs` komutunu çalıştırın. Yazıcı listede yoksa Agent’ın durumunu, yazdırma kuyruğunu, ZPL profilini ve RAW iletim desteğini kontrol edin.
2. Seçtiğiniz `printer_id` değerini `CLOUDPRINT_PRINTER_ID` değişkenine atayın. Bu iş için benzersiz bir idempotency anahtarını `CLOUDPRINT_PRINT_KEY` değişkenine yazın. Uygun boyutta etiket takın ve bir deneme etiketi göndermek için `node print-zpl.mjs` komutunu yeniden çalıştırın.

Betikteki ZPL şablonu `CLOUDPRINT DEMO` yazısını ve `ORDER-1042` için bir Code 128 barkodu basar. Şablon 800 × 400 nokta boyutundadır ve 203 dpi çözünürlükte yaklaşık 100 × 50 mm’ye karşılık gelir. Farklı etiket boyutları ya da baskı çözünürlükleri için ölçüleri ve konumları ayarlayın. Betik ZPL verisini Base64 ile kodlar ve `createPrintJobFromBase64()` çağrısında `document_format: 'raw'` ile `document_raw_language: 'zpl'` alanlarını gönderir.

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

Dönen `print_job_id` değerini kaydedin ve durumu `getPrintJob()` ile sorgulayın. `printed` durumu, işletim sisteminin işi yazdırma kuyruğuna kabul ettiğini gösterir. Kullanıma almadan önce deneme etiketini kontrol edin ve barkodu okutun. Gönderim zaman aşımına uğrarsa aynı verilerle ve aynı anahtarla tekrar deneyin. Bilerek bir etiket daha göndereceğinizde yeni bir anahtar kullanın.

[Etiket yazdırma kılavuzu (İngilizce)](https://cloudprint.me/docs/guides/label-printing/) · [PDF ve RAW yazdırma biçimleri (İngilizce)](https://cloudprint.me/docs/guides/print-formats/) · [npm’de Node.js SDK](https://www.npmjs.com/package/@cloudprint/sdk)
