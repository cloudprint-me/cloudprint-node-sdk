import { readFileSync, writeFileSync } from 'node:fs';

const root = new URL('../', import.meta.url);
const args = process.argv.slice(2);
const check = args.includes('--check');
const externalSpec = args.find(arg => arg !== '--check');
const snapshot = new URL('contract/openapi.json', root);
const json = readFileSync(externalSpec ?? snapshot, 'utf8');
const api = JSON.parse(json);
const declaration = '// Generated from contract/openapi.json by npm run generate.\n\n';
const quote = JSON.stringify;

function resolve(value) {
  if (!value.$ref) return value;
  return value.$ref.slice(2).split('/').reduce((node, key) => node[key], api);
}

function objectType(properties = {}, required = [], additionalProperties) {
  const fields = Object.entries(properties).map(([name, schema]) =>
    `${quote(name)}${required.includes(name) ? '' : '?'}: ${schemaType(schema)};`
  );
  for (const name of required) {
    if (!Object.hasOwn(properties, name)) fields.push(`${quote(name)}: unknown;`);
  }
  if (additionalProperties) {
    const type = additionalProperties === true ? 'unknown' : schemaType(additionalProperties);
    fields.push(`[key: string]: ${type};`);
  }
  return fields.length ? `{\n${indent(fields.join('\n'))}\n}` : 'Record<string, unknown>';
}

function indent(text) {
  return text.replace(/^/gm, '  ');
}

function schemaType(schema) {
  if (schema.$ref) {
    if (!schema.$ref.startsWith('#/components/schemas/')) throw new Error(schema.$ref);
    return schema.$ref.split('/').at(-1);
  }
  if (schema.allOf) return schema.allOf.map(schemaType).join(' & ');
  if (schema.oneOf) {
    const { oneOf, ...base } = schema;
    return `${schemaType(base)} & (${oneOf.map(schemaType).join(' | ')})`;
  }
  if (schema.enum) {
    const values = [...new Set([...schema.enum, ...(schema.type?.includes('null') ? [null] : [])])];
    return values.map(quote).join(' | ');
  }
  if (Array.isArray(schema.type)) {
    return schema.type.map(type => schemaType({ ...schema, type })).join(' | ');
  }
  switch (schema.type) {
    case 'string':
      return schema.format === 'binary' ? 'Blob | Uint8Array' : 'string';
    case 'integer':
    case 'number':
      return 'number';
    case 'boolean':
    case 'null':
      return schema.type;
    case 'array':
      return `Array<${schemaType(schema.items)}>`;
    case 'object':
      return objectType(schema.properties, schema.required, schema.additionalProperties);
    default:
      throw new Error(`Unsupported schema ${quote(schema)}`);
  }
}

