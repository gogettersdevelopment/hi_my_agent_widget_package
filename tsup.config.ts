import { defineConfig } from 'tsup';

export default defineConfig({
    entry: ['src/index.ts'],
    format: ['cjs', 'esm'],
    dts: true,
    minify: true,
    clean: true,
    external: ['react', 'marked'], // React is provided by the host app
    injectStyle: true,
    platform: 'browser',
});