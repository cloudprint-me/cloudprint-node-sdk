# Node.js에서 ZPL 라벨 인쇄하기

Node.js 서버에서 `@cloudprint/sdk`를 사용해 ZPL 바코드 라벨을 인쇄할 수 있습니다. 서버는 라벨을 구성하는 ZPL 명령을 RAW 데이터로 CloudPrint API에 보냅니다. 대상 프린터로 이미 인쇄할 수 있는 컴퓨터의 CloudPrint Agent가 명령을 전달합니다.

[다른 언어로 이 가이드 읽기](../README.md#zpl-label-printing)

## ZPL과 RAW 전송을 지원하는 프린터 준비하기

CloudPrint에 로그인하거나 계정을 만듭니다. 대상 라벨 프린터가 연결된 컴퓨터에 CloudPrint Agent를 설치하고 계정에 연결한 뒤, 에이전트와 프린터가 모두 온라인인지 확인하세요. Zebra 프린터를 포함해 실제 호환 여부는 API 응답에서 확인합니다. `capabilities.language_profiles`에 `zpl` 언어 프로필이 있고 `endpoint.raw_passthrough_available` 값이 `true`인 프린터를 선택하세요.

CloudPrint에서 API 클라이언트를 만들고 `printers:read`, `documents:write`, `print_jobs:write`, `print_jobs:read` 권한을 부여합니다. 클라이언트 시크릿은 서버에만 보관하세요. Node.js 22 이상을 사용하는 프로젝트에서 SDK를 설치합니다.

```sh
npm install @cloudprint/sdk
```

## Code 128 바코드가 들어간 테스트 라벨 인쇄하기

1. 아래 예제를 `print-zpl.mjs`로 저장하고 `CLOUDPRINT_CLIENT_ID`와 `CLOUDPRINT_CLIENT_SECRET`을 설정합니다. `CLOUDPRINT_PRINTER_ID`를 설정하지 않은 상태로 `node print-zpl.mjs`를 실행하면 온라인 상태이며 ZPL과 RAW 전송을 지원하는 프린터가 표시됩니다. 프린터가 보이지 않으면 에이전트와 인쇄 대기열이 정상인지 확인한 뒤, ZPL 언어 프로필과 RAW 전송 지원 여부를 확인하세요.
2. 선택한 프린터의 `printer_id`를 `CLOUDPRINT_PRINTER_ID`에 넣고, 이번 작업에 사용할 고유한 멱등성 키를 `CLOUDPRINT_PRINT_KEY`에 설정합니다. 라벨 용지를 넣고 `node print-zpl.mjs`를 다시 실행해 테스트 작업 한 건을 보냅니다.

예제는 코드에 들어 있는 ZPL을 사용해 `CLOUDPRINT DEMO` 문구와 `ORDER-1042`를 담은 Code 128 바코드를 인쇄합니다. 외부 `.zpl` 파일을 준비할 필요는 없습니다. 템플릿 크기는 800 × 400도트이며, 203 dpi 프린터에서는 약 100 × 50 mm입니다. 다른 크기의 용지나 해상도를 사용한다면 도트 단위의 크기와 배치 좌표를 그에 맞게 조정하세요.

스크립트는 ZPL 바이트를 Base64로 인코딩한 뒤 `createPrintJobFromBase64()`를 호출합니다. 요청의 `document_format`에는 `'raw'`, `document_raw_language`에는 `'zpl'`을 지정합니다.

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

반환된 `print_job_id`를 저장하고 `getPrintJob()`으로 상태를 확인합니다. `printed`는 운영체제의 인쇄 대기열이 작업을 받았다는 뜻입니다. 운영에 적용하기 전에는 출력된 테스트 라벨 한 장을 눈으로 확인하고 바코드를 스캔하세요.

작업 제출 중 응답 시간이 초과되면 같은 요청 데이터와 같은 키로 다시 시도합니다. 의도적으로 한 장 더 인쇄할 때는 새 키를 사용하세요.

[라벨 인쇄 가이드(영문)](https://cloudprint.me/docs/guides/label-printing/) · [PDF 및 RAW 인쇄 형식(영문)](https://cloudprint.me/docs/guides/print-formats/) · [npm의 Node.js SDK](https://www.npmjs.com/package/@cloudprint/sdk)
