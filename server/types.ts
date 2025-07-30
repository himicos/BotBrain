import 'express-session';
import { Request } from 'express';

declare module 'express-session' {
  interface SessionData {
    userId?: string;
    tenantId?: string;
  }
}

export interface AuthenticatedRequest extends Request {
  session: Express.Session & {
    userId: string;
    tenantId: string;
  };
}