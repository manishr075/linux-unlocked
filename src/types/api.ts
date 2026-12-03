import type { ExplanationDepth, MigrationPlanState } from './index';

export type MentorMode = 'fast' | 'standard' | 'thinking';

export interface AiChatMessageInput {
  role: 'user' | 'model';
  text: string;
}

export interface AiChatRequest {
  messages: AiChatMessageInput[];
  mode?: MentorMode;
  context?: string;
  stream?: boolean;
}

export interface AiExplainRequest {
  topic: string;
  depth?: ExplanationDepth;
}

export interface MigrationAuditPlanPayload {
  currentOs: MigrationPlanState['currentOs'];
  primaryWorkflow: MigrationPlanState['primaryWorkflow'];
  hardwareFormFactor: MigrationPlanState['hardwareFormFactor'];
  gpuVendor: MigrationPlanState['gpuVendor'];
  wifiChipset: MigrationPlanState['wifiChipset'];
  selectedSoftware: string[];
  targetDistro: string;
  installMethod: MigrationPlanState['installMethod'];
  backupsCompleted: string;
  readinessCompleted: string;
}

export interface AiAnalyzeMigrationRequest {
  planSummary?: string;
  plan?: MigrationAuditPlanPayload;
  stream?: boolean;
}

export interface AiResponsePayload {
  text: string;
  model: string;
  mode?: MentorMode;
  thinkingLevel?: string;
}

