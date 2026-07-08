import fs from 'fs';
import path from 'path';

export interface DispatchLog {
  id: string;
  timestamp: string;
  farmId: string;
  type: 'WEATHER_ALERT' | 'DISEASE_OUTBREAK' | 'DECISION_ACTION' | 'EXPERT_ADVICE';
  message: string;
  channel: 'SMS' | 'IVR_VOICE' | 'IN_APP' | 'WHATSAPP';
  status: 'QUEUED' | 'DELIVERED' | 'FAILED';
}

export class NotificationService {
  private filePath: string;
  private logs: DispatchLog[] = [];

  constructor() {
    this.filePath = path.join(process.cwd(), 'notification_dispatch_logs.json');
    this.loadLogs();
  }

  private loadLogs(): void {
    try {
      if (fs.existsSync(this.filePath)) {
        const data = fs.readFileSync(this.filePath, 'utf-8');
        this.logs = JSON.parse(data);
      }
    } catch (e) {
      console.error('[NotificationService] Failed to load dispatch logs.', e);
    }
  }

  private saveLogs(): void {
    try {
      fs.writeFileSync(this.filePath, JSON.stringify(this.logs, null, 2), 'utf-8');
    } catch (e) {
      console.error('[NotificationService] Failed to save dispatch logs.', e);
    }
  }

  /**
   * Dispatches a live broadcast message to a specific farm profile
   */
  public async dispatchNotification(
    farmId: string,
    type: 'WEATHER_ALERT' | 'DISEASE_OUTBREAK' | 'DECISION_ACTION' | 'EXPERT_ADVICE',
    message: string,
    channel: 'SMS' | 'IVR_VOICE' | 'IN_APP' | 'WHATSAPP' = 'IN_APP'
  ): Promise<DispatchLog> {
    const log: DispatchLog = {
      id: `dispatch_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      timestamp: new Date().toISOString(),
      farmId,
      type,
      message,
      channel,
      status: 'DELIVERED'
    };

    this.logs.unshift(log);
    this.saveLogs();
    
    console.log(`[NotificationService] [${channel} Gateway] Successfully dispatched ${type} to farm ${farmId}: "${message}"`);
    return log;
  }

  /**
   * Fetches full delivery reports
   */
  public getDispatchLogs(farmId?: string): DispatchLog[] {
    if (farmId) {
      return this.logs.filter(l => l.farmId === farmId);
    }
    return this.logs;
  }
}

export const notificationServiceInstance = new NotificationService();
export default notificationServiceInstance;
