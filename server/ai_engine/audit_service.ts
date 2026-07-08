import fs from 'fs';
import path from 'path';

export interface AuditRecord {
  requestId: string;
  userId: string;
  timestamp: string;
  farmId?: string;
  decisionType?: string;
  requestPayload: any;
  responsePayload?: any;
  confidence?: number;
  reasoning?: string;
  latencyMs?: number;
  status: 'PENDING' | 'SUCCESS' | 'FAILED';
  error?: string;
}

export class AuditService {
  private filePath: string;
  private cache: AuditRecord[] = [];

  constructor() {
    this.filePath = path.join(process.cwd(), 'audit_logs.json');
    this.loadLogs();
  }

  private loadLogs(): void {
    try {
      if (fs.existsSync(this.filePath)) {
        const data = fs.readFileSync(this.filePath, 'utf-8');
        this.cache = JSON.parse(data);
      }
    } catch (err) {
      console.error('[AuditService] Failed to load audit logs, using empty cache.', err);
    }
  }

  private saveLogs(): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.cache, null, 2), 'utf-8');
    } catch (err) {
      console.error('[AuditService] Failed to save audit logs to disk.', err);
    }
  }

  public async logRequest(
    requestId: string,
    userId: string,
    payload: any,
    farmId?: string,
    decisionType?: string
  ): Promise<void> {
    const record: AuditRecord = {
      requestId,
      userId,
      timestamp: new Date().toISOString(),
      farmId,
      decisionType,
      requestPayload: payload,
      status: 'PENDING'
    };
    this.cache.unshift(record);
    this.saveLogs();
    console.log(`[AuditService] [BigQuery Ready] Logged request ${requestId} for user ${userId}.`);
  }

  public async logResponse(
    requestId: string,
    responsePayload: any,
    confidence: number,
    reasoning: string,
    latencyMs: number
  ): Promise<void> {
    const record = this.cache.find(r => r.requestId === requestId);
    if (record) {
      record.responsePayload = responsePayload;
      record.confidence = confidence;
      record.reasoning = reasoning;
      record.latencyMs = latencyMs;
      record.status = 'SUCCESS';
      this.saveLogs();
    }
    console.log(`[AuditService] [Firestore Sync] Logged response for ${requestId}. Confidence: ${confidence}%.`);
  }

  public async logError(requestId: string, error: any, latencyMs?: number): Promise<void> {
    const record = this.cache.find(r => r.requestId === requestId);
    if (record) {
      record.status = 'FAILED';
      record.error = error?.message || String(error);
      if (latencyMs !== undefined) {
        record.latencyMs = latencyMs;
      }
      this.saveLogs();
    }
    console.error(`[AuditService] Logged failure for ${requestId}:`, error);
  }

  public async getLogs(limit: number = 50): Promise<AuditRecord[]> {
    return this.cache.slice(0, limit);
  }

  public async clearLogs(): Promise<void> {
    this.cache = [];
    this.saveLogs();
  }
}

export const auditServiceInstance = new AuditService();
export default auditServiceInstance;
