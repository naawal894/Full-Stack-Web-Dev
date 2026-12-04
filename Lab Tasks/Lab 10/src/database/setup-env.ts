import * as fs from 'fs';
import * as path from 'path';

const rootDir = path.resolve(__dirname, '..', '..');
const envPath = path.join(rootDir, '.env');
const examplePath = path.join(rootDir, '.env.example');

if (fs.existsSync(envPath)) {
  console.log('.env already exists.');
} else if (fs.existsSync(examplePath)) {
  fs.copyFileSync(examplePath, envPath);
  console.log('Created .env from .env.example.');
} else {
  console.error('Neither .env nor .env.example was found.');
  process.exit(1);
}
