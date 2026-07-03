import { Request } from 'express';
import { pool } from '../config/database';

export async function auditLog(
  userId:       string | null,
  action:       string,
  resourceType: string,
  resourceId:   string | null,
  oldValues:    object | null,
  newValues:    object | null,
  req?:         Request
): Promise<void> {
  try {
    await pool.query(
      `INSERT INTO audit_logs
         (user_id, action, resource_type, resource_id, old_values, new_values, ip_address, user_agent)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
      [
        userId,
        action,
        resourceType,
        resourceId,
        oldValues  ? JSON.stringify(oldValues)  : null,
        newValues  ? JSON.stringify(newValues)  : null,
        req?.ip   ?? null,
        req?.headers['user-agent'] ?? null,
      ]
    );
  } catch (err) {
    console.error('Audit log failed:', (err as Error).message);
  }
}
