import {
  OpenAPISpec,
  EndpointInfo,
  TestCase,
  TestCaseType,
  SchemaObject,
  HttpMethod,
} from '@/types/api-testing';
import { resolveSchema, getRequestBodySchema } from './openapi-parser';

let testIdCounter = 0;

function generateId(): string {
  return `test_${++testIdCounter}_${Date.now()}`;
}

function getSemanticValue(name: string, schema: SchemaObject | undefined): unknown {
  const lowerName = name.toLowerCase();
  
  // Email patterns
  if (lowerName.includes('email')) {
    return `test_${Date.now()}@example.com`;
  }
  
  // URL patterns
  if (lowerName.includes('url') || lowerName.includes('website') || lowerName.includes('link')) {
    return 'https://example.com/test';
  }
  
  // Phone patterns
  if (lowerName.includes('phone') || lowerName.includes('tel')) {
    return '+1234567890';
  }
  
  // Name patterns
  if (lowerName.includes('name') && !lowerName.includes('username')) {
    if (lowerName.includes('first')) return 'John';
    if (lowerName.includes('last')) return 'Doe';
    if (lowerName.includes('full')) return 'John Doe';
    return `TestName_${Date.now().toString(36)}`;
  }
  
  // Username
  if (lowerName.includes('username') || lowerName.includes('user_name')) {
    return `user_${Date.now().toString(36)}`;
  }
  
  // Password
  if (lowerName.includes('password') || lowerName.includes('pwd')) {
    return 'TestPass123!';
  }
  
  // ID patterns
  if (lowerName === 'id' || lowerName.endsWith('_id') || lowerName.endsWith('id')) {
    if (schema?.type === 'string') {
      return `id_${Date.now()}`;
    }
    return 1;
  }
  
  // Date patterns
  if (lowerName.includes('date') || lowerName.includes('time')) {
    if (lowerName.includes('created') || lowerName.includes('updated')) {
      return new Date().toISOString();
    }
    return '2024-01-15';
  }
  
  // Price/Amount patterns
  if (lowerName.includes('price') || lowerName.includes('amount') || lowerName.includes('cost')) {
    return 99.99;
  }
  
  // Quantity patterns
  if (lowerName.includes('quantity') || lowerName.includes('count') || lowerName.includes('num')) {
    return 1;
  }
  
  // Description/Content
  if (lowerName.includes('description') || lowerName.includes('content') || lowerName.includes('text')) {
    return 'Test description content';
  }
  
  // Title/Subject
  if (lowerName.includes('title') || lowerName.includes('subject')) {
    return `Test Title ${Date.now().toString(36)}`;
  }
  
  // Status
  if (lowerName.includes('status')) {
    return 'active';
  }
  
  // Boolean flags
  if (lowerName.includes('is_') || lowerName.includes('has_') || lowerName.startsWith('is') || lowerName.startsWith('has')) {
    return true;
  }
  
  // Age
  if (lowerName === 'age') {
    return 25;
  }
  
  // Address
  if (lowerName.includes('address')) {
    if (lowerName.includes('city')) return 'New York';
    if (lowerName.includes('country')) return 'USA';
    if (lowerName.includes('zip') || lowerName.includes('postal')) return '10001';
    return '123 Test Street';
  }
  
  return null;
}

