import { useState, useMemo } from 'react';
import { TestResult, TestCaseType, HttpMethod } from '@/types/api-testing';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { 
  CheckCircle2, 
  XCircle, 
  AlertCircle,
  Clock,
  Copy,
  Download,
  Filter,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import { toast } from 'sonner';
import { exportToJSON, exportToCSV, downloadFile, generateSummary } from '@/lib/report-generator';

interface ExecutionResultsProps {
  results: TestResult[];
  activeFilter: { status?: 'passed' | 'failed'; type?: TestCaseType } | null;
  onClearFilter: () => void;
}

const methodColors: Record<HttpMethod, 'get' | 'post' | 'put' | 'patch' | 'delete'> = {
  GET: 'get',
  POST: 'post',
  PUT: 'put',
  PATCH: 'patch',
  DELETE: 'delete',
};

const typeColors: Record<TestCaseType, 'positive' | 'negative' | 'boundary' | 'security'> = {
  positive: 'positive',
  negative: 'negative',
  boundary: 'boundary',
  security: 'security',
};

export function ExecutionResults({ results, activeFilter, onClearFilter }: ExecutionResultsProps) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());
  const [localFilters, setLocalFilters] = useState<{
    status: 'all' | 'passed' | 'failed';
    type: TestCaseType | 'all';
    method: HttpMethod | 'all';
  }>({
    status: 'all',
    type: 'all',
    method: 'all',
  });

  // Apply filters
  const filtered = useMemo(() => {
    let data = [...results];
    
    // Apply external filter from summary clicks
    if (activeFilter?.status) {
      data = data.filter(r => r.status === activeFilter.status);
    }
    if (activeFilter?.type) {
      data = data.filter(r => r.testCase.type === activeFilter.type);
    }
    
    // Apply local filters
    if (localFilters.status !== 'all') {
      data = data.filter(r => r.status === localFilters.status);
    }
    if (localFilters.type !== 'all') {
      data = data.filter(r => r.testCase.type === localFilters.type);
    }
    if (localFilters.method !== 'all') {
      data = data.filter(r => r.testCase.method === localFilters.method);
    }
    
    // Sort: failed first
    data.sort((a, b) => {
      if (a.status === 'failed' && b.status !== 'failed') return -1;
      if (a.status !== 'failed' && b.status === 'failed') return 1;
      return 0;
    });
    
    return data;
  }, [results, activeFilter, localFilters]);

  const failedResults = results.filter(r => r.status === 'failed');

  const toggleExpand = (id: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const copyTestResult = (result: TestResult) => {
    const text = `❌ ${result.testCase.name}
Method: ${result.testCase.method}
Endpoint: ${result.testCase.endpoint}
Category: ${result.testCase.type}
Expected Status: ${result.testCase.expectedStatus.join(' | ')}
Actual Status: ${result.actualStatus ?? 'N/A'}
Failure Reason: ${result.errorMessage || 'Status code mismatch'}`;
    
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const copyAllFailed = () => {
    if (failedResults.length === 0) return;
    
    const text = failedResults.map(result => 
`❌ ${result.testCase.name}
Method: ${result.testCase.method}
Endpoint: ${result.testCase.endpoint}
Category: ${result.testCase.type}
Expected Status: ${result.testCase.expectedStatus.join(' | ')}
Actual Status: ${result.actualStatus ?? 'N/A'}
Failure Reason: ${result.errorMessage || 'Status code mismatch'}
---`).join('\n');
    
    navigator.clipboard.writeText(text);
    toast.success(`Copied ${failedResults.length} failed tests`);
  };

  const handleExportJSON = () => {
    const summary = generateSummary(results);
    const json = exportToJSON(results, summary);
    downloadFile(json, `test-report-${Date.now()}.json`, 'application/json');
    toast.success('Exported JSON report');
  };

  const handleExportCSV = () => {
    const csv = exportToCSV(results);
    downloadFile(csv, `test-report-${Date.now()}.csv`, 'text/csv');
    toast.success('Exported CSV report');
  };

  const StatusIcon = ({ status }: { status: string }) => {
    switch (status) {
      case 'passed':
        return <CheckCircle2 className="h-4 w-4 text-success" />;
      case 'failed':
        return <XCircle className="h-4 w-4 text-destructive" />;
      default:
        return <AlertCircle className="h-4 w-4 text-muted-foreground" />;
    }
  };

  const types: TestCaseType[] = ['positive', 'negative', 'boundary', 'security'];
  const methods: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border/40 flex items-center justify-between flex-wrap gap-3">
        <h3 className="font-semibold text-foreground">Execution Results</h3>
        <div className="flex gap-2">
          {failedResults.length > 0 && (
            <Button variant="destructive" size="sm" onClick={copyAllFailed} className="gap-1.5">
              <Copy className="h-3.5 w-3.5" />
              Copy Failed ({failedResults.length})
            </Button>
          )}
          <Button variant="outline" size="sm" onClick={handleExportJSON} className="gap-1.5">
            <Download className="h-3.5 w-3.5" />
            JSON
          </Button>
          <Button variant="outline" size="sm" onClick={handleExportCSV} className="gap-1.5">
            <Download className="h-3.5 w-3.5" />
            CSV
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="px-5 py-3 border-b border-border/40 bg-secondary/20 space-y-3">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Filter className="h-3.5 w-3.5" />
          <span>Filters</span>
          {(activeFilter || localFilters.status !== 'all' || localFilters.type !== 'all' || localFilters.method !== 'all') && (
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => {
                onClearFilter();
                setLocalFilters({ status: 'all', type: 'all', method: 'all' });
              }}
              className="h-5 px-2 text-[10px]"
            >
              Clear All
            </Button>
          )}
        </div>
        
        <div className="flex flex-wrap gap-4">
          {/* Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Status:</span>
            <div className="flex gap-1">
              {(['all', 'passed', 'failed'] as const).map(s => (
                <button
                  key={s}
                  onClick={() => {
                    setLocalFilters(f => ({ ...f, status: s }));
                    if (activeFilter?.status) onClearFilter();
                  }}
                  className={`px-2 py-1 rounded text-[10px] font-medium capitalize transition-all ${
                    (activeFilter?.status === s || (!activeFilter?.status && localFilters.status === s))
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary/50 text-muted-foreground hover:bg-secondary'
                  }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Category Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Category:</span>
            <div className="flex gap-1">
              <button
                onClick={() => {
                  setLocalFilters(f => ({ ...f, type: 'all' }));
                  if (activeFilter?.type) onClearFilter();
                }}
                className={`px-2 py-1 rounded text-[10px] font-medium transition-all ${
                  (!activeFilter?.type && localFilters.type === 'all')
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary/50 text-muted-foreground hover:bg-secondary'
                }`}
              >
                All
              </button>
              {types.map(t => (
                <button
                  key={t}
                  onClick={() => {
                    setLocalFilters(f => ({ ...f, type: t }));
                    if (activeFilter?.type) onClearFilter();
                  }}
                  className={`px-2 py-1 rounded text-[10px] font-medium capitalize transition-all ${
                    (activeFilter?.type === t || (!activeFilter?.type && localFilters.type === t))
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary/50 text-muted-foreground hover:bg-secondary'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>

          {/* Method Filter */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Method:</span>
            <div className="flex gap-1">
              <button
                onClick={() => setLocalFilters(f => ({ ...f, method: 'all' }))}
                className={`px-2 py-1 rounded text-[10px] font-medium transition-all ${
                  localFilters.method === 'all'
                    ? 'bg-primary text-primary-foreground'
                    : 'bg-secondary/50 text-muted-foreground hover:bg-secondary'
                }`}
              >
                All
              </button>
              {methods.map(m => (
                <button
                  key={m}
                  onClick={() => setLocalFilters(f => ({ ...f, method: m }))}
                  className={`px-2 py-1 rounded text-[10px] font-medium transition-all ${
                    localFilters.method === m
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-secondary/50 text-muted-foreground hover:bg-secondary'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Results List */}
      <ScrollArea className="h-[500px]">
        <div className="divide-y divide-border/30">
          {filtered.map((result) => {
            const isExpanded = expandedIds.has(result.testCase.id);
            const isFailed = result.status === 'failed';
            
            return (
              <div
                key={result.testCase.id}
                className={`transition-colors ${
                  isFailed ? 'bg-destructive/5 hover:bg-destructive/10' : 'hover:bg-secondary/20'
                }`}
              >
                {/* Main Row */}
                <div 
                  className="px-5 py-3 flex items-center gap-3 cursor-pointer"
                  onClick={() => toggleExpand(result.testCase.id)}
                >
                  <StatusIcon status={result.status} />
                  <Badge variant={methodColors[result.testCase.method]} className="text-[10px] w-14 justify-center flex-shrink-0">
                    {result.testCase.method}
                  </Badge>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`text-sm font-medium ${isFailed ? 'text-destructive' : 'text-foreground'}`}>
                        {result.testCase.name}
                      </span>
                      <Badge variant={typeColors[result.testCase.type]} className="text-[9px]">
                        {result.testCase.type}
                      </Badge>
                    </div>
                    <code className="text-xs font-mono text-muted-foreground">
                      {result.testCase.endpoint}
                    </code>
                  </div>
                  <div className="flex items-center gap-3 flex-shrink-0">
                    <div className="text-right text-xs">
                      <div className="text-muted-foreground">
                        Expected: <span className="font-mono text-foreground">{result.testCase.expectedStatus.join(' | ')}</span>
                      </div>
                      <div className={isFailed ? 'text-destructive' : 'text-success'}>
                        Actual: <span className="font-mono font-medium">{result.actualStatus ?? 'N/A'}</span>
                      </div>
                    </div>
                    {result.responseTime && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground">
                        <Clock className="h-3 w-3" />
                        {result.responseTime}ms
                      </div>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 w-7 p-0"
                      onClick={(e) => {
                        e.stopPropagation();
                        copyTestResult(result);
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    {isExpanded ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                </div>

                {/* Expanded Details */}
                {isExpanded && (
                  <div className="px-5 pb-4 pl-12 space-y-3">
                    {result.errorMessage && (
                      <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-sm text-destructive">
                        <strong>Error:</strong> {result.errorMessage}
                      </div>
                    )}
                    
                    {result.validationErrors && result.validationErrors.length > 0 && (
                      <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/30 text-sm">
                        <p className="text-destructive font-medium mb-1">Validation Errors:</p>
                        <ul className="list-disc list-inside text-destructive/80">
                          {result.validationErrors.map((err, i) => (
                            <li key={i}>{err}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {result.responseBody && (
                      <div>
                        <p className="text-xs text-muted-foreground mb-1">Response Body:</p>
                        <pre className="p-3 rounded-lg bg-card border border-border text-xs font-mono overflow-x-auto max-h-[200px]">
                          {JSON.stringify(result.responseBody, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="px-5 py-12 text-center text-muted-foreground">
              <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No results match the current filters</p>
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  );
}