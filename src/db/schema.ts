import { relations } from 'drizzle-orm';
import { integer, pgTable, serial, text, timestamp } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  minecraftUsername: text('minecraft_username').notNull().default(''),
  platform: text('platform').notNull().default('Java'),
  role: text('role').notNull().default('customer'),
  authProvider: text('auth_provider').notNull().default('firebase_google'),
  lastLoginAt: timestamp('last_login_at').defaultNow(),
  createdAt: timestamp('created_at').defaultNow(),
});

export const loginEvents = pgTable('login_events', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  uid: text('uid').notNull(),
  email: text('email').notNull(),
  minecraftUsername: text('minecraft_username').notNull().default(''),
  authProvider: text('auth_provider').notNull().default('firebase_google'),
  ipAddress: text('ip_address').notNull().default(''),
  userAgent: text('user_agent').notNull().default(''),
  loggedInAt: timestamp('logged_in_at').defaultNow(),
});

export const usersRelations = relations(users, ({ many }) => ({
  loginEvents: many(loginEvents),
}));

export const loginEventsRelations = relations(loginEvents, ({ one }) => ({
  user: one(users, {
    fields: [loginEvents.userId],
    references: [users.id],
  }),
}));
