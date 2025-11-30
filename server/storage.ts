import { 
  type User, 
  type InsertUser, 
  type GameSession, 
  type GameData,
  type GameState,
  type GameSessionWithData,
  type SessionStatus,
  gameSessions,
  gameData,
} from "@shared/schema";
import { randomUUID } from "crypto";
import { db } from "./db";
import { eq, desc } from "drizzle-orm";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  createGameSession(title: string, finalState: GameState): Promise<GameSession>;
  updateGameSession(id: number, title?: string, finalState?: GameState): Promise<GameSession | undefined>;
  completeGameSession(id: number): Promise<GameSession | undefined>;
  getAllGameSessions(): Promise<GameSessionWithData[]>;
  getGameSession(id: number): Promise<GameSessionWithData | undefined>;
  deleteGameSession(id: number): Promise<void>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;

  constructor() {
    this.users = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async createGameSession(title: string, finalState: GameState): Promise<GameSession> {
    const [session] = await db
      .insert(gameSessions)
      .values({ title, status: "active" })
      .returning();
    
    await db.insert(gameData).values({
      sessionId: session.id,
      finalStateJson: finalState,
    });

    return session;
  }

  async updateGameSession(id: number, title?: string, finalState?: GameState): Promise<GameSession | undefined> {
    const existing = await this.getGameSession(id);
    if (!existing || existing.status === "completed") {
      return undefined;
    }

    if (title) {
      await db
        .update(gameSessions)
        .set({ title })
        .where(eq(gameSessions.id, id));
    }

    if (finalState) {
      await db
        .update(gameData)
        .set({ finalStateJson: finalState })
        .where(eq(gameData.sessionId, id));
    }

    const [updatedSession] = await db
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, id));

    return updatedSession;
  }

  async completeGameSession(id: number): Promise<GameSession | undefined> {
    const existing = await this.getGameSession(id);
    if (!existing) {
      return undefined;
    }

    const [updatedSession] = await db
      .update(gameSessions)
      .set({ status: "completed" })
      .where(eq(gameSessions.id, id))
      .returning();

    return updatedSession;
  }

  async getAllGameSessions(): Promise<GameSessionWithData[]> {
    const sessions = await db
      .select()
      .from(gameSessions)
      .orderBy(desc(gameSessions.createdAt));

    const sessionsWithData: GameSessionWithData[] = await Promise.all(
      sessions.map(async (session) => {
        const [data] = await db
          .select()
          .from(gameData)
          .where(eq(gameData.sessionId, session.id));
        return {
          ...session,
          gameData: data || null,
        };
      })
    );

    return sessionsWithData;
  }

  async getGameSession(id: number): Promise<GameSessionWithData | undefined> {
    const [session] = await db
      .select()
      .from(gameSessions)
      .where(eq(gameSessions.id, id));

    if (!session) {
      return undefined;
    }

    const [data] = await db
      .select()
      .from(gameData)
      .where(eq(gameData.sessionId, session.id));

    return {
      ...session,
      gameData: data || null,
    };
  }

  async deleteGameSession(id: number): Promise<void> {
    await db.delete(gameSessions).where(eq(gameSessions.id, id));
  }
}

export const storage = new MemStorage();
