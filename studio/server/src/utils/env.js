import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { spawn } from 'child_process';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Workspace root: C:\Users\hp\Videos\Antigravity
export const WORKSPACE_ROOT = path.resolve(__dirname, '../../../../');
export const STUDIO_ROOT = path.resolve(__dirname, '../../../');
export const ENV_PATH = path.resolve(WORKSPACE_ROOT, '.env.local');

// Load .env.local
if (fs.existsSync(ENV_PATH)) {
  dotenv.config({ path: ENV_PATH });
}

// Build comprehensive PATH for subprocesses (User + Machine + Known tool locations)
export function getAugmentedEnv() {
  const localAppData = process.env.LOCALAPPDATA || 'C:\\Users\\hp\\AppData\\Local';
  const customPaths = [
    `${localAppData}\\Programs\\Python\\Python312\\Scripts`,
    `${localAppData}\\Programs\\Python\\Python312`,
    `${localAppData}\\Programs\\Python\\Launcher`,
    `${localAppData}\\Microsoft\\WindowsApps`,
    `${process.env.APPDATA || 'C:\\Users\\hp\\AppData\\Roaming'}\\npm`,
    'C:\\Program Files\\nodejs',
    `${localAppData}\\Microsoft\\WinGet\\Packages\\Gyan.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-9.0.2-full_build\\bin`,
    `${localAppData}\\Microsoft\\WinGet\\Packages\\yt-dlp.yt-dlp_Microsoft.Winget.Source_8wekyb3d8bbwe`,
    `${localAppData}\\Microsoft\\WinGet\\Packages\\yt-dlp.FFmpeg_Microsoft.Winget.Source_8wekyb3d8bbwe\\ffmpeg-N-127043-g5a54fcf75e-win64-gpl\\bin`,
    'C:\\Windows\\system32',
    'C:\\Windows',
  ];

  const existingPath = process.env.PATH || '';
  const mergedPath = `${customPaths.join(';')};${existingPath}`;

  return {
    ...process.env,
    PATH: mergedPath,
    PYTHONIOENCODING: 'utf-8',
    PYTHONUTF8: '1',
  };
}

/**
 * Executes a command safely using augmented PATH
 */
export function runCommand(command, args = [], options = {}) {
  return new Promise((resolve, reject) => {
    const isWindows = process.platform === 'win32';
    const env = getAugmentedEnv();
    const cwd = options.cwd || WORKSPACE_ROOT;

    // Use cmd.exe on Windows for maximum compatibility with .cmd, .bat, and shell commands
    let child;
    if (isWindows && options.useCmd !== false) {
      const fullCmd = [command, ...args].join(' ');
      child = spawn('cmd.exe', ['/c', fullCmd], {
        cwd,
        env,
        shell: false,
      });
    } else {
      child = spawn(command, args, {
        cwd,
        env,
        shell: isWindows,
      });
    }

    let stdout = '';
    let stderr = '';

    if (child.stdout) {
      child.stdout.on('data', (data) => {
        const text = data.toString('utf-8');
        stdout += text;
        if (options.onStdout) options.onStdout(text);
      });
    }

    if (child.stderr) {
      child.stderr.on('data', (data) => {
        const text = data.toString('utf-8');
        stderr += text;
        if (options.onStderr) options.onStderr(text);
      });
    }

    let timer = null;
    const clearTimer = () => {
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    };

    child.on('error', (err) => {
      clearTimer();
      reject(err);
    });

    child.on('close', (code) => {
      clearTimer();
      if (code === 0 || options.allowNonZero) {
        resolve({ stdout, stderr, code });
      } else {
        const error = new Error(`Command failed with code ${code}: ${stderr || stdout}`);
        error.code = code;
        error.stdout = stdout;
        error.stderr = stderr;
        reject(error);
      }
    });

    if (options.timeout) {
      timer = setTimeout(() => {
        timer = null;
        child.kill();
        reject(new Error(`Command timed out after ${options.timeout}ms`));
      }, options.timeout);
    }
  });
}

