import { fileURLToPath } from 'node:url';
import { dirname } from 'node:path';

// Pin the workspace root to this project directory. Without it, Next.js
// guesses the root from lockfiles and can pick a stray package-lock.json
// elsewhere on the machine (e.g. C:\Users\<you>\package-lock.json), which
// breaks build file tracing for app metadata routes like /icon.svg and
// fails the build with "Invariant: no direct app page entry found".
const projectRoot = dirname(fileURLToPath(import.meta.url));

/** @type {import('next').NextConfig} */
const nextConfig = {
  outputFileTracingRoot: projectRoot,
};

export default nextConfig;
