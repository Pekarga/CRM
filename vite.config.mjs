import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

// base './' so the built files load from the packaged app (file://).
// __APP_VERSION__: package.json version, shown in the side menu and in Réglages.
export default defineConfig({ plugins: [react()], define: { __APP_VERSION__: JSON.stringify(version) }, base: './', build: { outDir: 'dist', emptyOutDir: true } });
