import { useState, useCallback } from 'react';
import { ApiUrlInput } from '@/components/ApiUrlInput';
import { SpecAnalysis } from '@/components/SpecAnalysis';
import { ApiControlPanel } from '@/components/ApiControlPanel';
import { TestCasesSection } from '@/components/TestCasesSection';
import { ExecutionSummary } from '@/components/ExecutionSummary';
import { ExecutionResults } from '@/components/ExecutionResults';
import { TrackedResourcesPanel } from '@/components/TrackedResourcesPanel';
import { OpenAPISpec, EndpointInfo, TestCase, TestResult, TestCaseType } from '@/types/api-testing';
import { TestSession, TestPhase } from '@/types/test-session';
import { parseOpenAPISpec } from '@/lib/openapi-parser';
import { generateTestCases } from '@/lib/test-generator';
import { generateAITestCases, convertAITestCasesToTestCases } from '@/lib/ai-test-generator';
import { gatherExistingData, executeSafeWorkflow, cleanupResources } from '@/lib/safe-test-workflow';
import { executeTestCases } from '@/lib/test-executor';
import { Zap } from 'lucide-react';
import { toast } from 'sonner';

const Index = () => {
  const [spec, setSpec] = useState<OpenAPISpec | null>(null);
  const [baseUrl, setBaseUrl] = useState<string>('');
  const [endpoints, setEndpoints] = useState<EndpointInfo[]>([]);
  const [testCases, setTestCases] = useState<TestCase[]>([]);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isRunning, setIsRunning] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [isCleaning, setIsCleaning] = useState(false);
  const [progress, setProgress] = useState({ current: 0, total: 0 });
  const [currentPhase, setCurrentPhase] = useState<TestPhase | null>(null);
  const [generationMethod, setGenerationMethod] = useState<'ai' | 'rule-based' | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [session, setSession] = useState<TestSession | null>(null);
  const [resultFilter, setResultFilter] = useState<{ status?: 'passed' | 'failed'; type?: TestCaseType } | null>(null);

  const handleSpecFetched = (fetchedSpec: OpenAPISpec, url: string) => {
    setSpec(fetchedSpec);
    setBaseUrl(url);
    setTestCases([]);
    setTestResults([]);
    setGenerationMethod(null);
    setGenerationError(null);
    setCurrentPhase(null);
    setResultFilter(null);

    const parsedEndpoints = parseOpenAPISpec(fetchedSpec);
    setEndpoints(parsedEndpoints);

    setSession({
      id: `session_${Date.now()}`,
      startedAt: new Date(),
      status: 'idle',
      mode: 'safe',
      existingData: {},
      createdResources: [],
      testCases: [],
      results: [],
    });

    toast.success(`Found ${parsedEndpoints.length} endpoints`);
  };

  const handleModeChange = (mode: 'safe' | 'readonly') => {
    if (session) {
      setSession({ ...session, mode });
    }
  };

  const handleGenerateTests = useCallback(async () => {
    if (!spec || endpoints.length === 0 || !baseUrl) {
      toast.error('Please load an API spec first');
      return;
    }

    setIsGenerating(true);
    setTestResults([]);
    setGenerationError(null);
    setGenerationMethod(null);
    setResultFilter(null);

    try {
      setCurrentPhase('gather');
      toast.info('Analyzing API...');
      
      const existingData = await gatherExistingData(
        endpoints.map(e => ({ path: e.path, method: e.method })),
        { baseUrl, timeout: 15000 },
        (current, total) => setProgress({ current, total })
      );

      setCurrentPhase(null);
      
      const result = await generateAITestCases(spec, endpoints, existingData);

      if (result.success && result.data?.testCases) {
        const pathParams: Record<string, Record<string, unknown>> = {};
        endpoints.forEach(e => {
          const params: Record<string, unknown> = {};
          e.parameters.filter(p => p.in === 'path').forEach(p => {
            params[p.name] = 1;
          });
          pathParams[e.path] = params;
        });

        const aiTestCases = convertAITestCasesToTestCases(result.data.testCases, pathParams);
        setTestCases(aiTestCases);
        setGenerationMethod('ai');
        
        setSession(prev => prev ? {
          ...prev,
          status: 'idle',
          existingData,
          testCases: aiTestCases,
          aiAnalysis: result.data?.analysis,
        } : null);

        toast.success(`Generated ${aiTestCases.length} AI test cases`);
      } else {
        console.warn('AI generation failed, falling back to rules:', result.error);
        setGenerationError(result.error || 'AI unavailable');
        
        const ruleBasedCases = generateTestCases(endpoints, spec);
        setTestCases(ruleBasedCases);
        setGenerationMethod('rule-based');
        
        setSession(prev => prev ? {
          ...prev,
          status: 'idle',
          testCases: ruleBasedCases,
        } : null);

        toast.warning(`AI unavailable. Generated ${ruleBasedCases.length} rule-based tests`);
      }
    } catch (error) {
      console.error('Test generation error:', error);
      
      setGenerationError('Unexpected error');
      const ruleBasedCases = generateTestCases(endpoints, spec);
      setTestCases(ruleBasedCases);
      setGenerationMethod('rule-based');
      
      setSession(prev => prev ? {
        ...prev,
        status: 'idle',
        testCases: ruleBasedCases,
      } : null);

      toast.warning(`Generated ${ruleBasedCases.length} rule-based tests`);
    } finally {
      setIsGenerating(false);
      setCurrentPhase(null);
    }
  }, [spec, endpoints, baseUrl]);

  const handleRunTests = async () => {
    if (testCases.length === 0 || !baseUrl) return;

    setIsRunning(true);
    setTestResults([]);
    setProgress({ current: 0, total: testCases.length });
    setResultFilter(null);

    const mode = session?.mode || 'safe';

    try {
      if (mode === 'safe') {
        const { results, createdResources } = await executeSafeWorkflow(
          testCases,
          { baseUrl, timeout: 30000 },
          {
            onPhaseChange: setCurrentPhase,
            onTestComplete: (result) => {
              setTestResults(prev => [...prev, result]);
            },
            onResourceCreated: (resource) => {
              setSession(prev => prev ? {
                ...prev,
                createdResources: [...prev.createdResources, resource],
              } : null);
            },
            onProgress: (current, total) => {
              setProgress({ current, total });
            },
          }
        );

        setSession(prev => prev ? {
          ...prev,
          status: 'completed',
          results,
          createdResources,
        } : null);
      } else {
        const getTests = testCases.filter(tc => tc.method === 'GET');
        await executeTestCases(
          getTests,
          { baseUrl, timeout: 30000 },
          (current, total, result) => {
            setProgress({ current, total });
            setTestResults(prev => [...prev, result]);
          }
        );
      }
    } catch (error) {
      console.error('Test execution failed:', error);
      toast.error('Test execution failed');
    } finally {
      setIsRunning(false);
      setCurrentPhase('done');
    }
  };

  const handleCleanup = async () => {
    if (!session || session.createdResources.length === 0) return;

    setIsCleaning(true);
    
    try {
      const pendingResources = session.createdResources.filter(r => r.status !== 'deleted');
      
      const { success, errors } = await cleanupResources(
        pendingResources,
        { baseUrl, timeout: 15000 },
        (current, total) => setProgress({ current, total })
      );

      setSession(prev => prev ? {
        ...prev,
        createdResources: prev.createdResources.map(r => {
          const updated = pendingResources.find(p => p.id === r.id);
          return updated || r;
        }),
      } : null);

      if (success) {
        toast.success('Cleanup complete');
      } else {
        toast.warning(`${errors.length} cleanup error(s)`);
      }
    } catch (error) {
      console.error('Cleanup failed:', error);
      toast.error('Cleanup failed');
    } finally {
      setIsCleaning(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/40 bg-card/30 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 h-14 flex items-center">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-primary/20 border border-primary/30 flex items-center justify-center">
              <Zap className="h-4 w-4 text-primary" />
            </div>
            <span className="text-sm font-semibold text-foreground">API Test Forge</span>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        {!spec ? (
          <div className="max-w-xl mx-auto space-y-8">
            <div className="text-center space-y-3">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-xl bg-primary/10 border border-primary/20">
                <Zap className="h-7 w-7 text-primary" />
              </div>
              <h1 className="text-xl font-semibold text-foreground">API Test Forge</h1>
              <p className="text-sm text-muted-foreground">
                Intelligent REST API testing with AI-powered test generation
              </p>
            </div>
            <ApiUrlInput
              onSpecFetched={handleSpecFetched}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
            />
          </div>
        ) : (
          <div className="space-y-6 max-w-6xl mx-auto">
            {/* Section 1: API Specification & Controls */}
            <div className="grid lg:grid-cols-3 gap-5">
              <div className="lg:col-span-2">
                <ApiControlPanel
                  spec={spec}
                  endpoints={endpoints}
                  session={session}
                  testCases={testCases}
                  onGenerateTests={handleGenerateTests}
                  onRunTests={handleRunTests}
                  onCleanup={handleCleanup}
                  onModeChange={handleModeChange}
                  isGenerating={isGenerating}
                  isRunning={isRunning}
                  isCleaning={isCleaning}
                  currentPhase={currentPhase}
                  progress={progress}
                  generationMethod={generationMethod}
                  generationError={generationError}
                />
              </div>
              <div>
                <div className="rounded-xl border border-border/50 bg-card/50 p-4">
                  <SpecAnalysis spec={spec} endpoints={endpoints} />
                </div>
              </div>
            </div>

            {/* URL Input (compact) */}
            <ApiUrlInput
              onSpecFetched={handleSpecFetched}
              isLoading={isLoading}
              setIsLoading={setIsLoading}
            />

            {/* Tracked Resources */}
            {session && session.createdResources.length > 0 && (
              <TrackedResourcesPanel resources={session.createdResources} />
            )}

            {/* Section 2: Generated Test Cases */}
            {testCases.length > 0 && (
              <TestCasesSection testCases={testCases} />
            )}

            {testCases.length === 0 && !isGenerating && (
              <div className="rounded-xl border border-dashed border-border/50 bg-secondary/10 p-12 text-center">
                <p className="text-sm text-muted-foreground">
                  Click "Generate Test Cases" to create test cases for your API
                </p>
              </div>
            )}

            {/* Section 3 & 4: Execution Summary & Results */}
            {(testResults.length > 0 || isRunning) && (
              <div className="space-y-6">
                <ExecutionSummary
                  results={testResults}
                  isRunning={isRunning}
                  progress={progress}
                  onFilterChange={setResultFilter}
                />
                <ExecutionResults
                  results={testResults}
                  activeFilter={resultFilter}
                  onClearFilter={() => setResultFilter(null)}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
};

export default Index;