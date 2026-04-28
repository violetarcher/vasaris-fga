/**
 * FGA Types
 * Centralized type definitions for OpenFGA operations
 */

export interface Tuple {
  user: string;
  relation: string;
  object: string;
  condition?: {
    name: string;
    context?: Record<string, any>;
  };
}

export interface CheckRequest {
  user: string;
  relation: string;
  object: string;
  context?: Record<string, any>;
  contextualTuples?: Tuple[];
}

export interface CheckResponse {
  allowed: boolean;
  latency?: number;
}

export interface FGALog {
  timestamp: Date;
  type: 'check' | 'list' | 'write' | 'delete';
  request: any;
  response: any;
  latency: number;
  explanation?: string;
}

export interface ListObjectsRequest {
  user: string;
  relation: string;
  type: string;
}

export interface TupleWriteRequest {
  writes?: Tuple[];
  deletes?: Tuple[];
}

export interface TupleListResponse {
  tuples: Tuple[];
  continuation_token?: string;
}

export interface Persona {
  id: string;
  name: string;
  userId: string;
  role: string[];
  description: string;
  color: string;
}

export interface Party {
  id: string;
  name: string;
  type: string;
  confidential: boolean;
}

export interface FieldGroup {
  id: string;
  name: string;
  sensitivity: 'public' | 'standard' | 'sensitive';
  fields: string[];
}

export interface TestScenario {
  name: string;
  checks: TestCheck[];
}

export interface TestCheck {
  user: string;
  object: string;
  context?: Record<string, any>;
  assertions: Record<string, boolean>;
}
