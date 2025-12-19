import { supabase } from '@/integrations/supabase/client';
import { OpenAPISpec, EndpointInfo, TestCase, HttpMethod } from '@/types/api-testing';
import { AIGenerationResult, AIGeneratedTestCase } from '@/types/test-session';

let testIdCounter = 0;

function generateId(): string {
  return `ai_test_${++testIdCounter}_${Date.now()}`;
}

export async function generateAITestCases(
  spec: OpenAPISpec,
  endpoints: EndpointInfo[],
  existingData: Record<string, unknown[]>
): Promise<AIGenerationResult> {
  try {
    const { data, error } = await supabase.functions.invoke('generate-tests', {
      body: {
        openApiSpec: spec,
        existingData,
        endpoints: endpoints.map(e => ({
          path: e.path,
          method: e.method,
          summary: e.summary,
          parameters: e.parameters,
          requestBody: e.requestBody,
          responses: e.responses,
        })),
      },
    });

    if (error) {
      console.error('Edge function error:', error);
      return { success: false, error: error.message };
    }

    if (!data?.success) {
      return { success: false, error: data?.error || 'Failed to generate tests' };
    }

    return {
      success: true,
      data: data.data,
      tokensUsed: data.tokensUsed,
    };
  } catch (err) {
    console.error('AI test generation error:', err);
    return { 
      success: false, 
      error: err instanceof Error ? err.message : 'Unknown error' 
    };
  }
}

export function convertAITestCasesToTestCases(
  aiTestCases: AIGeneratedTestCase[],
  pathParams: Record<string, Record<string, unknown>>
): TestCase[] {
  testIdCounter = 0;
  
  return aiTestCases.map(aiCase => {
    // Build the path with path params if needed
    let resolvedEndpoint = aiCase.endpoint;
    const endpointParams = pathParams[aiCase.endpoint] || {};
    
    for (const [key, value] of Object.entries(endpointParams)) {
      resolvedEndpoint = resolvedEndpoint.replace(`{${key}}`, String(value));
    }

    return {
      id: generateId(),
      name: aiCase.name,
      description: aiCase.description,
      type: aiCase.type,
      endpoint: resolvedEndpoint,
      method: aiCase.method as HttpMethod,
      queryParams: aiCase.queryParams,
      headers: aiCase.headers,
      body: aiCase.body,
      expectedStatus: aiCase.expectedStatus,
      tags: aiCase.tags,
    };
  });
}

export function groupTestCasesByPhase(testCases: TestCase[]): {
  get: TestCase[];
  post: TestCase[];
  putPatch: TestCase[];
  delete: TestCase[];
} {
  return {
    get: testCases.filter(tc => tc.method === 'GET'),
    post: testCases.filter(tc => tc.method === 'POST'),
    putPatch: testCases.filter(tc => tc.method === 'PUT' || tc.method === 'PATCH'),
    delete: testCases.filter(tc => tc.method === 'DELETE'),
  };
}

export function orderEndpointsByDependency(endpoints: EndpointInfo[]): EndpointInfo[] {
  // Simple dependency ordering: endpoints without path params first
  // Then endpoints with path params (they likely depend on created resources)
  const withoutParams = endpoints.filter(e => !e.path.includes('{'));
  const withParams = endpoints.filter(e => e.path.includes('{'));
  
  return [...withoutParams, ...withParams];
}
