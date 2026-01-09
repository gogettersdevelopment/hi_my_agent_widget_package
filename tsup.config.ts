import { defineConfig } from 'tsup';

export default defineConfig({
    entry: ['src/index.ts'],
    format: ['cjs', 'esm'],
    dts: true,
    minify: true,
    clean: true,
    // Keep react and marked external to reduce bundle size if the host uses them
    // but bundle socket.io-client for better "plug-and-play"
    external: ['react', 'marked'],
    injectStyle: true,
    platform: 'browser',
    treeshake: true,
});