/**
 * Check availability of system tools
 */
export async function checkSystemTools() {
  const tools = {
    node: { name: 'Node.js', installed: false, version: '' },
    python: { name: 'Python', installed: false, version: '' },
    remotion: { name: 'Remotion (@remotion/renderer)', installed: true, version: '4.0.544 (Listo)' },
    whisper: { name: 'OpenAI Whisper', installed: false, version: '' },
    elevenlabs: { name: 'ElevenLabs', installed: false, keyConfigured: false },
    ytdlp: { name: 'yt-dlp', installed: false, version: '' },
    gallerydl: { name: 'gallery-dl', installed: false, version: '' },
    ffmpeg: { name: 'FFmpeg', installed: false, version: '' },
    earshot: { name: 'Earshot', installed: false, version: '' },
    realSfx: { name: 'Real SFX', installed: false, count: 0 },
  };

  try {
    const res = await runCommand('node', ['-v'], { allowNonZero: true, timeout: 3000 });
    if (res.code === 0) {
      tools.node.installed = true;
      tools.node.version = res.stdout.trim();
    }
  } catch {}

  try {
    const res = await runCommand('python', ['--version'], { allowNonZero: true, timeout: 3000 });
    if (res.code === 0) {
      tools.python.installed = true;
      tools.python.version = res.stdout.trim();
    }
  } catch {}

  try {
    const res = await runCommand('where.exe', ['whisper'], { allowNonZero: true, timeout: 2000 });
    if (res.code === 0 && res.stdout.trim()) {
      tools.whisper.installed = true;
      tools.whisper.version = 'base (CPU optimized)';
    }
  } catch {}

  const elevenKey = process.env.ELEVENLABS_API_KEY;
  tools.elevenlabs.keyConfigured = Boolean(elevenKey && elevenKey.trim().length > 10);
  tools.elevenlabs.installed = true;

  try {
    const res = await runCommand('yt-dlp', ['--version'], { allowNonZero: true, timeout: 3000 });
    if (res.code === 0) {
      tools.ytdlp.installed = true;
      tools.ytdlp.version = res.stdout.trim();
    }
  } catch {}

  try {
    const res = await runCommand('gallery-dl', ['--version'], { allowNonZero: true, timeout: 3000 });
    if (res.code === 0) {
      tools.gallerydl.installed = true;
      tools.gallerydl.version = res.stdout.trim();
    }
  } catch {}

  try {
    const res = await runCommand('ffmpeg', ['-version'], { allowNonZero: true, timeout: 3000 });
    if (res.code === 0) {
      tools.ffmpeg.installed = true;
      const firstLine = res.stdout.split('\n')[0] || '';
      tools.ffmpeg.version = firstLine.replace('ffmpeg version ', '').split(' ')[0];
    }
  } catch {}

  try {
    const res = await runCommand('where.exe', ['earshot'], { allowNonZero: true, timeout: 2000 });
    if (res.code === 0 && res.stdout.trim()) {
      tools.earshot.installed = true;
      tools.earshot.version = 'CLI active';
    }
  } catch {}

  const sfxDir = path.resolve(WORKSPACE_ROOT, '.agents/skills/real-sfx/vendor/node_modules/uisfx/sounds');
  if (fs.existsSync(sfxDir)) {
    tools.realSfx.installed = true;
    tools.realSfx.count = 936;
  }

  return tools;
}

export function saveEnvKey(key, value) {
  let content = '';
  if (fs.existsSync(ENV_PATH)) {
    content = fs.readFileSync(ENV_PATH, 'utf-8');
  }

  const regex = new RegExp(`^${key}=.*$`, 'm');
  if (regex.test(content)) {
    content = content.replace(regex, `${key}=${value}`);
  } else {
    content = content ? `${content}\n${key}=${value}` : `${key}=${value}`;
  }

  fs.writeFileSync(ENV_PATH, content.trim() + '\n', 'utf-8');
  process.env[key] = value;
}
