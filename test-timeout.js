import { GoogleGenAI } from '@google/genai';
const aiClient = new GoogleGenAI({ apiKey: 'DUMMY' });
console.log('Testing generateContent with AbortSignal...');
try {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), 10);
  await aiClient.models.generateContent({
    model: 'gemini-3.5-flash',
    contents: 'Hello',
    config: {
      httpOptions: { signal: controller.signal }
    }
  });
  console.log('Done');
} catch (e) {
  console.error(e.message);
}
