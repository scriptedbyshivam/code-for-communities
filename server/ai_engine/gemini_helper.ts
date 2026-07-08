import { GoogleGenAI, GenerateContentParameters } from '@google/genai';

/**
 * Executes a Gemini generateContent call with intelligent retries (exponential backoff)
 * and automatic fallback model (e.g. falling back to 'gemini-3.1-flash-lite' or 'gemini-2.5-flash'
 * if 'gemini-3.5-flash' fails or returns a 503/429).
 */
export async function generateContentWithRetryAndFallback(
  aiClient: GoogleGenAI,
  params: GenerateContentParameters,
  options: {
    maxRetries?: number;
    initialDelayMs?: number;
    fallbackModels?: string[];
  } = {}
) {
  const {
    maxRetries = 2,
    initialDelayMs = 1000,
    fallbackModels = ['gemini-3.1-flash-lite', 'gemini-2.5-flash']
  } = options;

  const currentModel = params.model || 'gemini-3.5-flash';
  const modelsToTry = [currentModel, ...fallbackModels.filter(m => m !== currentModel)];

  let lastError: any = null;

  for (const modelToTry of modelsToTry) {
    let delay = initialDelayMs;
    // For transient/load failures, we'll try at most 2 attempts per model, but if it's highly overloaded, we limit it further
    const maxAttemptsForModel = maxRetries;

    for (let attempt = 1; attempt <= maxAttemptsForModel; attempt++) {
      try {
        console.log(`[Gemini Helper] Attempting call to model "${modelToTry}" (Attempt ${attempt}/${maxAttemptsForModel})...`);
        
        // Wrap with a 6-second timeout to prevent API hangs during high-demand periods
        const callPromise = aiClient.models.generateContent({
          ...params,
          model: modelToTry,
        });

        const timeoutPromise = new Promise<never>((_, reject) => {
          setTimeout(() => reject(new Error('Gemini API timeout (6s)')), 6000);
        });

        const response = await Promise.race([callPromise, timeoutPromise]);
        console.log(`[Gemini Helper] Success calling model "${modelToTry}"`);
        return response;
      } catch (err: any) {
        lastError = err;
        const errStr = String(err);
        
        // Extract status if available, or try to parse from JSON in message
        let status: any = err?.status;
        if (!status && err?.message) {
          try {
            const parsedMsg = JSON.parse(err.message);
            status = parsedMsg?.error?.code || parsedMsg?.error?.status;
          } catch (_) {
            // Keep status as null if not valid JSON
          }
        }

        const isQuotaExceeded = 
          status === 429 || 
          status === 'RESOURCE_EXHAUSTED' ||
          errStr.includes('429') || 
          errStr.includes('RESOURCE_EXHAUSTED') ||
          errStr.includes('quota');

        const isTransient = 
          !isQuotaExceeded && (
            status === 503 || 
            status === 'UNAVAILABLE' || 
            errStr.includes('503') || 
            errStr.includes('UNAVAILABLE') ||
            errStr.includes('high demand') ||
            errStr.includes('timeout')
          );

        if (isQuotaExceeded) {
          console.warn(`[Gemini Helper] Quota exceeded (429/RESOURCE_EXHAUSTED) calling ${modelToTry}. Immediately failing over to next model/fallback...`);
          break; // Break retry loop for this model, proceed to the next model
        }

        // If it's a 503/UNAVAILABLE, we want to fail-fast. We'll skip retrying this specific model and move on to the next fallback model (or the heuristic) immediately
        if (isTransient) {
          console.warn(`[Gemini Helper] Transient overload error (${status || 'unknown'}) calling ${modelToTry}: ${err.message || err}. Failing over immediately to prevent long latency...`);
          break; // Fail-fast and break to next model
        }

        if (attempt < maxAttemptsForModel) {
          console.warn(`[Gemini Helper] Error calling ${modelToTry}: ${err.message || err}. Retrying in ${delay}ms...`);
          await new Promise(resolve => setTimeout(resolve, delay));
          delay *= 1.5; // Backoff factor
        } else {
          console.warn(`[Gemini Helper] Failure calling ${modelToTry} on attempt ${attempt}: ${err.message || err}.`);
          break; // Break current retry loop, try next model fallback
        }
      }
    }
  }

  // If we exhausted all models and retries, throw the last error
  throw lastError || new Error('Failed to generate content after trying multiple models and retries.');
}

/**
 * Safely extracts the first valid JSON block (object or array) from a string.
 * Uses a robust bracket-matching stack to handle nested objects, strings, and escape sequences.
 */
export function extractFirstJsonBlock(text: string): string | null {
  const firstBrace = text.indexOf('{');
  const firstBracket = text.indexOf('[');
  
  if (firstBrace === -1 && firstBracket === -1) {
    return null;
  }
  
  const startIdx = (firstBrace !== -1 && (firstBracket === -1 || firstBrace < firstBracket)) 
    ? firstBrace 
    : firstBracket;
  
  const startChar = text[startIdx];
  const endChar = startChar === '{' ? '}' : ']';
  
  let depth = 0;
  let inString = false;
  let escape = false;
  
  for (let i = startIdx; i < text.length; i++) {
    const char = text[i];
    
    if (escape) {
      escape = false;
      continue;
    }
    
    if (char === '\\') {
      escape = true;
      continue;
    }
    
    if (char === '"') {
      inString = !inString;
      continue;
    }
    
    if (!inString) {
      if (char === startChar) {
        depth++;
      } else if (char === endChar) {
        depth--;
        if (depth === 0) {
          return text.slice(startIdx, i + 1);
        }
      }
    }
  }
  
  return null;
}

/**
 * Safely extracts and parses JSON from a string that might contain extra text or markdown syntax.
 */
export function safeJsonParse<T = any>(text: string): T {
  const trimmed = text.trim();
  
  // 1. Try normal parse first
  try {
    return JSON.parse(trimmed) as T;
  } catch (e) {
    // continue
  }

  // 2. Try the robust stack-based block extractor
  const block = extractFirstJsonBlock(trimmed);
  if (block) {
    try {
      return JSON.parse(block) as T;
    } catch (e) {
      // continue
    }
  }

  // 3. Try cleaning up markdown block wrappers (```json ... ``` or ``` ... ```)
  let cleaned = trimmed;
  if (cleaned.includes('```')) {
    const match = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (match && match[1]) {
      cleaned = match[1].trim();
      try {
        return JSON.parse(cleaned) as T;
      } catch (e) {
        // continue
      }
    }
  }

  // 4. Find the first occurrence of '{' or '[' and matching last '}' or ']'
  const firstBrace = cleaned.indexOf('{');
  const lastBrace = cleaned.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    const candidate = cleaned.slice(firstBrace, lastBrace + 1);
    try {
      return JSON.parse(candidate) as T;
    } catch (e) {
      // continue
    }
  }

  const firstBracket = cleaned.indexOf('[');
  const lastBracket = cleaned.lastIndexOf(']');
  if (firstBracket !== -1 && lastBracket !== -1 && lastBracket > firstBracket) {
    const candidate = cleaned.slice(firstBracket, lastBracket + 1);
    try {
      return JSON.parse(candidate) as T;
    } catch (e) {
      // continue
    }
  }

  // 5. If all fails, throw original parser error
  return JSON.parse(trimmed) as T;
}

