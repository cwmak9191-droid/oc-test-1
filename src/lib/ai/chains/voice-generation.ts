import { ChatOpenAI } from '@langchain/openai';

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;

export async function generateTextToSpeech(text: string, voice: string = 'alloy'): Promise<Uint8Array> {
  if (!OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY not configured');
  }

  const response = await fetch('https://api.openai.com/v1/audio/speech', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${OPENAI_API_KEY}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'tts-1',
      voice: voice,
      input: text,
      response_format: 'mp3',
    }),
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`TTS API error: ${error}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  return new Uint8Array(arrayBuffer);
}

export async function generateSpeechChunk(text: string, duration: number = 10): Promise<string | null> {
  try {
    const audioData = await generateTextToSpeech(text);
    
    const baseDir = process.cwd();
    const fs = await import('fs/promises');
    const path = await import('path');
    
    const filename = `speech_${Date.now()}.mp3`;
    const filepath = path.join(baseDir, 'public', filename);
    
    await fs.writeFile(filepath, Buffer.from(audioData));
    
    return `/${filename}`;
  } catch (error) {
    console.error('TTS generation error:', error);
    return null;
  }
}