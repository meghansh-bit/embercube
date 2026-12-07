import { desc, eq } from 'drizzle-orm';
import { db } from './index.ts';
import { loginEvents, users } from './schema.ts';

export interface UpsertUserInput {
  uid: string;
  email: string;
  minecraftUsername?: string;
  platform?: 'Java' | 'Bedrock';
  role?: 'customer' | 'admin';
  authProvider: string;
}

export interface RecordLoginInput {
  userId: number;
  uid: string;
  email: string;
  minecraftUsername: string;
  authProvider: string;
  ipAddress?: string;
  userAgent?: string;
}

export async function getOrCreateUser(input: UpsertUserInput) {
  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, input.uid))
      .limit(1);

    const existingRow = existing[0];
    const nextMc =
      input.minecraftUsername && input.minecraftUsername.trim()
        ? input.minecraftUsername.trim()
        : existingRow?.minecraftUsername || '';
    const nextPlatform = input.platform || existingRow?.platform || 'Java';
    const nextRole = input.role || existingRow?.role || 'customer';

    const result = await db
      .insert(users)
      .values({
        uid: input.uid,
        email: input.email,
        minecraftUsername: nextMc,
        platform: nextPlatform,
        role: nextRole,
        authProvider: input.authProvider,
        lastLoginAt: new Date(),
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: {
          email: input.email,
          minecraftUsername: nextMc,
          platform: nextPlatform,
          authProvider: input.authProvider,
          lastLoginAt: new Date(),
        },
      })
      .returning();

    return result[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Unable to save user profile. Please try again.', { cause: error });
  }
}

export async function getUserByUid(uid: string) {
  try {
    const rows = await db.select().from(users).where(eq(users.uid, uid)).limit(1);
    return rows[0] || null;
  } catch (error) {
    console.error('Database query failed in getUserByUid:', error);
    throw new Error('Unable to fetch user profile. Please try again.', { cause: error });
  }
}

export async function updateUserProfileByUid(
  uid: string,
  updates: {
    minecraftUsername: string;
    platform: 'Java' | 'Bedrock';
    email?: string;
  }
) {
  try {
    const setPayload: {
      minecraftUsername: string;
      platform: string;
      email?: string;
    } = {
      minecraftUsername: updates.minecraftUsername,
      platform: updates.platform,
    };
    if (updates.email) {
      setPayload.email = updates.email;
    }

    const updated = await db
      .update(users)
      .set(setPayload)
      .where(eq(users.uid, uid))
      .returning();
    return updated[0] || null;
  } catch (error) {
    console.error('Database query failed in updateUserProfileByUid:', error);
    throw new Error('Unable to update user profile. Please try again.', { cause: error });
  }
}

export async function recordLoginEvent(input: RecordLoginInput) {
  try {
    const inserted = await db
      .insert(loginEvents)
      .values({
        userId: input.userId,
        uid: input.uid,
        email: input.email,
        minecraftUsername: input.minecraftUsername || '',
        authProvider: input.authProvider,
        ipAddress: (input.ipAddress || '').slice(0, 128),
        userAgent: (input.userAgent || '').slice(0, 256),
        loggedInAt: new Date(),
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database query failed in recordLoginEvent:', error);
    throw new Error('Unable to record login event. Please try again.', { cause: error });
  }
}

export async function getLoginHistoryByUid(uid: string, limit = 10) {
  try {
    return await db
      .select()
      .from(loginEvents)
      .where(eq(loginEvents.uid, uid))
      .orderBy(desc(loginEvents.loggedInAt))
      .limit(limit);
  } catch (error) {
    console.error('Database query failed in getLoginHistoryByUid:', error);
    throw new Error('Unable to load login history. Please try again.', { cause: error });
  }
}

export async function getAllStoredUsers() {
  try {
    return await db.select().from(users).orderBy(desc(users.lastLoginAt));
  } catch (error) {
    console.error('Database query failed in getAllStoredUsers:', error);
    throw new Error('Unable to load users list. Please try again.', { cause: error });
  }
}

export async function getAllRecentLogins(limit = 50) {
  try {
    return await db
      .select()
      .from(loginEvents)
      .orderBy(desc(loginEvents.loggedInAt))
      .limit(limit);
  } catch (error) {
    console.error('Database query failed in getAllRecentLogins:', error);
    throw new Error('Unable to load login events. Please try again.', { cause: error });
  }
}
