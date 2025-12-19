import { TestResult, TestSummary, TestCaseType } from '@/types/api-testing';

export function generateSummary(results: TestResult[]): TestSummary {
  const passed = results.filter(r => r.status === 'passed').length;
  const failed = results.filter(r => r.status === 'failed').length;
  const skipped = results.filter(r => r.status === 'skipped').length;
  const notImplemented = results.filter(r => r.status === 'not_implemented').length;
  const total = results.length;

  const responseTimes = results
    .filter(r => r.responseTime !== undefined)
    .map(r => r.responseTime!);
  
  const avgResponseTime = responseTimes.length > 0
    ? Math.round(responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length)
    : 0;

  const byType: Record<TestCaseType, { total: number; passed: number; failed: number }> = {
    positive: { total: 0, passed: 0, failed: 0 },
    negative: { total: 0, passed: 0, failed: 0 },
    boundary: { total: 0, passed: 0, failed: 0 },
    security: { total: 0, passed: 0, failed: 0 },
  };

  const byEndpoint: Record<string, { total: number; passed: number; failed: number }> = {};

  for (const result of results) {
    const type = result.testCase.type;
    byType[type].total++;
    if (result.status === 'passed') byType[type].passed++;
    if (result.status === 'failed') byType[type].failed++;

    const endpointKey = `${result.testCase.method} ${result.testCase.endpoint}`;
    if (!byEndpoint[endpointKey]) {
      byEndpoint[endpointKey] = { total: 0, passed: 0, failed: 0 };
    }
    byEndpoint[endpointKey].total++;
    if (result.status === 'passed') byEndpoint[endpointKey].passed++;
    if (result.status === 'failed') byEndpoint[endpointKey].failed++;
  }

  return {
    total,
    passed,
    failed,
    skipped,
    notImplemented,
    passRate: total > 0 ? Math.round((passed / total) * 100) : 0,
    avgResponseTime,
    byType,
    byEndpoint,
  };
}

export function exportToJSON(results: TestResult[], summary: TestSummary): string {
  const report = {
    generatedAt: new Date().toISOString(),
    summary,
    results: results.map(r => ({
      id: r.testCase.id,
      name: r.testCase.name,
      type: r.testCase.type,
      endpoint: r.testCase.endpoint,
      method: r.testCase.method,
      expectedStatus: r.testCase.expectedStatus,
      actualStatus: r.actualStatus,
      status: r.status,
      responseTime: r.responseTime,
      errorMessage: r.errorMessage,
      validationErrors: r.validationErrors,
      executedAt: r.executedAt.toISOString(),
    })),
  };

  return JSON.stringify(report, null, 2);
}

export function exportToCSV(results: TestResult[]): string {
  const headers = [
    'ID',
    'Name',
    'Type',
    'Method',
    'Endpoint',
    'Expected Status',
    'Actual Status',
    'Result',
    'Response Time (ms)',
    'Error Message',
    'Executed At',
  ];

  const rows = results.map(r => [
    r.testCase.id,
    `"${r.testCase.name.replace(/"/g, '""')}"`,
    r.testCase.type,
    r.testCase.method,
    r.testCase.endpoint,
    r.testCase.expectedStatus.join('|'),
    r.actualStatus ?? '',
    r.status.toUpperCase(),
    r.responseTime ?? '',
    r.errorMessage ? `"${r.errorMessage.replace(/"/g, '""')}"` : '',
    r.executedAt.toISOString(),
  ]);

  return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
}

export function downloadFile(content: string, filename: string, type: string) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