function generateValidValue(schema: SchemaObject | undefined, fieldName?: string): unknown {
  if (!schema) return 'test_value';
  
  // Try semantic value first
  if (fieldName) {
    const semantic = getSemanticValue(fieldName, schema);
    if (semantic !== null) return semantic;
  }

  switch (schema.type) {
    case 'string':
      if (schema.enum && schema.enum.length > 0) return schema.enum[0];
      if (schema.format === 'email') return `test_${Date.now()}@example.com`;
      if (schema.format === 'uri' || schema.format === 'url') return 'https://example.com';
      if (schema.format === 'date') return '2024-01-15';
      if (schema.format === 'date-time') return '2024-01-15T10:30:00Z';
      if (schema.format === 'uuid') return crypto.randomUUID();
      if (schema.pattern) {
        // Generate basic pattern-compliant string
        return 'test_pattern';
      }
      if (schema.minLength) {
        const base = 'test_';
        return base.padEnd(schema.minLength, 'x');
      }
      return `test_${Date.now().toString(36)}`;
      
    case 'integer':
      if (schema.enum && schema.enum.length > 0) return schema.enum[0];
      if (schema.minimum !== undefined && schema.maximum !== undefined) {
        return Math.floor((schema.minimum + schema.maximum) / 2);
      }
      if (schema.minimum !== undefined) return schema.minimum + 1;
      if (schema.maximum !== undefined) return Math.floor(schema.maximum / 2);
      return 1;
      
    case 'number':
      if (schema.minimum !== undefined && schema.maximum !== undefined) {
        return (schema.minimum + schema.maximum) / 2;
      }
      if (schema.minimum !== undefined) return schema.minimum + 0.5;
      if (schema.maximum !== undefined) return schema.maximum / 2;
      return 10.5;
      
    case 'boolean':
      return true;
      
    case 'array':
      const itemValue = generateValidValue(schema.items, fieldName);
      const minItems = (schema as any).minItems || 1;
      return Array(minItems).fill(itemValue);
      
    case 'object':
      if (!schema.properties) return {};
      const obj: Record<string, unknown> = {};
      const required = schema.required || [];
      
      // Generate all required fields first
      for (const key of required) {
        const propSchema = schema.properties[key];
        if (propSchema) {
          obj[key] = generateValidValue(propSchema, key);
        }
      }
      
      // Add non-required fields
      for (const [key, propSchema] of Object.entries(schema.properties)) {
        if (!obj[key]) {
          obj[key] = generateValidValue(propSchema, key);
        }
      }
      return obj;
      
    default:
      return 'test_value';
  }
}

function generateInvalidTypeValue(schema: SchemaObject | undefined): unknown {
  if (!schema) return null;
  
  switch (schema.type) {
    case 'string': return 12345;
    case 'integer': return 'not_an_integer';
    case 'number': return 'not_a_number';
    case 'boolean': return 'not_a_boolean';
    case 'array': return 'not_an_array';
    case 'object': return 'not_an_object';
    default: return null;
  }
}

function generateValidRequestBody(
  schema: SchemaObject | undefined,
  spec: OpenAPISpec
): unknown {
  if (!schema) return {};
  const resolved = resolveSchema(schema, spec);
  return generateValidValue(resolved);
}

function buildPath(path: string, pathParams: Record<string, unknown>): string {
  let result = path;
  for (const [key, value] of Object.entries(pathParams)) {
    result = result.replace(`{${key}}`, String(value));
  }
  return result;
}

function shouldSkipBoundaryTest(schema: SchemaObject | undefined, fieldName: string): boolean {
  if (!schema) return true;
  const lowerName = fieldName.toLowerCase();
  
  // Skip boundary tests for IDs and relationships
  if (lowerName === 'id' || lowerName.endsWith('_id')) return true;
  
  // Skip for enum fields
  if (schema.enum) return true;
  
  return false;
}

