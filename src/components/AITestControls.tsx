import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { 
  Brain, 
  Play, 
  Trash2, 
  Shield, 
  Eye, 
  Loader2,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Sparkles
} from 'lucide-react';
import { TestPhase, TrackedResource, TestSession } from '@/types/test-session';

interface AITestControlsProps {
  session: TestSession | null;
  onGenerateAI: () => void;
  onRunTests: () => void;
  onCleanup: () => void;
  onModeChange: (mode: 'safe' | 'readonly') => void;
  isGenerating: boolean;
  isRunning: boolean;
  isCleaning: boolean;
  testCaseCount: number;
  currentPhase: TestPhase | null;
  progress: { current: number; total: number };
}

const phaseLabels: Record<TestPhase, string> = {
  gather: 'Gathering existing data...',
  create: 'Creating test resources (POST)...',
  update: 'Updating resources (PUT/PATCH)...',
  delete: 'Cleaning up (DELETE)...',
  done: 'Complete!',
};

const phaseIcons: Record<TestPhase, React.ReactNode> = {
  gather: <Eye className="h-4 w-4" />,
  create: <Sparkles className="h-4 w-4" />,
  update: <ArrowRight className="h-4 w-4" />,
  delete: <Trash2 className="h-4 w-4" />,
  done: <CheckCircle2 className="h-4 w-4" />,
};

export function AITestControls({
  session,
  onGenerateAI,
  onRunTests,
  onCleanup,
  onModeChange,
  isGenerating,
  isRunning,
  isCleaning,
  testCaseCount,
  currentPhase,
  progress,
}: AITestControlsProps) {
  const mode = session?.mode || 'safe';
  const createdResources = session?.createdResources || [];
  const pendingCleanup = createdResources.filter(r => r.status !== 'deleted');

  return (
    <Card className="border-primary/20 bg-card/80 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Brain className="h-5 w-5 text-primary" />
            <CardTitle className="text-base">AI-Powered Testing</CardTitle>
          </div>
          <Badge variant={mode === 'safe' ? 'default' : 'secondary'}>
            {mode === 'safe' ? (
              <>
                <Shield className="h-3 w-3 mr-1" />
                Safe Mode
              </>
            ) : (
              <>
                <Eye className="h-3 w-3 mr-1" />
                Read-Only
              </>
            )}
          </Badge>
        </div>
        <CardDescription className="text-xs">
          AI generates context-aware tests with automatic cleanup
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Mode Toggle */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/30 border border-border/50">
          <div className="space-y-0.5">
            <Label className="text-sm font-medium">Testing Mode</Label>
            <p className="text-xs text-muted-foreground">
              {mode === 'safe' 
                ? 'Creates test data, then cleans up'
                : 'Only GET requests, no modifications'}
            </p>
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

        {/* Phase Progress */}
        {currentPhase && currentPhase !== 'done' && (
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm">
              {phaseIcons[currentPhase]}
              <span>{phaseLabels[currentPhase]}</span>
            </div>
            <Progress value={(progress.current / progress.total) * 100} className="h-2" />
            <p className="text-xs text-muted-foreground text-right">
              {progress.current} / {progress.total}
            </p>
          </div>
        )}

        {/* Workflow Steps */}
        {mode === 'safe' && !isRunning && (
          <div className="flex items-center justify-between text-xs text-muted-foreground p-2 bg-secondary/20 rounded-lg">
            <div className="flex items-center gap-1">
              <Eye className="h-3 w-3" />
              <span>GET</span>
            </div>
            <ArrowRight className="h-3 w-3" />
            <div className="flex items-center gap-1">
              <Sparkles className="h-3 w-3" />
              <span>POST</span>
            </div>
            <ArrowRight className="h-3 w-3" />
            <div className="flex items-center gap-1">
              <ArrowRight className="h-3 w-3" />
              <span>PUT</span>
            </div>
            <ArrowRight className="h-3 w-3" />
            <div className="flex items-center gap-1">
              <Trash2 className="h-3 w-3" />
              <span>DELETE</span>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex flex-wrap gap-2">
          <Button
            onClick={onGenerateAI}
            disabled={isGenerating || isRunning}
            className="flex-1 gap-2"
            variant="default"
          >
            {isGenerating ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              <>
                <Brain className="h-4 w-4" />
                Generate with AI
              </>
            )}
          </Button>

          <Button
            onClick={onRunTests}
            disabled={isRunning || isGenerating || testCaseCount === 0}
            className="flex-1 gap-2"
            variant="outline"
          >
            {isRunning ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Running...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" />
                Run Tests ({testCaseCount})
              </>
            )}
          </Button>
        </div>

        {/* Cleanup Section */}
        {pendingCleanup.length > 0 && (
          <div className="pt-2 border-t border-border/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-amber-500" />
                <span className="text-sm text-muted-foreground">
                  {pendingCleanup.length} test resource(s) to clean up
                </span>
              </div>
              <Button
                onClick={onCleanup}
                disabled={isCleaning}
                variant="destructive"
                size="sm"
                className="gap-1"
              >
                {isCleaning ? (
                  <>
                    <Loader2 className="h-3 w-3 animate-spin" />
                    Cleaning...
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3 w-3" />
                    Cleanup
                  </>
                )}
              </Button>
            </div>
          </div>
        )}

        {/* AI Analysis */}
        {session?.aiAnalysis && (
          <div className="p-3 rounded-lg bg-primary/5 border border-primary/20 space-y-2">
            <p className="text-xs font-medium text-primary">AI Analysis</p>
            <p className="text-xs text-muted-foreground">
              {session.aiAnalysis.existingDataPatterns}
            </p>
            <p className="text-xs text-muted-foreground">
              Strategy: {session.aiAnalysis.uniquenessStrategy}
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