function operation(o, path, method) {
  const { operationId: id } = o;
  if (!/^[a-z][A-Za-z0-9]+$/.test(id)) throw new Error(`Invalid operationId at ${path}`);
  const params = (o.parameters ?? []).map(resolve);
  const pathParams = params.filter(p => p.in === 'path');
  const query = params.filter(p => p.in === 'query');
  const key = params.find(p => p.name === 'Idempotency-Key' && p.in === 'header');
  const content = Object.entries(o.requestBody?.content ?? {});
  const [encoding, body] = content[0] ?? [];
  if (content.length > 1 || (encoding && ![
    'application/json', 'multipart/form-data', 'application/x-www-form-urlencoded',
  ].includes(encoding))) throw new Error(`Unsupported request body for ${id}`);

  const security = o.security?.[0];
  const auth = security ? Object.keys(security)[0] : 'none';
  if ((o.security?.length ?? 0) > 1 || Object.keys(security ?? {}).length > 1 ||
      !['none', 'BearerAuth', 'developerApplicationAssertion'].includes(auth)) {
    throw new Error(`Unsupported authentication for ${id}`);
  }

  const success = Object.entries(o.responses).filter(([status]) => /^2\d\d$/.test(status));
  const types = [...new Set(success.map(([, r]) => {
    if (!r.content) return 'void';
    if (r.content['application/json']) return schemaType(r.content['application/json'].schema);
    if (r.content['application/octet-stream']) return 'Response';
    throw new Error(`Unsupported response for ${id}`);
  }))];
  if (types.length !== 1) throw new Error(`Unexpected success responses for ${id}`);
  const [resultType] = types;
  const result = resultType === 'void' ? 'empty' : resultType === 'Response' ? 'binary' : 'json';

  const fields = pathParams.map(p => `${p.name}: ${schemaType(p.schema)};`);
  if (query.length) {
    const queryType = objectType(Object.fromEntries(query.map(p => [p.name, p.schema])),
      query.filter(p => p.required).map(p => p.name));
    fields.push(`query${query.some(p => p.required) ? '' : '?'}: ${queryType};`);
  }
  if (body) {
    const schema = encoding === 'multipart/form-data'
      ? { ...body.schema, properties: { ...body.schema.properties, filename: { type: 'string' } } }
      : body.schema;
    fields.push(`body${o.requestBody.required ? '' : '?'}: ${schemaType(schema)};`);
  }
  if (key) fields.push(`idempotencyKey${key.required ? '' : '?'}: string;`);
  return {
    id,
    resultType,
    fields,
    required: Boolean(pathParams.length || o.requestBody?.required || key?.required || query.some(p => p.required)),
    summary: o.summary,
    scopes: o['x-required-scopes'],
    metadata: {
      id, method: method.toUpperCase(), path, auth, encoding, result,
      bodyRequired: o.requestBody?.required || undefined,
      success: success.map(([status]) => Number(status)),
      idempotencyRequired: key?.required || undefined,
    },
  };
}

const operations = Object.entries(api.paths).flatMap(([path, item]) =>
  Object.entries(item).map(([method, o]) => operation(o, path, method))
);
const runtime = `'use strict';\n\n${declaration}${operations.map(({ id, metadata }) =>
  `const ${id} = ${quote(metadata)};`
).join('\n')}\n\nclass CloudPrintOperations {
  #request;

  constructor(request) {
    this.#request = request;
  }

${operations.map(({ id }) =>
  `  ${id}(options) {\n    return this.#request(${id}, options);\n  }`
).join('\n\n')}
}

module.exports = { CloudPrintOperations };\n`;

const optionName = id => `${id[0].toUpperCase()}${id.slice(1)}Options`;
const permissions = resolve(api.components.schemas.IssueInstallationAccessTokenRequest).properties.permissions.items;
const types = `${declaration}export interface RequestOptions {
  requestId?: string;
  signal?: AbortSignal;
  timeoutMs?: number;
}

export type PrintPermission = ${schemaType(permissions)};

${Object.entries(api.components.schemas).map(([name, schema]) =>
  `export type ${name} = ${schemaType(schema)};`
).join('\n\n')}

${operations.map(({ id, fields }) => `export type ${optionName(id)} = RequestOptions${fields.length
  ? ` & {\n${indent(fields.join('\n'))}\n}`
  : ''};`).join('\n\n')}

export declare class CloudPrintOperations {
  protected constructor(request: (operation: unknown, options: unknown) => Promise<unknown>);
${operations.map(({ id, required, summary, scopes, resultType }) =>
  `  /** ${summary}${scopes?.length ? ` Permissions: ${scopes.join(', ')}.` : ''} */\n` +
  `  ${id}(options${required ? '' : '?'}: ${optionName(id)}): Promise<${resultType}>;`
).join('\n')}
}
`;

for (const [file, contents] of [['lib/generated.cjs', runtime], ['lib/generated.d.cts', types]]) {
  const target = new URL(file, root);
  if (check) {
    if (readFileSync(target, 'utf8') !== contents) throw new Error(`${file} is stale. Run npm run generate.`);
  } else {
    writeFileSync(target, contents);
  }
}
if (externalSpec && !check) writeFileSync(snapshot, json);
