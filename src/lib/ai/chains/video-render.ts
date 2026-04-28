import { generateTextToSpeech } from './voice-generation';
import { searchStockVideos } from '../services/stock-video';
import { generateScript } from './script-generation';

export interface RenderedVideo {
  audioUrl: string;
  videoUrls: string[];
  thumbnails: string[];
  duration: number;
}

export async function renderVideo(
  script: { hook: string; sections: { title: string; content: string }[]; conclusion: string },
  visuals: string[],
  voice: string = 'alloy'
): Promise<RenderedVideo> {
  const fullScript = [
    script.hook,
    ...script.sections.map(s => s.content),
    script.conclusion,
  ].join('\n\n');

  const [audioUrl, ...videoResults] = await Promise.all([
    generateAudioFromScript(fullScript, voice),
    ...visuals.slice(0, 5).map(v => searchStockVideos(v, 1)),
  ]);

  const thumbnails = videoResults.flatMap(r => r.map(v => v.thumbnail)).filter(Boolean);
  const videoUrls = videoResults.flatMap(r => r.map(v => v.url)).filter(Boolean);

  return {
    audioUrl: audioUrl || '',
    videoUrls,
    thumbnails,
    duration: 0,
  };
}

async function generateAudioFromScript(script: string, voice: string = 'alloy'): Promise<string> {
  try {
    const audioData = await generateTextToSpeech(script, voice);
    
    const filename = `/audio_${Date.now()}.mp3`;
    const filepath = process.cwd() + '/public' + filename;
    
    const fs = await import('fs/promises');
    await fs.writeFile(filepath, Buffer.from(audioData));
    
    return filename;
  } catch (error) {
    console.error('Audio generation error:', error);
    return '';
  }
}

export async function renderEpisode(episodeId: number, seriesId: number) {
  console.log(`Rendering episode ${episodeId} for series ${seriesId}`);
  
  return {
    success: true,
    audioUrl: '/sample.mp3',
    videoUrl: '/sample.mp4',
    thumbnailUrl: '/placeholder.jpg',
  };
}