import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { type GameState, saveGameSchema, updateGameSchema } from "@shared/schema";

export async function registerRoutes(
  httpServer: Server,
  app: Express
): Promise<Server> {
  // Get all game sessions
  app.get("/api/games", async (_req, res) => {
    try {
      const sessions = await storage.getAllGameSessions();
      res.json(sessions);
    } catch (error) {
      console.error("Error fetching game sessions:", error);
      res.status(500).json({ error: "Failed to fetch game sessions" });
    }
  });

  // Get a specific game session by ID
  app.get("/api/games/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid session ID" });
      }

      const session = await storage.getGameSession(id);
      if (!session) {
        return res.status(404).json({ error: "Game session not found" });
      }

      res.json(session);
    } catch (error) {
      console.error("Error fetching game session:", error);
      res.status(500).json({ error: "Failed to fetch game session" });
    }
  });

  // Save a new game session
  app.post("/api/games", async (req, res) => {
    try {
      const parsed = saveGameSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error.errors });
      }

      const { title, finalState } = parsed.data;
      const session = await storage.createGameSession(title, finalState as GameState);
      res.status(201).json(session);
    } catch (error) {
      console.error("Error saving game session:", error);
      res.status(500).json({ error: "Failed to save game session" });
    }
  });

  // Update an existing game session
  app.patch("/api/games/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid session ID" });
      }

      const parsed = updateGameSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: "Invalid request body", details: parsed.error.errors });
      }

      const { title, finalState } = parsed.data;
      const session = await storage.updateGameSession(id, title, finalState as GameState | undefined);
      
      if (!session) {
        return res.status(404).json({ error: "Game session not found or already completed" });
      }

      res.json(session);
    } catch (error) {
      console.error("Error updating game session:", error);
      res.status(500).json({ error: "Failed to update game session" });
    }
  });

  // Complete a game session (mark as finished)
  app.post("/api/games/:id/complete", async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid session ID" });
      }

      const session = await storage.completeGameSession(id);
      
      if (!session) {
        return res.status(404).json({ error: "Game session not found" });
      }

      res.json(session);
    } catch (error) {
      console.error("Error completing game session:", error);
      res.status(500).json({ error: "Failed to complete game session" });
    }
  });

  // Delete a game session
  app.delete("/api/games/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id, 10);
      if (isNaN(id)) {
        return res.status(400).json({ error: "Invalid session ID" });
      }

      await storage.deleteGameSession(id);
      res.status(204).send();
    } catch (error) {
      console.error("Error deleting game session:", error);
      res.status(500).json({ error: "Failed to delete game session" });
    }
  });

  return httpServer;
}
