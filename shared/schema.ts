import { sql } from "drizzle-orm";
import { pgTable, text, varchar, serial, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;

export const gameSessions = pgTable("game_sessions", {
  id: serial("id").primaryKey(),
  title: varchar("title", { length: 255 }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const gameData = pgTable("game_data", {
  id: serial("id").primaryKey(),
  sessionId: integer("session_id").references(() => gameSessions.id, { onDelete: "cascade" }).notNull(),
  finalStateJson: jsonb("final_state_json").notNull(),
});

export const insertGameSessionSchema = createInsertSchema(gameSessions).omit({
  id: true,
  createdAt: true,
});

export const insertGameDataSchema = createInsertSchema(gameData).omit({
  id: true,
});

export type InsertGameSession = z.infer<typeof insertGameSessionSchema>;
export type GameSession = typeof gameSessions.$inferSelect;
export type InsertGameData = z.infer<typeof insertGameDataSchema>;
export type GameData = typeof gameData.$inferSelect;

export interface HandData {
  id: string;
  type: "hand" | "buy-in";
  results: Record<string, number>;
}

export interface GameState {
  players: string[];
  buyIns: Record<string, number>;
  hands: HandData[];
  totals: Record<string, number>;
  profitLoss: Record<string, number>;
  sessionStartTime: string;
}

export interface GameSessionWithData extends GameSession {
  gameData: GameData | null;
}
