# Node.js에서 쓸 수 있는 Google Cloud Print 대안

Node.js 서버에서 Google Cloud Print로 PDF를 원격 인쇄하던 기능은 CloudPrint API로 옮길 수 있습니다. 서버에서 인쇄 작업을 만들면, 프린터에 인쇄할 수 있는 컴퓨터의 CloudPrint Agent가 작업을 받아 프린터로 전달합니다.

[다른 언어로 이 가이드 읽기](../README.md)

## CloudPrint로 옮길 때 바꿔야 할 것

Google 클라우드 프린트는 2021년 1월에 지원이 종료됐습니다. CloudPrint로 전환하려면 인쇄 연동 코드에서 CloudPrint API를 호출하도록 변경하고 새 API 인증 정보를 발급받으세요. 기존 프린터 ID는 CloudPrint에 등록된 프린터의 ID로 바꿉니다. [Google의 전환 안내](https://support.google.com/chrome/a/answer/9633006?hl=ko)

## 프린터 연결 및 Node.js SDK 설치

1. CloudPrint 계정을 만들거나 로그인합니다. 사용할 프린터로 이미 인쇄할 수 있는 컴퓨터에 CloudPrint Agent를 설치합니다. Agent를 계정에 연결한 뒤 프린터가 온라인으로 표시되는지 확인합니다.
2. Node.js 22 이상을 사용합니다. 프로젝트 디렉터리에서 다음 명령을 실행합니다.

   ```sh
   npm install @cloudprint/sdk
   ```

3. CloudPrint 계정에서 API 클라이언트 인증 정보를 만들고 `printers:read`, `documents:write`, `print_jobs:write`, `print_jobs:read` 권한을 부여합니다. 클라이언트 시크릿은 서버에만 보관하세요. 프린터의 `printer_id`는 `listPrinters()`로 확인할 수 있습니다.

## Node.js에서 PDF 원격 인쇄하기

아래 예제를 `print.mjs`로 저장하고 `CLOUDPRINT_CLIENT_ID`와 `CLOUDPRINT_CLIENT_SECRET`을 설정합니다. 먼저 `CLOUDPRINT_PRINTER_ID`를 설정하지 않은 상태로 `node print.mjs`를 실행하면 프린터 목록을 볼 수 있습니다. 사용할 프린터의 `printer_id`를 `CLOUDPRINT_PRINTER_ID`에 넣고, 이번 인쇄 작업에 사용할 고유한 `CLOUDPRINT_PRINT_KEY`를 설정합니다. 작업 디렉터리에 인쇄할 PDF를 `document.pdf`로 저장한 뒤 `node print.mjs`를 다시 실행합니다.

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

`getPrintJob()`은 조회 시점의 상태를 반환합니다. 처음 조회할 때는 작업이 아직 대기열에 있을 수 있습니다. `printed`는 운영체제의 인쇄 스풀러가 문서를 접수했다는 뜻입니다.

작업 생성 요청이 시간 초과되면 처음과 같은 `document_id`와 멱등성 키로 작업 생성 요청만 다시 보내세요. 운영 환경에서는 두 값을 요청 전에 저장해 두면 안전하게 재시도할 수 있습니다. 프린터 ID를 설정한 채로 예제 전체를 다시 실행하면 PDF를 새로 업로드합니다.

자세한 설정과 전환 절차는 [CloudPrint 전환 가이드(영문)](https://cloudprint.me/docs/migration/google-cloud-print/)와 [npm의 Node.js SDK 페이지](https://www.npmjs.com/package/@cloudprint/sdk)를 참고하세요.
