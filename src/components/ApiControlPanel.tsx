import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Progress } from '@/components/ui/progress';
import { 
  Brain, 
  Play, 
  Trash2, 
  Shield, 
  Eye, 
  Loader2,
  RefreshCw,
  Zap
} from 'lucide-react';
import { TestPhase, TestSession } from '@/types/test-session';
import { TestCase, OpenAPISpec, EndpointInfo } from '@/types/api-testing';

interface ApiControlPanelProps {
  spec: OpenAPISpec;
  endpoints: EndpointInfo[];
  session: TestSession | null;
  testCases: TestCase[];
  onGenerateTests: () => void;
  onRunTests: () => void;
  onCleanup: () => void;
  onModeChange: (mode: 'safe' | 'readonly') => void;
  isGenerating: boolean;
  isRunning: boolean;
  isCleaning: boolean;
  currentPhase: TestPhase | null;
  progress: { current: number; total: number };
  generationMethod: 'ai' | 'rule-based' | null;
  generationError: string | null;
}

export function ApiControlPanel({
  spec,
  endpoints,
  session,
  testCases,
  onGenerateTests,
  onRunTests,
  onCleanup,
  onModeChange,
  isGenerating,
  isRunning,
  isCleaning,
  currentPhase,
  progress,
  generationMethod,
  generationError,
}: ApiControlPanelProps) {
  const mode = session?.mode || 'safe';
  const createdResources = session?.createdResources || [];
  const pendingCleanup = createdResources.filter(r => r.status !== 'deleted');
  const hasTests = testCases.length > 0;

  const methodCounts = endpoints.reduce((acc, e) => {
    acc[e.method] = (acc[e.method] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <div className="rounded-xl border border-border/50 bg-card/50 p-5 space-y-5">
      {/* API Info */}
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            <h2 className="font-semibold text-foreground truncate">{spec.info.title}</h2>
            <Badge variant="secondary" className="text-xs">v{spec.info.version}</Badge>
          </div>
          <p className="text-xs text-muted-foreground">{endpoints.length} endpoints available</p>
        </div>
        
        {/* Method Badges */}
        <div className="flex gap-1 flex-shrink-0">
          {Object.entries(methodCounts).map(([method, count]) => (
            <Badge key={method} variant={method.toLowerCase() as any} className="text-[10px]">
              {method} {count}
            </Badge>
          ))}
        </div>
      </div>

      {/* Mode Toggle */}
      <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border/40">
        <div className="flex items-center gap-2">
          {mode === 'safe' ? (
            <Shield className="h-4 w-4 text-primary" />
          ) : (
            <Eye className="h-4 w-4 text-muted-foreground" />
          )}
          <div>
            <span className="text-sm font-medium text-foreground">
              {mode === 'safe' ? 'Safe Mode' : 'Read-Only Mode'}
            </span>
            <p className="text-[10px] text-muted-foreground">
              {mode === 'safe' 
                ? 'Creates test data, tracks IDs, cleanup after' 
                : 'GET requests only, no data modification'}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">Read-Only</span>
          <Switch
            checked={mode === 'safe'}
            onCheckedChange={(checked) => onModeChange(checked ? 'safe' : 'readonly')}
            disabled={isRunning || isGenerating}
          />
          <span className="text-xs text-muted-foreground">Safe</span>
        </div>
      </div>

      {/* Generation Error */}
      {generationError && (
        <div className="p-3 rounded-lg bg-warning/10 border border-warning/30 text-xs text-warning">
          AI unavailable: {generationError}. Using rule-based generation.
        </div>
      )}

      {/* Progress */}
      {(isGenerating || isRunning) && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">
              {isGenerating ? 'Generating tests...' : `Phase: ${currentPhase || 'preparing'}`}
            </span>
            <span className="font-mono text-foreground">{progress.current}/{progress.total}</span>
          </div>
          <Progress value={progress.total > 0 ? (progress.current / progress.total) * 100 : 0} className="h-2" />
        </div>
      )}

      {/* Action Buttons */}
      <div className="flex gap-3">
        <Button
          onClick={onGenerateTests}
          disabled={isGenerating || isRunning}
          className="flex-1 gap-2"
          variant={hasTests ? 'outline' : 'default'}
        >
          {isGenerating ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : hasTests ? (
            <RefreshCw className="h-4 w-4" />
          ) : (
            <Brain className="h-4 w-4" />
          )}
          {isGenerating ? 'Generating...' : hasTests ? 'Regenerate' : 'Generate Test Cases'}
        </Button>

        {hasTests && (
          <Button
            onClick={onRunTests}
            disabled={isRunning || isGenerating}
            className="flex-1 gap-2"
          >
            {isRunning ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Play className="h-4 w-4" />
            )}
            {isRunning ? 'Running...' : 'Run Tests'}
          </Button>
        )}
      </div>

      {/* Generation Method Badge */}
      {generationMethod && hasTests && !isGenerating && (
        <div className="flex items-center justify-center gap-2 py-2 rounded-md bg-secondary/20 border border-border/30">
          <Brain className={`h-3.5 w-3.5 ${generationMethod === 'ai' ? 'text-primary' : 'text-muted-foreground'}`} />
          <span className="text-xs text-muted-foreground">
            {generationMethod === 'ai' ? 'AI-Generated' : 'Rule-Based'}
          </span>
          <Badge variant="outline" className="text-xs">{testCases.length} tests</Badge>
        </div>
      )}

      {/* Cleanup */}
      {pendingCleanup.length > 0 && (
        <Button
          onClick={onCleanup}
          disabled={isCleaning}
          variant="destructive"
          size="sm"
          className="w-full gap-2"
        >
          {isCleaning ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Trash2 className="h-4 w-4" />
          )}
          Cleanup {pendingCleanup.length} Resource(s)
        </Button>
      )}
    </div>
  );
}