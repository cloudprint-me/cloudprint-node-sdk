# بديل Google Cloud Print لتطبيقات Node.js

إذا كان خادم Node.js يرسل ملفات PDF إلى طابعة في موقع آخر عبر خدمة الطباعة السحابية من Google، يمكنك نقل مسار الطباعة إلى واجهة CloudPrint البرمجية. ينشئ خادمك مهمة الطباعة، ثم يرسلها CloudPrint Agent إلى الطابعة من جهاز مُعدّ مسبقًا للطباعة عليها.

[اقرأ هذا الدليل بلغة أخرى](../README.md)

## ما الذي يتغيّر عند الانتقال إلى CloudPrint؟

أوقفت Google خدمة Google Cloud Print في يناير 2021. للانتقال إلى CloudPrint، حدّث تكامل الطباعة، وأنشئ بيانات اعتماد جديدة لواجهة API، واستبدل معرّفات الطابعات القديمة بالمعرّفات التي يخصّصها CloudPrint. [إرشادات الانتقال من Google](https://support.google.com/chrome/a/answer/9633006?hl=ar)

## توصيل الطابعة وتثبيت حزمة Node.js

1. أنشئ حسابًا على CloudPrint أو سجّل الدخول. ثبّت CloudPrint Agent على جهاز يمكنه الطباعة على الطابعة التي تريد استخدامها. اربط البرنامج بحسابك وتأكّد من ظهور الطابعة على أنها متصلة.
2. استخدم Node.js 22 أو إصدارًا أحدث. نفّذ الأمر التالي في مجلّد مشروعك.

   ```sh
   npm install @cloudprint/sdk
   ```

3. أنشئ بيانات اعتماد عميل لواجهة API في حسابك على CloudPrint، وامنح العميل الصلاحيات `printers:read` و`documents:write` و`print_jobs:write` و`print_jobs:read`. احتفظ بالمفتاح السري للعميل على خادمك. استخدم الدالة `listPrinters()` للعثور على معرّف الطابعة `printer_id` في CloudPrint.

## طباعة ملف PDF عن بُعد من Node.js

احفظ المثال باسم `print.mjs` واضبط متغيّرَي البيئة `CLOUDPRINT_CLIENT_ID` و`CLOUDPRINT_CLIENT_SECRET`. نفّذ `node print.mjs` من دون ضبط `CLOUDPRINT_PRINTER_ID` لعرض قائمة الطابعات. بعد ذلك، اضبط `CLOUDPRINT_PRINTER_ID` على معرّف الطابعة المختارة، وحدّد مفتاحًا فريدًا لهذه المهمة في `CLOUDPRINT_PRINT_KEY`، وضع ملف PDF جاهزًا للطباعة باسم `document.pdf` في مجلّد العمل. نفّذ `node print.mjs` مرة أخرى لإرسال الملف للطباعة.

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

تعرض الدالة `getPrintJob()` حالة المهمة لحظة الاستعلام عنها. قد تظل المهمة في قائمة الانتظار عند التحقّق منها. تعني الحالة `printed` أن خدمة الطباعة في نظام التشغيل قبلت المستند.

إذا انتهت مهلة طلب إرسال المهمة، فأعِد إرسال الطلب نفسه باستخدام `document_id` ومفتاح منع التكرار نفسيهما. احفظ القيمتين قبل الإرسال في بيئة الإنتاج لتتمكّن من إعادة المحاولة بأمان. يؤدي كل تشغيل للمثال في وضع الطباعة إلى رفع مستند جديد.

للاطّلاع على خطوات الانتقال والإعداد بالتفصيل، راجع [دليل الانتقال إلى CloudPrint باللغة الإنجليزية](https://cloudprint.me/docs/migration/google-cloud-print/) و[حزمة CloudPrint لـ Node.js على npm](https://www.npmjs.com/package/@cloudprint/sdk).
