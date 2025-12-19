import { TestCase, TestResult } from './api-testing';

export interface TrackedResource {
  id: string;
  endpoint: string;
  method: 'POST' | 'PUT' | 'PATCH';
  requestBody: unknown;
  responseId: string | number | null;
  createdAt: Date;
  status: 'created' | 'updated' | 'deleted' | 'failed';
  responseData?: unknown;
}

export interface TestSession {
  id: string;
  startedAt: Date;
  completedAt?: Date;
  status: 'idle' | 'gathering' | 'generating' | 'executing' | 'cleanup' | 'completed' | 'error';
  mode: 'safe' | 'readonly';
  existingData: Record<string, unknown[]>;
  createdResources: TrackedResource[];
  testCases: TestCase[];
  results: TestResult[];
  aiAnalysis?: AIAnalysis;
  error?: string;
}

export interface AIAnalysis {
  existingDataPatterns: string;
  uniquenessStrategy: string;
  dependencies: string;
  executionOrder: string[];
}

export interface AIGeneratedTestCase {
  endpoint: string;
  method: string;
  type: 'positive' | 'negative' | 'boundary' | 'security';
  name: string;
  description: string;
  body?: unknown;
  queryParams?: Record<string, unknown>;
  headers?: Record<string, string>;
  expectedStatus: number[];
  tags: string[];
  reasoning?: string;
}

export interface AIGenerationResult {
  success: boolean;
  data?: {
    testCases: AIGeneratedTestCase[];
    executionOrder: string[];
    analysis: AIAnalysis;
  };
  tokensUsed?: number;
  error?: string;
}

export type TestPhase = 'gather' | 'create' | 'update' | 'delete' | 'done';

export interface SafeTestWorkflow {
  currentPhase: TestPhase;
  gatherResults: Record<string, unknown[]>;
  createResults: TrackedResource[];
  updateResults: TestResult[];
  deleteResults: TestResult[];
}
