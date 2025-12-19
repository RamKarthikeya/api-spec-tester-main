import { OpenAPISpec } from '@/types/api-testing';

export interface FetchResult {
  success: boolean;
  spec?: OpenAPISpec;
  error?: string;
}

export async function fetchOpenAPISpec(baseUrl: string): Promise<FetchResult> {
  const url = baseUrl.endsWith('/') ? baseUrl.slice(0, -1) : baseUrl;
  const openApiUrl = `${url}/openapi.json`;

  try {
    const response = await fetch(openApiUrl, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      return {
        success: false,
        error: `Failed to fetch OpenAPI spec: ${response.status} ${response.statusText}`,
      };
    }

    const spec = await response.json() as OpenAPISpec;

    // Validate OpenAPI version
    if (!spec.openapi || !spec.openapi.startsWith('3.')) {
      return {
        success: false,
        error: `Unsupported OpenAPI version: ${spec.openapi || 'unknown'}. Only OpenAPI 3.x is supported.`,
      };
    }

    // Basic validation
    if (!spec.paths || Object.keys(spec.paths).length === 0) {
      return {
        success: false,
        error: 'OpenAPI spec contains no paths/endpoints.',
      };
    }

    return {
      success: true,
      spec,
    };
  } catch (error) {
    if (error instanceof TypeError && error.message.includes('fetch')) {
      return {
        success: false,
        error: 'Unable to reach the API. Please check the URL and ensure CORS is enabled.',
      };
    }
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error occurred',
    };
  }
}
