import { NextResponse } from 'next/server';
export const auth = async (): Promise<any> => ({ userId: null, sessionId: null, getToken: async () => null, protect: () => { throw new Error('unauth'); } });
export const currentUser = async (): Promise<any> => null;
export const clerkClient: any = {};
export const clerkMiddleware = (_fn?: any) => async (_req: any, _ev: any) => NextResponse.next();
