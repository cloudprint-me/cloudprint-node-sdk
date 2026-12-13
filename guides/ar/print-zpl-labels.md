# طباعة ملصقات ZPL من Node.js

يمكنك إرسال ملصق يحمل رمزًا شريطيًا من خادم Node.js إلى طابعة ملصقات تدعم ZPL باستخدام `@cloudprint/sdk`. يجهّز تطبيقك أوامر الملصق ويرسلها بصيغة RAW إلى واجهة CloudPrint. ثم يمرّر CloudPrint Agent المهمة إلى الطابعة من جهاز مُعدّ للطباعة عليها.

[قراءة الدليل بلغة أخرى](../README.md#zpl-label-printing)

## إعداد الطابعة وتمرير أوامر ZPL

سجّل الدخول إلى CloudPrint أو أنشئ حسابًا. ثبّت CloudPrint Agent على الجهاز الذي يستطيع الطباعة على الطابعة المطلوبة، ثم اربطه بحسابك وتأكّد من أن الوكيل والطابعة متصلان. تحقّق من إمكانات الطابعة حتى لو كانت من Zebra. يجب أن تتضمّن `capabilities.language_profiles` ملف تعريف باللغة `zpl`، وأن تكون قيمة `endpoint.raw_passthrough_available` هي `true` حتى يمكن تمرير أوامر الطباعة كما هي.

أنشئ بيانات اعتماد لعميل واجهة البرمجة بالصلاحيات `printers:read` و`documents:write` و`print_jobs:write` و`print_jobs:read`. احفظ سرّ العميل على الخادم. ثبّت الحزمة في مشروع يعمل على Node.js 22 أو أحدث.

```sh
npm install @cloudprint/sdk
```

## طباعة ملصق تجريبي برمز شريطي Code 128

1. احفظ المثال باسم `print-zpl.mjs` واضبط `CLOUDPRINT_CLIENT_ID` و`CLOUDPRINT_CLIENT_SECRET`. نفّذ `node print-zpl.mjs` من دون تعيين `CLOUDPRINT_PRINTER_ID` لعرض الطابعات المتصلة التي تدعم ZPL وتمرير RAW. إذا لم تظهر الطابعة، فتحقّق من الوكيل وقائمة انتظار الطباعة وحقلي الإمكانات أعلاه.
2. انسخ `printer_id` للطابعة المختارة إلى `CLOUDPRINT_PRINTER_ID`، وعيّن في `CLOUDPRINT_PRINT_KEY` مفتاحًا فريدًا لهذه المهمة لتفادي تكرارها عند إعادة المحاولة. ضع ملصقات بالحجم المناسب في الطابعة ثم نفّذ `node print-zpl.mjs` مرة أخرى لإرسال ملصق تجريبي واحد.

يطبع القالب المضمّن عبارة `CLOUDPRINT DEMO` ورمزًا شريطيًا من نوع Code 128 يحمل القيمة `ORDER-1042`. تبلغ أبعاده 800 × 400 نقطة، أي نحو 100 × 50 مم بدقة 203 نقطة في البوصة. عدّل الأبعاد ومواضع العناصر في القالب إذا تغيّر مقاس الملصق أو دقة الطابعة. لا تحتاج إلى ملف ZPL منفصل. يرمّز المثال بايتات ZPL بصيغة Base64 ويرسلها عبر `createPrintJobFromBase64()` مع `document_format: 'raw'` و`document_raw_language: 'zpl'`.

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

احفظ `print_job_id` وتابع حالة المهمة باستخدام `getPrintJob()`. تشير `printed` إلى أن نظام التشغيل قبل المهمة في قائمة انتظار الطباعة. افحص الملصق الناتج وجرّب مسح رمزه الشريطي قبل اعتماد القالب. إذا انتهت مهلة الإرسال، فأعد الطلب بالمحتوى والمفتاح نفسيهما. استخدم مفتاحًا جديدًا عند طلب طباعة إضافية.

[دليل طباعة الملصقات باللغة الإنجليزية](https://cloudprint.me/docs/guides/label-printing/) · [صيغ PDF وRAW باللغة الإنجليزية](https://cloudprint.me/docs/guides/print-formats/) · [حزمة Node.js على npm](https://www.npmjs.com/package/@cloudprint/sdk)
