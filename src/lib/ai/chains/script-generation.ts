import { ChatOpenAI } from '@langchain/openai';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';
import { StringOutputParser } from '@langchain/core/output_parsers';
import { PromptTemplate } from '@langchain/core/prompts';
import { z } from 'zod';
import { BaseChatModel } from '@langchain/core/language_models/chat_models';

const useGemini = !!process.env.GEMINI_API_KEY && !process.env.OPENAI_API_KEY && !process.env.DEEPSEEK_API_KEY;
const useDeepSeek = !!process.env.DEEPSEEK_API_KEY;

let scriptModel: BaseChatModel;
const apiKey = useDeepSeek ? process.env.DEEPSEEK_API_KEY : process.env.OPENAI_API_KEY;
const baseURL = useDeepSeek ? 'https://api.deepseek.com/v1' : undefined;

if (useDeepSeek || useGemini) {
  if (useGemini) {
    scriptModel = new ChatGoogleGenerativeAI({
      model: 'gemini-1.5-flash',
      temperature: 0.7,
      maxOutputTokens: 2048,
    });
  } else {
    // DeepSeek uses custom API - set env vars for the SDK
    process.env.OPENAI_API_KEY = process.env.DEEPSEEK_API_KEY;
    process.env.OPENAI_BASE_URL = 'https://api.deepseek.com/v1';
    scriptModel = new ChatOpenAI({
      modelName: 'deepseek-chat',
      temperature: 0.7,
    });
  }
} else {
  scriptModel = new ChatOpenAI({
    modelName: 'gpt-4o-mini',
    temperature: 0.7,
  });
}

const scriptSectionSchema = z.object({
  title: z.string(),
  content: z.string(),
  duration: z.number(),
});

const scriptSchema = z.object({
  hook: z.string(),
  sections: z.array(scriptSectionSchema),
  conclusion: z.string(),
});

const scriptPrompt = PromptTemplate.fromTemplate(`You are an expert video script writer. Create a compelling video script based on the topic below.

Topic: {topic}
Style: {style}
Duration target: {duration} seconds

Requirements:
1. Start with a hook that grabs attention in the first 3 seconds
2. Structure the content into 3-5 logical sections
3. End with a memorable conclusion
4. The script should be natural and conversational, suitable for text-to-speech

Output ONLY valid JSON, no other text:`);

const visualPrompt = PromptTemplate.fromTemplate(`Based on the following video script, generate visual search terms for stock video footage.

Script: {script}

Output ONLY a JSON array of strings, no other text. Example: ["term1", "term2"]`);

export async function generateScript(topic: string, style: string = 'educational', duration: number = 300) {
  const fullPrompt = await scriptPrompt.format({ topic, style, duration: String(duration) });
  
  const chain = scriptPrompt.pipe(scriptModel).pipe(new StringOutputParser());
  const rawOutput = await chain.invoke({ topic, style, duration: String(duration) });
  
  try {
    const parsed = JSON.parse(rawOutput);
    return scriptSchema.parse(parsed);
  } catch {
    const fallback = {
      hook: rawOutput.split('\n')[0] || '',
      sections: rawOutput.split('\n').slice(1, -1).map((line, i) => ({
        title: `Section ${i + 1}`,
        content: line,
        duration: Math.floor(duration / 3),
      })),
      conclusion: rawOutput.split('\n').at(-1) || '',
    };
    return fallback;
  }
}

export async function generateVisualDescriptions(script: string) {
  const chain = visualPrompt.pipe(scriptModel).pipe(new StringOutputParser());
  const output = await chain.invoke({ script });
  
  try {
    const parsed = JSON.parse(output);
    if (Array.isArray(parsed)) return parsed;
    return [];
  } catch {
    return output.split(',').map((d) => d.trim()).filter(Boolean);
  }
}