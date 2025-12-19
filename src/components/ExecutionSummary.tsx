import { TestResult, TestCaseType } from '@/types/api-testing';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  BarChart3, 
  CheckCircle2, 
  XCircle, 
  Clock,
  TrendingUp 
} from 'lucide-react';
import { generateSummary } from '@/lib/report-generator';

interface ExecutionSummaryProps {
  results: TestResult[];
  isRunning: boolean;
  progress: { current: number; total: number };
  onFilterChange: (filter: { status?: 'passed' | 'failed'; type?: TestCaseType }) => void;
}

export function ExecutionSummary({ results, isRunning, progress, onFilterChange }: ExecutionSummaryProps) {
  const summary = generateSummary(results);
  const types: TestCaseType[] = ['positive', 'negative', 'boundary', 'security'];

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-border/40 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          <h3 className="font-semibold text-foreground">Execution Summary</h3>
        </div>
        {isRunning && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Clock className="h-3 w-3 animate-pulse" />
            Running...
          </div>
        )}
      </div>

      {/* Progress Bar */}
      {isRunning && (
        <div className="px-5 py-3 border-b border-border/40 bg-secondary/20">
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-muted-foreground">Progress</span>
            <span className="font-mono text-foreground">{progress.current}/{progress.total}</span>
          </div>
          <Progress value={(progress.current / progress.total) * 100} className="h-2" />
        </div>
      )}

      {/* Stats Grid */}
      <div className="p-5">
        <div className="grid grid-cols-5 gap-3 mb-5">
          <div className="p-4 rounded-lg bg-secondary/50 border border-border/40 text-center">
            <div className="text-3xl font-bold text-foreground">{summary.total}</div>
            <div className="text-[10px] text-muted-foreground uppercase tracking-wider mt-1">Total</div>
          </div>
          <button
            onClick={() => onFilterChange({ status: 'passed' })}
            className="p-4 rounded-lg bg-success/10 border border-success/30 text-center hover:bg-success/20 transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-center gap-1">
              <CheckCircle2 className="h-4 w-4 text-success" />
              <span className="text-3xl font-bold text-success">{summary.passed}</span>
            </div>
            <div className="text-[10px] text-success uppercase tracking-wider mt-1 group-hover:underline">Passed</div>
          </button>
          <button
            onClick={() => onFilterChange({ status: 'failed' })}
            className="p-4 rounded-lg bg-destructive/10 border border-destructive/30 text-center hover:bg-destructive/20 transition-colors cursor-pointer group"
          >
            <div className="flex items-center justify-center gap-1">
              <XCircle className="h-4 w-4 text-destructive" />
              <span className="text-3xl font-bold text-destructive">{summary.failed}</span>
            </div>
            <div className="text-[10px] text-destructive uppercase tracking-wider mt-1 group-hover:underline">Failed</div>
          </button>
          <div className="p-4 rounded-lg bg-primary/10 border border-primary/30 text-center">
            <div className="flex items-center justify-center gap-1">
              <TrendingUp className="h-4 w-4 text-primary" />
              <span className="text-3xl font-bold text-primary">{summary.passRate}%</span>
            </div>
            <div className="text-[10px] text-primary uppercase tracking-wider mt-1">Pass Rate</div>
          </div>
          <div className="p-4 rounded-lg bg-info/10 border border-info/30 text-center">
            <div className="flex items-center justify-center gap-1">
              <Clock className="h-4 w-4 text-info" />
              <span className="text-3xl font-bold text-info">{summary.avgResponseTime}</span>
            </div>
            <div className="text-[10px] text-info uppercase tracking-wider mt-1">Avg ms</div>
          </div>
        </div>

        {/* Category Breakdown */}
        <div className="grid grid-cols-4 gap-2">
          {types.map(type => {
            const stats = summary.byType[type];
            const total = stats.passed + stats.failed;
            const passRate = total > 0 ? Math.round((stats.passed / total) * 100) : 0;
            
            return (
              <button
                key={type}
                onClick={() => onFilterChange({ type })}
                className="p-3 rounded-lg bg-secondary/30 border border-border/30 hover:bg-secondary/50 transition-colors text-left cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-2">
                  <Badge 
                    variant={type as 'positive' | 'negative' | 'boundary' | 'security'} 
                    className="text-[9px] capitalize"
                  >
                    {type}
                  </Badge>
                  <span className="text-xs font-mono text-muted-foreground">{passRate}%</span>
                </div>
                <div className="flex items-center gap-2 text-xs">
                  <span className="text-success">{stats.passed} ✓</span>
                  <span className="text-destructive">{stats.failed} ✗</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}