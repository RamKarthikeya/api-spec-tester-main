import {
  OpenAPISpec,
  EndpointInfo,
  HttpMethod,
  Parameter,
  SchemaObject,
  RequestBody,
} from '@/types/api-testing';

const HTTP_METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

export function parseOpenAPISpec(spec: OpenAPISpec): EndpointInfo[] {
  const endpoints: EndpointInfo[] = [];

  for (const [path, pathItem] of Object.entries(spec.paths)) {
    const pathParams = pathItem.parameters || [];

    for (const method of HTTP_METHODS) {
      const operation = pathItem[method.toLowerCase() as keyof typeof pathItem];
      
      if (operation && typeof operation === 'object' && 'responses' in operation) {
        const allParams = [
          ...pathParams,
          ...(operation.parameters || []),
        ] as Parameter[];

        endpoints.push({
          path,
          method,
          operationId: operation.operationId,
          summary: operation.summary,
          parameters: allParams,
          requestBody: operation.requestBody as RequestBody | undefined,
          responses: operation.responses,
          security: operation.security,
        });
      }
    }
  }

  return endpoints;
}

export function resolveSchemaRef(
  ref: string,
  spec: OpenAPISpec
): SchemaObject | undefined {
  // Handle $ref like "#/components/schemas/User"
  const parts = ref.replace('#/', '').split('/');
  let current: unknown = spec;

  for (const part of parts) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }

  return current as SchemaObject;
}

export function resolveSchema(
  schema: SchemaObject | undefined,
  spec: OpenAPISpec,
  depth = 0
): SchemaObject | undefined {
  if (!schema || depth > 10) return schema;

  if (schema.$ref) {
    const resolved = resolveSchemaRef(schema.$ref, spec);
    return resolved ? resolveSchema(resolved, spec, depth + 1) : undefined;
  }

  if (schema.allOf) {
    const merged: SchemaObject = { type: 'object', properties: {}, required: [] };
    for (const subSchema of schema.allOf) {
      const resolved = resolveSchema(subSchema, spec, depth + 1);
      if (resolved?.properties) {
        merged.properties = { ...merged.properties, ...resolved.properties };
      }
      if (resolved?.required) {
        merged.required = [...(merged.required || []), ...resolved.required];
      }
    }
    return merged;
  }

  return schema;
}

export function getRequestBodySchema(
  requestBody: RequestBody | undefined,
  spec: OpenAPISpec
): SchemaObject | undefined {
  if (!requestBody?.content) return undefined;

  const jsonContent = requestBody.content['application/json'];
  if (jsonContent?.schema) {
    return resolveSchema(jsonContent.schema, spec);
  }

  return undefined;
}

export function getExpectedStatusCodes(endpoint: EndpointInfo): number[] {
  return Object.keys(endpoint.responses)
    .map((code) => parseInt(code, 10))
    .filter((code) => !isNaN(code));
}

export function getEndpointStats(endpoints: EndpointInfo[]) {
  const byMethod: Record<HttpMethod, number> = {
    GET: 0,
    POST: 0,
    PUT: 0,
    PATCH: 0,
    DELETE: 0,
  };

  const tags = new Set<string>();

  for (const endpoint of endpoints) {
    byMethod[endpoint.method]++;
  }

  return {
    total: endpoints.length,
    byMethod,
    uniqueTags: tags.size,
  };
}
