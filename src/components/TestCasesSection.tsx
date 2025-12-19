import { useState } from 'react';
import { TestCase, TestCaseType, HttpMethod } from '@/types/api-testing';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { FlaskConical } from 'lucide-react';

interface TestCasesSectionProps {
  testCases: TestCase[];
}

const typeColors: Record<TestCaseType, 'positive' | 'negative' | 'boundary' | 'security'> = {
  positive: 'positive',
  negative: 'negative',
  boundary: 'boundary',
  security: 'security',
};

const methodColors: Record<HttpMethod, 'get' | 'post' | 'put' | 'patch' | 'delete'> = {
  GET: 'get',
  POST: 'post',
  PUT: 'put',
  PATCH: 'patch',
  DELETE: 'delete',
};

export function TestCasesSection({ testCases }: TestCasesSectionProps) {
  const [selectedType, setSelectedType] = useState<TestCaseType | 'all'>('all');

  const grouped = testCases.reduce((acc, tc) => {
    if (!acc[tc.type]) acc[tc.type] = [];
    acc[tc.type].push(tc);
    return acc;
  }, {} as Record<TestCaseType, TestCase[]>);

  const filtered = selectedType === 'all' 
    ? testCases 
    : testCases.filter(tc => tc.type === selectedType);

  const types: TestCaseType[] = ['positive', 'negative', 'boundary', 'security'];

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border/40 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <FlaskConical className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-foreground">Generated Test Cases</h3>
        </div>
        <span className="text-xs text-muted-foreground">{testCases.length} total</span>
      </div>

      {/* Category Filter */}
      <div className="px-5 py-3 border-b border-border/40 bg-secondary/20">
        <div className="flex gap-2">
          <button
            onClick={() => setSelectedType('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
              selectedType === 'all'
                ? 'bg-primary text-primary-foreground'
                : 'bg-secondary/50 text-muted-foreground hover:bg-secondary'
            }`}
          >
            All ({testCases.length})
          </button>
          {types.map(type => (
            <button
              key={type}
              onClick={() => setSelectedType(type)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-all ${
                selectedType === type
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-secondary/50 text-muted-foreground hover:bg-secondary'
              }`}
            >
              {type} ({grouped[type]?.length || 0})
            </button>
          ))}
        </div>
      </div>

      {/* Test Cases List */}
      <ScrollArea className="h-[400px]">
        <div className="divide-y divide-border/30">
          {filtered.map((tc) => (
            <div
              key={tc.id}
              className="px-5 py-3 hover:bg-secondary/20 transition-colors"
            >
              <div className="flex items-start gap-3">
                <Badge variant={methodColors[tc.method]} className="text-[10px] w-14 justify-center flex-shrink-0 mt-0.5">
                  {tc.method}
                </Badge>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-medium text-foreground">
                      {tc.name}
                    </span>
                    <Badge variant={typeColors[tc.type]} className="text-[9px]">
                      {tc.type}
                    </Badge>
                  </div>
                  <code className="text-xs font-mono text-muted-foreground block">
                    {tc.endpoint}
                  </code>
                </div>
                <div className="flex-shrink-0">
                  <Badge variant="outline" className="text-[10px] font-mono">
                    {tc.expectedStatus.join(' | ')}
                  </Badge>
                </div>
              </div>
            </div>
          ))}
        </div>
      </ScrollArea>
    </div>
  );
}