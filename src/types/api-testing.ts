export interface OpenAPISpec {
  openapi: string;
  info: {
    title: string;
    version: string;
    description?: string;
  };
  paths: Record<string, PathItem>;
  components?: {
    schemas?: Record<string, SchemaObject>;
  };
}

export interface PathItem {
  get?: Operation;
  post?: Operation;
  put?: Operation;
  patch?: Operation;
  delete?: Operation;
  parameters?: Parameter[];
}

export interface Operation {
  operationId?: string;
  summary?: string;
  description?: string;
  tags?: string[];
  parameters?: Parameter[];
  requestBody?: RequestBody;
  responses: Record<string, Response>;
  security?: SecurityRequirement[];
}

export interface Parameter {
  name: string;
  in: 'query' | 'path' | 'header' | 'cookie';
  required?: boolean;
  schema?: SchemaObject;
  description?: string;
}

export interface RequestBody {
  required?: boolean;
  content: Record<string, MediaType>;
}

export interface MediaType {
  schema?: SchemaObject;
}

export interface Response {
  description: string;
  content?: Record<string, MediaType>;
}

export interface SchemaObject {
  type?: string;
  format?: string;
  properties?: Record<string, SchemaObject>;
  items?: SchemaObject;
  required?: string[];
  enum?: (string | number)[];
  minimum?: number;
  maximum?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string;
  $ref?: string;
  allOf?: SchemaObject[];
  anyOf?: SchemaObject[];
  oneOf?: SchemaObject[];
  default?: unknown;
  example?: unknown;
  nullable?: boolean;
}

export interface SecurityRequirement {
  [key: string]: string[];
}

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';

export type TestCaseType = 'positive' | 'negative' | 'boundary' | 'security';

export interface TestCase {
  id: string;
  name: string;
  description: string;
  type: TestCaseType;
  endpoint: string;
  method: HttpMethod;
  pathParams?: Record<string, unknown>;
  queryParams?: Record<string, unknown>;
  headers?: Record<string, string>;
  body?: unknown;
  expectedStatus: number[];
  tags?: string[];
}

export type TestResultStatus = 'passed' | 'failed' | 'skipped' | 'not_implemented';

export interface TestResult {
  testCase: TestCase;
  status: TestResultStatus;
  actualStatus?: number;
  responseTime?: number;
  responseBody?: unknown;
  responseHeaders?: Record<string, string>;
  errorMessage?: string;
  validationErrors?: string[];
  executedAt: Date;
}

export interface EndpointInfo {
  path: string;
  method: HttpMethod;
  operationId?: string;
  summary?: string;
  parameters: Parameter[];
  requestBody?: RequestBody;
  responses: Record<string, Response>;
  security?: SecurityRequirement[];
}

export interface TestSummary {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  notImplemented: number;
  passRate: number;
  avgResponseTime: number;
  byType: Record<TestCaseType, { total: number; passed: number; failed: number }>;
  byEndpoint: Record<string, { total: number; passed: number; failed: number }>;
}
