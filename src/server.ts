import express, { Request, Response } from 'express';
import dotenv from 'dotenv';
import fetch from 'node-fetch';
import { ChatMessage } from './types';

dotenv.config();

const app = express();
app.use(express.json());

const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.error('❌ ERROR: GEMINI_API_KEY is missing in .env');
  process.exit(1);
}

const GEMINI_URL =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-3-pro-preview:generateContent';

app.post('/api/chat', async (req: Request, res: Response) => {
  try {
    const { messages } = req.body as { messages: ChatMessage[] };

    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ error: 'Invalid messages array' });
    }

    // Gemini format: { role, parts: [{ text }] }
    const formattedMessages = messages.map((msg) => ({
      role: msg.role === 'user' ? 'user' : 'model',
      parts: [{ text: msg.content }],
    }));

    // 🚀 Call Gemini API
    const response = await fetch(`${GEMINI_URL}?key=${API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: formattedMessages,
      }),
    });

    const data = await response.json();

    console.log('Gemini raw response:', JSON.stringify(data, null, 2));

    // Check for API errors
    if (!response.ok) {
      console.error('Gemini API error:', data);
      return res.status(response.status).json({
        error: 'Gemini API error',
        detail: (data as any)?.error?.message || 'Unknown error',
        fullError: data,
      });
    }

    // Extract reply
    const replyText =
      (data as any)?.candidates?.[0]?.content?.parts?.[0]?.text || 'No reply from Gemini.';

    const reply: ChatMessage = {
      role: 'assistant',
      content: replyText,
    };

    res.json({ reply });
  } catch (error: any) {
    console.error('Gemini error:', error);
    res.status(500).json({ error: 'Server error', detail: error.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`🚀 Gemini TS server running on port ${PORT}`));
