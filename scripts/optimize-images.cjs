#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const {
  PROJECT_ROOT,
  PUBLIC_IMAGES_DIR,
  generateImageEntry,
} = require('./image-utils.cjs');

function readJson(relativePath, fallback) {
  const filePath = path.join(PROJECT_ROOT, relativePath);
  if (!fs.existsSync(filePath)) {
    return fallback;
  }

  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function keyFromPath(imagePath) {
  return path.basename(imagePath).replace(/\.[^.]+$/, '');
}

function humanize(name) {
  return name
    .split('-')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function buildMetadataMap() {
  const metadata = new Map();
  const recipes = readJson(path.join('shared', 'static', 'data', 'recipes.json'), []);
  const articles = readJson(path.join('shared', 'static', 'data', 'articles.json'), []);

  for (const recipe of recipes) {
    const key = keyFromPath(recipe.image);
    metadata.set(key, {
      title: recipe.title,
      alt: `${recipe.title}图片`,
      desc: Array.isArray(recipe.tags) ? recipe.tags.join('，') : '',
    });
  }

  for (const article of articles) {
    const key = keyFromPath(article.coverImage);
    metadata.set(key, {
      title: article.title,
      alt: `${article.title}配图`,
      desc: article.source || '',
    });
  }

  metadata.set('hero-bg', {
    title: 'LiteBites Hero Background',
    alt: '轻食健康餐背景',
    desc: '首页首屏背景图',
  });

  return metadata;
}

async function main() {
  const metadataMap = buildMetadataMap();
  const files = fs
    .readdirSync(PUBLIC_IMAGES_DIR, { withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => entry.name)
    .filter((name) => /\.(jpe?g|png)$/i.test(name));

  for (const file of files) {
    const key = keyFromPath(file);
    const sourcePath = path.join(PUBLIC_IMAGES_DIR, file);
    const metadata = metadataMap.get(key) || {
      title: humanize(key),
      alt: `${humanize(key)}图片`,
      desc: '',
    };

    const result = await generateImageEntry({
      src: sourcePath,
      name: key,
      title: metadata.title,
      alt: metadata.alt,
      desc: metadata.desc,
      archiveOriginal: false,
    });

    console.log(`${result.wasExisting ? 'updated' : 'created'} ${key}`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
