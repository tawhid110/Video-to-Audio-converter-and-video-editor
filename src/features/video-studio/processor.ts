import {fetchFile} from '@ffmpeg/util';
import {ffmpegService} from '../../shared/ffmpeg/ffmpegService';
import {logFeatureError} from '../../shared/utils/logger';
import {
  buildVideoFfmpegArgs,
  buildVideoOutputName,
  getVideoOutputExtension,
  getVideoOutputMimeType,
} from './logic';
import type {VideoLoadedClip, VideoProcessOptions} from './types';

export async function inspectVideoMetadata(file: File): Promise<VideoLoadedClip> {
  const objectUrl = URL.createObjectURL(file);
  try {
    const meta = await new Promise<{duration: number; width: number; height: number}>((resolve, reject) => {
      const video = document.createElement('video');
      video.preload = 'metadata';
      video.muted = true;
      video.onloadedmetadata = () => {
        const duration = Number.isFinite(video.duration) && video.duration > 0 ? video.duration : 2.0;
        resolve({
          duration,
          width: video.videoWidth || 640,
          height: video.videoHeight || 360,
        });
      };
      video.onerror = () => reject(new Error('Browser could not read video container metadata.'));
      video.src = objectUrl;
    });

    return {
      file,
      objectUrl,
      duration: meta.duration,
      width: meta.width,
      height: meta.height,
    };
  } catch (error) {
    URL.revokeObjectURL(objectUrl);
    throw new Error(logFeatureError('video-studio', 'inspectVideoMetadata', error));
  }
}

export async function processVideoClip(
  clip: VideoLoadedClip,
  options: VideoProcessOptions,
  onProgress?: (ratio: number) => void,
  onStatus?: (message: string) => void,
): Promise<{blob: Blob; filename: string; mimeType: string}> {
  try {
    const ext = clip.file.name.split('.').pop()?.toLowerCase() || 'mp4';
    const outExt = getVideoOutputExtension(options);
    const inputName = `video_in_${Date.now()}.${ext}`;
    const outputName = `video_out_${Date.now()}.${outExt}`;
    const inputData = await fetchFile(clip.file);
    const args = buildVideoFfmpegArgs(inputName, outputName, options, clip.duration);

    onStatus?.(`Running FFmpeg (${options.mode}) locally in WebAssembly...`);
    const outputBytes = await ffmpegService.runTranscode({
      inputName,
      inputData,
      outputName,
      args,
      onProgress,
      onLog: onStatus,
    });

    const mimeType = getVideoOutputMimeType(options);
    return {
      blob: new Blob([outputBytes.slice().buffer], {type: mimeType}),
      filename: buildVideoOutputName(clip.file.name, options),
      mimeType,
    };
  } catch (error) {
    throw new Error(logFeatureError('video-studio', 'processVideoClip', error));
  }
}

export async function generateSampleVideoClip(): Promise<File> {
  if (typeof MediaRecorder === 'undefined') {
    throw new Error('MediaRecorder API is not available in this browser to record a sample clip.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 360;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const videoStream = canvas.captureStream(24);
  const tracks: MediaStreamTrack[] = [...videoStream.getVideoTracks()];

  let audioCtx: AudioContext | null = null;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    if (AudioCtx) {
      audioCtx = new AudioCtx();
      const dest = audioCtx.createMediaStreamDestination();
      const gain = audioCtx.createGain();
      gain.gain.value = 0.14;
      gain.connect(dest);

      const osc1 = audioCtx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(261.63, audioCtx.currentTime);
      osc1.frequency.setValueAtTime(329.63, audioCtx.currentTime + 0.6);
      osc1.frequency.setValueAtTime(392.0, audioCtx.currentTime + 1.2);
      osc1.connect(gain);
      osc1.start();

      const osc2 = audioCtx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(523.25, audioCtx.currentTime);
      osc2.connect(gain);
      osc2.start();

      tracks.push(...dest.stream.getAudioTracks());
    }
  } catch {
    audioCtx = null;
  }

  const stream = new MediaStream(tracks);
  const mimeCandidates = ['video/webm;codecs=vp8,opus', 'video/webm;codecs=vp8', 'video/webm'];
  const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
  const recorder = mimeType ? new MediaRecorder(stream, {mimeType}) : new MediaRecorder(stream);

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (event) => {
    if (event.data.size > 0) chunks.push(event.data);
  };

  const recordingFinished = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, {type: 'video/webm'}));
    recorder.onerror = () => reject(new Error('Failed to capture sample video clip.'));
  });

  const drawSampleFrame = (frame: number, totalFrames: number) => {
    const progress = frame / totalFrames;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.16)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= canvas.width; x += 64) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, canvas.height);
      ctx.stroke();
    }

    const barCount = 12;
    for (let b = 0; b < barCount; b += 1) {
      const h = 48 + Math.sin(progress * Math.PI * 4 + b * 0.6) * 40 + 40;
      ctx.fillStyle = b % 2 === 0 ? '#3b82f6' : '#60a5fa';
      ctx.fillRect(140 + b * 30, 180 - h / 2, 18, h);
    }

    ctx.fillStyle = '#f8fafc';
    ctx.font = '600 20px sans-serif';
    ctx.fillText('LOCALMEDIA TEST MOTION CLIP', 36, 48);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '500 14px monospace';
    ctx.fillText(`FRAME ${String(frame + 1).padStart(2, '0')} / ${totalFrames} · 640x360`, 36, 326);
  };

  const totalFrames = 44;
  drawSampleFrame(0, totalFrames);
  recorder.start();
  for (let frame = 0; frame < totalFrames; frame += 1) {
    drawSampleFrame(frame, totalFrames);
    await new Promise((r) => window.setTimeout(r, 34));
  }

  recorder.stop();
  const blob = await recordingFinished;
  stream.getTracks().forEach((track) => track.stop());
  if (audioCtx) {
    await audioCtx.close().catch(() => undefined);
  }
  return new File([blob], 'motion-calibration-clip.webm', {type: 'video/webm'});
}
