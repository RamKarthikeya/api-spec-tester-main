import { TestCase, TestResult, HttpMethod } from '@/types/api-testing';
import { TrackedResource, TestSession, TestPhase } from '@/types/test-session';
import { executeTestCase, ExecutorConfig } from './test-executor';

export interface WorkflowCallbacks {
  onPhaseChange: (phase: TestPhase) => void;
  onGatherComplete: (data: Record<string, unknown[]>) => void;
  onResourceCreated: (resource: TrackedResource) => void;
  onTestComplete: (result: TestResult) => void;
  onProgress: (current: number, total: number, phase: TestPhase) => void;
}

export async function gatherExistingData(
  endpoints: { path: string; method: HttpMethod }[],
  config: ExecutorConfig,
  onProgress?: (current: number, total: number) => void
): Promise<Record<string, unknown[]>> {
  const existingData: Record<string, unknown[]> = {};
  const getEndpoints = endpoints.filter(e => e.method === 'GET' && !e.path.includes('{'));

  for (let i = 0; i < getEndpoints.length; i++) {
    const endpoint = getEndpoints[i];
    onProgress?.(i + 1, getEndpoints.length);

    try {
      const url = new URL(endpoint.path, config.baseUrl);
      const response = await fetch(url.toString(), {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...config.defaultHeaders,
        },
        signal: AbortSignal.timeout(config.timeout || 30000),
      });

      if (response.ok) {
        const data = await response.json();
        existingData[endpoint.path] = Array.isArray(data) ? data : [data];
      }
    } catch (error) {
      console.warn(`Failed to gather data from ${endpoint.path}:`, error);
      existingData[endpoint.path] = [];
    }
  }

  return existingData;
}

export function extractResourceId(responseData: unknown): string | number | null {
  if (!responseData || typeof responseData !== 'object') return null;
  
  const data = responseData as Record<string, unknown>;
  
  // Try common ID field names
  const idFields = ['id', 'ID', '_id', 'uuid', 'resourceId', 'resource_id'];
  for (const field of idFields) {
    if (data[field] !== undefined && data[field] !== null) {
      return data[field] as string | number;
    }
  }
  
  return null;
}

