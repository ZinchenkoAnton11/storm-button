// Прячет фото для обложки: node tools/seal-photo.mjs снимок.jpg
// Наружу идёт только шифр cover.bin, ключ остаётся в .private и в личной ссылке
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { webcrypto as c, randomBytes } from 'node:crypto';
const home = new URL('../', import.meta.url), keyFile = new URL('.private/seal.txt', home);
if (!existsSync(keyFile)) writeFileSync(keyFile, randomBytes(32).toString('base64url'));
const jpg = execFileSync('ffmpeg', ['-v', 'error', '-i', process.argv[2], '-vf', "crop='min(iw,ih)':'min(iw,ih)':(iw-ow)/2:(ih-oh)*0.35,scale=736:736", '-map_metadata', '-1', '-q:v', '3', '-f', 'mjpeg', '-'], { maxBuffer: 2e7 });
const iv = randomBytes(12), key = await c.subtle.importKey('raw', Buffer.from(readFileSync(keyFile, 'utf8').trim(), 'base64url'), 'AES-GCM', false, ['encrypt']);
writeFileSync(new URL('cover.bin', home), Buffer.concat([iv, Buffer.from(await c.subtle.encrypt({ name: 'AES-GCM', iv }, key, jpg))]));
