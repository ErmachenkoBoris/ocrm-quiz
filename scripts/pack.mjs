// Run from the repository root with a local JSON file outside the public directory.
import { readFile, writeFile } from 'node:fs/promises';
import { randomBytes, pbkdf2Sync, createCipheriv } from 'node:crypto';

const { QUIZ_LOGIN, QUIZ_PASSWORD } = process.env;
if (!QUIZ_LOGIN || !QUIZ_PASSWORD || !process.argv[2]) throw Error('Укажите QUIZ_LOGIN, QUIZ_PASSWORD и путь к JSON');
const content = await readFile(process.argv[2]);
const quiz = JSON.parse(content);
if (!quiz.questions.length || !quiz.questions.every(q=>q.options[q.correct])) throw Error('Проверьте ответы');
const salt = randomBytes(16), iv = randomBytes(12);
const key = pbkdf2Sync(QUIZ_LOGIN.trim().toLowerCase()+'\0'+QUIZ_PASSWORD, salt, 600000, 32, 'sha256');
const cipher = createCipheriv('aes-256-gcm', key, iv);
const payload = Buffer.concat([salt, iv, cipher.update(content), cipher.final(), cipher.getAuthTag()]);
await writeFile('quiz.bin',payload);
