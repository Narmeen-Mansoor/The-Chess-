import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import { Chess } from "chess.js";
import dotenv from "dotenv";

dotenv.config();

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    }
  }
});

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Routes
  app.post("/api/chess/move", async (req, res) => {
    const { fen, history } = req.body;

    if (!fen) {
      return res.status(400).json({ error: "FEN is required" });
    }

    try {
      const chess = new Chess(fen);
      const possibleMoves = chess.moves();

      if (chess.isGameOver()) {
        return res.json({ gameOver: true, result: chess.isDraw() ? "draw" : "win" });
      }

      const prompt = `
        You are an elite chess engine. 
        Current Board (FEN): ${fen}
        Move History: ${history?.join(", ") || "None"}
        Valid Moves: ${possibleMoves.join(", ")}
        
        Analyze the position and provide the best move in algebraic notation (e.g., "e4", "Nf3", "O-O").
        Only return the move string. No explanation.
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
      });

      const move = response.text?.trim();
      
      // Validate move with chess.js
      try {
        const testChess = new Chess(fen);
        const result = testChess.move(move);
        if (result) {
          res.json({ move, fen: testChess.fen() });
        } else {
          // Fallback if AI gives invalid move
          const randomMove = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
          chess.move(randomMove);
          res.json({ move: randomMove, fen: chess.fen(), fallback: true });
        }
      } catch (e) {
        const randomMove = possibleMoves[Math.floor(Math.random() * possibleMoves.length)];
        chess.move(randomMove);
        res.json({ move: randomMove, fen: chess.fen(), fallback: true });
      }

    } catch (error) {
      console.error("Chess move error:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
