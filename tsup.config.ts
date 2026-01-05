import { defineConfig } from 'tsup';

export default defineConfig({
    entry: ['src/index.ts'],
    format: ['cjs', 'esm'],
    dts: true,
    minify: true,
    clean: true,
    // Do not exclude marked if you want it bundled for the user
    external: [],
    // Ensure styles and other assets work
    platform: 'browser',
});