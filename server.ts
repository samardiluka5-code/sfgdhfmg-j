import { GoogleGenAI } from '@google/genai';
import express, { Request, Response } from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '10mb' }));

  // API Route for analyzing foot scans using Gemini API
  app.post('/api/analyze-foot', async (req: Request, res: Response): Promise<void> => {
    try {
      const { imageBase64 } = req.body;
      if (!imageBase64) {
        res.status(400).json({ error: 'Image is required' });
        return;
      }

      // We extract raw base64 data after the data URI scheme if present
      const base64Data = imageBase64.replace(/^data:image\/\w+;base64,/, '');
      if (!base64Data || base64Data.startsWith('data:')) {
        res.status(400).json({ error: 'Invalid or missing image data' });
        return;
      }

      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: 'Analyze this foot scan for arch support and biomechanics. Provide a JSON response with exactly these keys: "score" (a number from 0 to 100), "archType" (e.g. "Flat", "Normal", "High"), "details" (a string expanding on the arch analysis and general foot health), "recommendations" (an array of footwear recommendation strings), "pronationScale" (number from -10 to 10 where 0 is neutral, negative is supination, positive is overpronation), "pronationType" (string e.g. "Neutral", "Overpronation"), "stabilityScore" (number 0-100), "pressureDistribution" (string e.g. "Heel-heavy", "Balanced"), and "premiumInsights" (array of 3 strings with advanced biomechanical analysis). Return ONLY raw JSON without markdown formatting like ```json or anything else. Just the raw JSON object.'
              },
              {
                inlineData: {
                  data: base64Data,
                  mimeType: 'image/jpeg'
                }
              }
            ]
          }
        ]
      });

      if (!response.text) {
        throw new Error('No response text');
      }

      let parsedResult;
      try {
        let cleanStr = response.text.trim();
        if (cleanStr.startsWith('```json')) cleanStr = cleanStr.substring(7);
        if (cleanStr.startsWith('```')) cleanStr = cleanStr.substring(3);
        if (cleanStr.endsWith('```')) cleanStr = cleanStr.substring(0, cleanStr.length - 3);
        
        parsedResult = JSON.parse(cleanStr.trim());
      } catch (parseError) {
        console.error('Failed to parse Gemini response', response.text, parseError);
        res.status(500).json({ error: 'Failed to parse scan results' });
        return;
      }

      res.json(parsedResult);
    } catch (error) {
      console.error('Error analyzing foot scan:', error);
      res.status(500).json({ error: 'Internal Server Error' });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