export function generateTestCases(
  endpoints: EndpointInfo[],
  spec: OpenAPISpec
): TestCase[] {
  const testCases: TestCase[] = [];
  testIdCounter = 0;

  for (const endpoint of endpoints) {
    const pathParams: Record<string, unknown> = {};
    const queryParams: Record<string, unknown> = {};

    // Extract parameters with semantic values
    for (const param of endpoint.parameters) {
      const value = generateValidValue(param.schema, param.name);
      if (param.in === 'path') {
        pathParams[param.name] = value;
      } else if (param.in === 'query') {
        queryParams[param.name] = value;
      }
    }

    const bodySchema = getRequestBodySchema(endpoint.requestBody, spec);
    const resolvedBodySchema = bodySchema ? resolveSchema(bodySchema, spec) : undefined;
    const validBody = bodySchema ? generateValidRequestBody(bodySchema, spec) : undefined;
    const resolvedPath = buildPath(endpoint.path, pathParams);

    // ==================== POSITIVE TEST CASES ====================
    
    // Valid request
    testCases.push({
      id: generateId(),
      name: `${endpoint.method} ${endpoint.path} - Valid request`,
      description: `Successful ${endpoint.method} with valid data`,
      type: 'positive',
      endpoint: resolvedPath,
      method: endpoint.method,
      pathParams,
      queryParams: Object.keys(queryParams).length > 0 ? queryParams : undefined,
      body: validBody,
      expectedStatus: getExpectedSuccessStatus(endpoint.method),
      tags: ['positive', endpoint.method.toLowerCase()],
    });

    // ==================== NEGATIVE TEST CASES ====================
    
    // Missing required body (POST/PUT/PATCH only)
    if (['POST', 'PUT', 'PATCH'].includes(endpoint.method) && endpoint.requestBody?.required) {
      testCases.push({
        id: generateId(),
        name: `${endpoint.method} ${endpoint.path} - Missing body`,
        description: `Request without required body`,
        type: 'negative',
        endpoint: resolvedPath,
        method: endpoint.method,
        pathParams,
        body: undefined,
        expectedStatus: [400, 422],
        tags: ['negative', 'validation'],
      });
    }

    // Invalid JSON body
    if (['POST', 'PUT', 'PATCH'].includes(endpoint.method) && bodySchema) {
      testCases.push({
        id: generateId(),
        name: `${endpoint.method} ${endpoint.path} - Invalid JSON`,
        description: `Request with malformed JSON`,
        type: 'negative',
        endpoint: resolvedPath,
        method: endpoint.method,
        pathParams,
        body: 'invalid_json_string',
        expectedStatus: [400, 422],
        tags: ['negative', 'validation'],
      });
    }

    // Missing required fields
    if (resolvedBodySchema?.required && resolvedBodySchema.required.length > 0 && ['POST', 'PUT', 'PATCH'].includes(endpoint.method)) {
      testCases.push({
        id: generateId(),
        name: `${endpoint.method} ${endpoint.path} - Missing required fields`,
        description: `Request without required fields`,
        type: 'negative',
        endpoint: resolvedPath,
        method: endpoint.method,
        pathParams,
        body: {},
        expectedStatus: [400, 422],
        tags: ['negative', 'validation'],
      });
      
      // Test each required field missing individually (limit to 3)
      const requiredFields = resolvedBodySchema.required.slice(0, 3);
      for (const field of requiredFields) {
        const partialBody = { ...(validBody as Record<string, unknown>) };
        delete partialBody[field];
        
        testCases.push({
          id: generateId(),
          name: `${endpoint.method} ${endpoint.path} - Missing ${field}`,
          description: `Required field "${field}" omitted`,
          type: 'negative',
          endpoint: resolvedPath,
          method: endpoint.method,
          pathParams,
          body: partialBody,
          expectedStatus: [400, 422],
          tags: ['negative', 'validation'],
        });
      }
    }

    // Invalid data types in body
    if (resolvedBodySchema?.properties && ['POST', 'PUT', 'PATCH'].includes(endpoint.method)) {
      const properties = Object.entries(resolvedBodySchema.properties).slice(0, 2);
      for (const [key, propSchema] of properties) {
        const invalidValue = generateInvalidTypeValue(propSchema);
        if (invalidValue !== null) {
          const invalidBody = { ...(validBody as Record<string, unknown>), [key]: invalidValue };
          testCases.push({
            id: generateId(),
            name: `${endpoint.method} ${endpoint.path} - Invalid ${key} type`,
            description: `Wrong type for "${key}"`,
            type: 'negative',
            endpoint: resolvedPath,
            method: endpoint.method,
            pathParams,
            body: invalidBody,
            expectedStatus: [400, 422],
            tags: ['negative', 'validation'],
          });
        }
      }
    }

    // 404 test for endpoints with path params
    if (endpoint.parameters.some(p => p.in === 'path')) {
      const notFoundParams = { ...pathParams };
      const firstPathParam = endpoint.parameters.find(p => p.in === 'path');
      if (firstPathParam) {
        // Use a non-existent ID
        notFoundParams[firstPathParam.name] = firstPathParam.schema?.type === 'string' 
          ? 'nonexistent_999999' 
          : 999999999;
        const notFoundPath = buildPath(endpoint.path, notFoundParams);
        
        testCases.push({
          id: generateId(),
          name: `${endpoint.method} ${endpoint.path} - Not found`,
          description: `Non-existent resource`,
          type: 'negative',
          endpoint: notFoundPath,
          method: endpoint.method,
          pathParams: notFoundParams,
          body: ['POST', 'PUT', 'PATCH'].includes(endpoint.method) ? validBody : undefined,
          expectedStatus: [404],
          tags: ['negative', 'not-found'],
        });
      }
    }

    // ==================== BOUNDARY TEST CASES ====================
    
    if (resolvedBodySchema?.properties && ['POST', 'PUT', 'PATCH'].includes(endpoint.method)) {
      for (const [key, propSchema] of Object.entries(resolvedBodySchema.properties)) {
        if (shouldSkipBoundaryTest(propSchema, key)) continue;
        
        // Empty string test
        if (propSchema.type === 'string' && !propSchema.enum) {
          const emptyBody = { ...(validBody as Record<string, unknown>), [key]: '' };
          testCases.push({
            id: generateId(),
            name: `${endpoint.method} ${endpoint.path} - Empty ${key}`,
            description: `Empty string for "${key}"`,
            type: 'boundary',
            endpoint: resolvedPath,
            method: endpoint.method,
            pathParams,
            body: emptyBody,
            expectedStatus: propSchema.minLength ? [400, 422] : [200, 201, 400, 422],
            tags: ['boundary'],
          });
          
          // Max length exceeded
          if (propSchema.maxLength) {
            const longBody = { ...(validBody as Record<string, unknown>), [key]: 'x'.repeat(propSchema.maxLength + 10) };
            testCases.push({
              id: generateId(),
              name: `${endpoint.method} ${endpoint.path} - ${key} too long`,
              description: `Exceeds maxLength for "${key}"`,
              type: 'boundary',
              endpoint: resolvedPath,
              method: endpoint.method,
              pathParams,
              body: longBody,
              expectedStatus: [400, 422],
              tags: ['boundary'],
            });
          }
        }

        // Numeric boundary tests
        if (propSchema.type === 'integer' || propSchema.type === 'number') {
          // Zero
          const zeroBody = { ...(validBody as Record<string, unknown>), [key]: 0 };
          testCases.push({
            id: generateId(),
            name: `${endpoint.method} ${endpoint.path} - Zero ${key}`,
            description: `Zero value for "${key}"`,
            type: 'boundary',
            endpoint: resolvedPath,
            method: endpoint.method,
            pathParams,
            body: zeroBody,
            expectedStatus: propSchema.minimum && propSchema.minimum > 0 ? [400, 422] : [200, 201, 400, 422],
            tags: ['boundary'],
          });

          // Negative (if minimum allows)
          if (!propSchema.minimum || propSchema.minimum < 0) {
            const negativeBody = { ...(validBody as Record<string, unknown>), [key]: -1 };
            testCases.push({
              id: generateId(),
              name: `${endpoint.method} ${endpoint.path} - Negative ${key}`,
              description: `Negative value for "${key}"`,
              type: 'boundary',
              endpoint: resolvedPath,
              method: endpoint.method,
              pathParams,
              body: negativeBody,
              expectedStatus: [200, 201, 400, 422],
              tags: ['boundary'],
            });
          }

          // Exceed maximum
          if (propSchema.maximum !== undefined) {
            const maxBody = { ...(validBody as Record<string, unknown>), [key]: propSchema.maximum + 100 };
            testCases.push({
              id: generateId(),
              name: `${endpoint.method} ${endpoint.path} - ${key} exceeds max`,
              description: `Exceeds maximum for "${key}"`,
              type: 'boundary',
              endpoint: resolvedPath,
              method: endpoint.method,
              pathParams,
              body: maxBody,
              expectedStatus: [400, 422],
              tags: ['boundary'],
            });
          }
        }
      }
    }

    // ==================== SECURITY TEST CASES ====================
    
    if (endpoint.security && endpoint.security.length > 0) {
      // Missing auth
      testCases.push({
        id: generateId(),
        name: `${endpoint.method} ${endpoint.path} - No auth`,
        description: `Request without authorization`,
        type: 'security',
        endpoint: resolvedPath,
        method: endpoint.method,
        pathParams,
        body: ['POST', 'PUT', 'PATCH'].includes(endpoint.method) ? validBody : undefined,
        expectedStatus: [401, 403],
        tags: ['security', 'auth'],
      });

      // Invalid token
      testCases.push({
        id: generateId(),
        name: `${endpoint.method} ${endpoint.path} - Invalid token`,
        description: `Request with invalid auth token`,
        type: 'security',
        endpoint: resolvedPath,
        method: endpoint.method,
        pathParams,
        headers: { Authorization: 'Bearer invalid_token_xyz' },
        body: ['POST', 'PUT', 'PATCH'].includes(endpoint.method) ? validBody : undefined,
        expectedStatus: [401, 403],
        tags: ['security', 'auth'],
      });
    }
  }

  return testCases;
}

function getExpectedSuccessStatus(method: HttpMethod): number[] {
  switch (method) {
    case 'POST': return [200, 201];
    case 'DELETE': return [200, 204];
    case 'PUT': return [200];
    case 'PATCH': return [200];
    default: return [200];
  }
}