export async function executeWithTracking(
  testCase: TestCase,
  config: ExecutorConfig
): Promise<{ result: TestResult; resource?: TrackedResource }> {
  const result = await executeTestCase(testCase, config);
  
  // Track created resources for POST requests
  if (testCase.method === 'POST' && result.status === 'passed' && result.responseBody) {
    const resourceId = extractResourceId(result.responseBody);
    
    if (resourceId !== null) {
      const resource: TrackedResource = {
        id: `res_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        endpoint: testCase.endpoint,
        method: 'POST',
        requestBody: testCase.body,
        responseId: resourceId,
        createdAt: new Date(),
        status: 'created',
        responseData: result.responseBody,
      };
      
      return { result, resource };
    }
  }
  
  return { result };
}

export async function executeSafeWorkflow(
  testCases: TestCase[],
  config: ExecutorConfig,
  callbacks: Partial<WorkflowCallbacks>
): Promise<{
  results: TestResult[];
  createdResources: TrackedResource[];
}> {
  const results: TestResult[] = [];
  const createdResources: TrackedResource[] = [];
  
  // Group test cases by method
  const getCases = testCases.filter(tc => tc.method === 'GET');
  const postCases = testCases.filter(tc => tc.method === 'POST');
  const putPatchCases = testCases.filter(tc => tc.method === 'PUT' || tc.method === 'PATCH');
  const deleteCases = testCases.filter(tc => tc.method === 'DELETE');
  
  const totalTests = testCases.length;
  let completed = 0;

  // Phase 1: Execute GET tests
  callbacks.onPhaseChange?.('gather');
  for (const testCase of getCases) {
    const result = await executeTestCase(testCase, config);
    results.push(result);
    completed++;
    callbacks.onTestComplete?.(result);
    callbacks.onProgress?.(completed, totalTests, 'gather');
  }

  // Phase 2: Execute POST tests and track created resources
  callbacks.onPhaseChange?.('create');
  for (const testCase of postCases) {
    const { result, resource } = await executeWithTracking(testCase, config);
    results.push(result);
    
    if (resource) {
      createdResources.push(resource);
      callbacks.onResourceCreated?.(resource);
    }
    
    completed++;
    callbacks.onTestComplete?.(result);
    callbacks.onProgress?.(completed, totalTests, 'create');
  }

  // Phase 3: Execute PUT/PATCH tests using created resource IDs
  callbacks.onPhaseChange?.('update');
  for (const testCase of putPatchCases) {
    // Try to find a created resource for this endpoint pattern
    const matchingResource = findMatchingResource(testCase.endpoint, createdResources);
    
    let modifiedTestCase = testCase;
    if (matchingResource && testCase.endpoint.includes('{')) {
      // Replace path parameter with created resource ID
      modifiedTestCase = {
        ...testCase,
        endpoint: replaceIdInPath(testCase.endpoint, matchingResource.responseId),
      };
    }
    
    const result = await executeTestCase(modifiedTestCase, config);
    
    // Track updates
    if (matchingResource && result.status === 'passed') {
      matchingResource.status = 'updated';
    }
    
    results.push(result);
    completed++;
    callbacks.onTestComplete?.(result);
    callbacks.onProgress?.(completed, totalTests, 'update');
  }

  // Phase 4: Execute DELETE tests using created resource IDs
  callbacks.onPhaseChange?.('delete');
  for (const testCase of deleteCases) {
    const matchingResource = findMatchingResource(testCase.endpoint, createdResources);
    
    let modifiedTestCase = testCase;
    if (matchingResource && testCase.endpoint.includes('{')) {
      modifiedTestCase = {
        ...testCase,
        endpoint: replaceIdInPath(testCase.endpoint, matchingResource.responseId),
      };
    }
    
    const result = await executeTestCase(modifiedTestCase, config);
    
    // Track deletions
    if (matchingResource && result.status === 'passed') {
      matchingResource.status = 'deleted';
    }
    
    results.push(result);
    completed++;
    callbacks.onTestComplete?.(result);
    callbacks.onProgress?.(completed, totalTests, 'delete');
  }

  callbacks.onPhaseChange?.('done');
  
  return { results, createdResources };
}

function findMatchingResource(
  endpoint: string,
  resources: TrackedResource[]
): TrackedResource | undefined {
  // Extract base path without ID parameter
  const basePath = endpoint.replace(/\{[^}]+\}$/, '').replace(/\/$/, '');
  
  return resources.find(r => {
    const resourceBasePath = r.endpoint.replace(/\{[^}]+\}$/, '').replace(/\/$/, '');
    return basePath === resourceBasePath && r.status !== 'deleted';
  });
}

function replaceIdInPath(path: string, id: string | number | null): string {
  if (id === null) return path;
  return path.replace(/\{[^}]+\}/, String(id));
}

export async function cleanupResources(
  resources: TrackedResource[],
  config: ExecutorConfig,
  onProgress?: (current: number, total: number) => void
): Promise<{ success: boolean; errors: string[] }> {
  const errors: string[] = [];
  const toDelete = resources.filter(r => r.status !== 'deleted' && r.responseId !== null);
  
  for (let i = 0; i < toDelete.length; i++) {
    const resource = toDelete[i];
    onProgress?.(i + 1, toDelete.length);
    
    try {
      const endpoint = replaceIdInPath(resource.endpoint, resource.responseId);
      const url = new URL(endpoint, config.baseUrl);
      
      const response = await fetch(url.toString(), {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...config.defaultHeaders,
        },
        signal: AbortSignal.timeout(config.timeout || 30000),
      });
      
      if (response.ok || response.status === 204 || response.status === 404) {
        resource.status = 'deleted';
      } else {
        errors.push(`Failed to delete ${endpoint}: ${response.status}`);
        resource.status = 'failed';
      }
    } catch (error) {
      errors.push(`Error deleting resource: ${error}`);
      resource.status = 'failed';
    }
  }
  
  return { success: errors.length === 0, errors };
}
