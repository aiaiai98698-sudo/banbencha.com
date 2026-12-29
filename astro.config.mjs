import { defineConfig } from 'astro/config';

const buildMode = process.env.BUILD_MODE || 'production';
const outDir = process.env.ASTRO_OUT_DIR || (buildMode === 'preview' ? './dist-preview' : './dist');

export default defineConfig({
  site: 'https://banbencha.com',
  output: 'static',
  trailingSlash: 'ignore',
  outDir,
  build: {
    format: 'directory',
    assets: 'assets'
  },
  markdown: {
    shikiConfig: {
      theme: 'github-dark'
    }
  }
});
