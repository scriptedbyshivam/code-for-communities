import { GoogleGenAI } from '@google/genai';
const aiClient = new GoogleGenAI({ apiKey: 'DUMMY' });
console.log(typeof aiClient.models.generateContent);
aiClient.models.generateContent = () => console.log('Patched');
aiClient.models.generateContent();
