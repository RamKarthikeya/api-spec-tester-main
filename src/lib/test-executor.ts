import { TestCase, TestResult, TestResultStatus } from '@/types/api-testing';

export interface ExecutorConfig {
  baseUrl: string;
  timeout?: number;
  defaultHeaders?: Record<string, string>;
  retries?: number;
}

export async function executeTestCase(
  testCase: TestCase,
  config: ExecutorConfig
): Promise<TestResult> {
  const startTime = performance.now();
  const { baseUrl, timeout = 30000, defaultHeaders = {}, retries = 0 } = config;

  let lastError: Error | null = null;
  let attempt = 0;

  while (attempt <= retries) {
    try {
      const url = new URL(testCase.endpoint, baseUrl);

      // Add query params
      if (testCase.queryParams) {
        for (const [key, value] of Object.entries(testCase.queryParams)) {
          url.searchParams.set(key, String(value));
        }
      }

      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...defaultHeaders,
        ...testCase.headers,
      };

      const fetchOptions: RequestInit = {
        method: testCase.method,
        headers,
        signal: AbortSignal.timeout(timeout),
      };

      if (testCase.body !== undefined && ['POST', 'PUT', 'PATCH'].includes(testCase.method)) {
        fetchOptions.body = JSON.stringify(testCase.body);
      }

      const response = await fetch(url.toString(), fetchOptions);
      const endTime = performance.now();
      const responseTime = Math.round(endTime - startTime);

      let responseBody: unknown;
      const contentType = response.headers.get('content-type');
      
      if (contentType?.includes('application/json')) {
        try {
          responseBody = await response.json();
        } catch {
          responseBody = await response.text();
        }
      } else {
        responseBody = await response.text();
      }

      const responseHeaders: Record<string, string> = {};
      response.headers.forEach((value, key) => {
        responseHeaders[key] = value;
      });

      const status = determineTestStatus(testCase, response.status);
      const validationErrors = validateResponse(testCase, response.status, responseBody);

      return {
        testCase,
        status: validationErrors.length > 0 ? 'failed' : status,
        actualStatus: response.status,
        responseTime,
        responseBody,
        responseHeaders,
        validationErrors: validationErrors.length > 0 ? validationErrors : undefined,
        executedAt: new Date(),
      };
    } catch (error) {
      lastError = error as Error;
      attempt++;
      
      if (attempt <= retries) {
        await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
      }
    }
  }

  const endTime = performance.now();
  
  return {
    testCase,
    status: 'failed',
    responseTime: Math.round(endTime - startTime),
    errorMessage: lastError?.message || 'Unknown error during test execution',
    executedAt: new Date(),
  };
}

function determineTestStatus(testCase: TestCase, actualStatus: number): TestResultStatus {
  if (testCase.expectedStatus.includes(actualStatus)) {
    return 'passed';
  }

  // Check if the status code indicates the feature isn't implemented
  if (actualStatus === 501) {
    return 'not_implemented';
  }

  return 'failed';
}

function validateResponse(
  testCase: TestCase,
  actualStatus: number,
  responseBody: unknown
): string[] {
  const errors: string[] = [];

  if (!testCase.expectedStatus.includes(actualStatus)) {
    errors.push(
      `Expected status ${testCase.expectedStatus.join(' or ')} but got ${actualStatus}`
    );
  }

  // Validate FastAPI validation error structure for 422
  if (actualStatus === 422) {
    if (responseBody && typeof responseBody === 'object') {
      const body = responseBody as Record<string, unknown>;
      if (!body.detail) {
        errors.push('422 response missing "detail" field (FastAPI HTTPValidationError structure)');
      }
    }
  }

  return errors;
}

export async function executeTestCases(
  testCases: TestCase[],
  config: ExecutorConfig,
  onProgress?: (completed: number, total: number, result: TestResult) => void,
  parallel = false
): Promise<TestResult[]> {
  const results: TestResult[] = [];

  if (parallel) {
    const chunks = chunkArray(testCases, 5);
    let completed = 0;

    for (const chunk of chunks) {
      const chunkResults = await Promise.all(
        chunk.map(tc => executeTestCase(tc, config))
      );
      
      for (const result of chunkResults) {
        completed++;
        results.push(result);
        onProgress?.(completed, testCases.length, result);
      }
    }
  } else {
    for (let i = 0; i < testCases.length; i++) {
      const result = await executeTestCase(testCases[i], config);
      results.push(result);
      onProgress?.(i + 1, testCases.length, result);
    }
  }

  return results;
}

function chunkArray<T>(array: T[], size: number): T[][] {
  const chunks: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    chunks.push(array.slice(i, i + size));
  }
  return chunks;
}
