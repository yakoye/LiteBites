#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const DOWNLOADS_DIR = 'C:\\Users\\color\\Downloads';
const RECIPES_PATH = path.join(PROJECT_ROOT, 'shared', 'static', 'data', 'recipes.json');
const BOOK_SOURCE_PREFIX = '来源：《轻食瘦身营养餐全书（掌中宝系列）》于雅婷、曹军';

const MINERU_SOURCES = [
  { match: '1-211', pageOffset: 11 },
  { match: '212-414', pageOffset: 213 },
  { match: '414-448', pageOffset: 415 },
];

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

function writeJson(filePath, value) {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function findMineruFile(part) {
  const file = fs
    .readdirSync(DOWNLOADS_DIR)
    .find((name) => name.includes('MinerU_') && name.includes(part) && name.endsWith('.json'));
  if (!file) {
    throw new Error(`找不到 MinerU 文件：${part}`);
  }
  return path.join(DOWNLOADS_DIR, file);
}

function collectBlocks(pageInfo) {
  const blocks = [];

  function collectText(block) {
    const parts = [];
    const walk = (node) => {
      if (node.lines) {
        for (const line of node.lines) {
          for (const span of line.spans || []) {
            if (span.type === 'text' && span.content) {
              parts.push(span.content.trim());
            }
          }
        }
      }
      if (node.blocks) {
        for (const child of node.blocks) {
          walk(child);
        }
      }
    };
    walk(block);
    return parts.filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
  }

  for (const block of pageInfo.preproc_blocks || []) {
    const text = collectText(block);
    if (text) {
      blocks.push({ type: block.type, text });
    }
  }

  return blocks;
}

function normalizeText(value) {
  return String(value || '')
    .replace(/\s+/g, ' ')
    .replace(/\s+([，。；、])/g, '$1')
    .trim();
}

function splitSteps(lines) {
  const joined = lines.map(normalizeText).filter(Boolean).join(' ');
  if (!joined) {
    return [];
  }

  return joined
    .split(/(?=\d+\s*[.．、]\s*)/g)
    .map((step) => normalizeText(step.replace(/^\d+\s*[.．、]\s*/, '')))
    .filter(Boolean);
}

function parseMineruPage(pageInfo, pageNumber) {
  const blocks = collectBlocks(pageInfo);
  const sections = {
    intro: [],
    mainIngredients: [],
    sideIngredients: [],
    steps: [],
    tips: [],
  };

  let title = '';
  let current = 'intro';

  for (const block of blocks) {
    const text = normalizeText(block.text);
    if (!text) {
      continue;
    }

    if (block.type === 'title') {
      if (!title && !['主料', '配料', '辅料', '做法', '小贴士'].includes(text)) {
        title = text;
        current = 'intro';
        continue;
      }
      if (text === '主料') {
        current = 'mainIngredients';
        continue;
      }
      if (text === '配料' || text === '辅料') {
        current = 'sideIngredients';
        continue;
      }
      if (text === '做法') {
        current = 'steps';
        continue;
      }
      if (text === '小贴士') {
        current = 'tips';
        continue;
      }
    }

    sections[current].push(text);
  }

  const mainIngredients = sections.mainIngredients.map(normalizeText).filter(Boolean);
  const sideIngredients = sections.sideIngredients.map(normalizeText).filter(Boolean);
  const steps = splitSteps(sections.steps);
  const tips = sections.tips.map(normalizeText).filter(Boolean);

  return {
    pageNumber,
    title: title || `轻食菜谱 ${pageNumber}`,
    intro: sections.intro.map(normalizeText).filter(Boolean).join('\n'),
    ingredientGroups: {
      main: mainIngredients,
      side: sideIngredients,
    },
    ingredients: [...mainIngredients, ...sideIngredients],
    steps,
    tips,
    source: `${BOOK_SOURCE_PREFIX}（页码 ${pageNumber}）`,
  };
}

function buildMineruPageMap() {
  const pageMap = new Map();

  for (const source of MINERU_SOURCES) {
    const filePath = findMineruFile(source.match);
    const data = readJson(filePath);
    for (let index = 0; index < (data.pdf_info || []).length; index += 1) {
      const pageNumber = String(index + source.pageOffset).padStart(3, '0');
      pageMap.set(pageNumber, parseMineruPage(data.pdf_info[index], pageNumber));
    }
  }

  return pageMap;
}

function main() {
  const pageMap = buildMineruPageMap();
  const recipes = readJson(RECIPES_PATH);
  const missing = [];
  let updated = 0;

  for (const recipe of recipes) {
    const match = String(recipe.image || '').match(/^book-(\d{3})\.jpg$/);
    if (!match) {
      continue;
    }

    const pageNumber = match[1];
    const mineru = pageMap.get(pageNumber);
    if (!mineru) {
      missing.push(pageNumber);
      continue;
    }

    recipe.title = mineru.title;
    recipe.intro = mineru.intro;
    recipe.ingredientGroups = mineru.ingredientGroups;
    recipe.ingredients = mineru.ingredients;
    recipe.steps = mineru.steps.length ? mineru.steps : recipe.steps;
    recipe.tips = mineru.tips;
    recipe.source = mineru.source;
    updated += 1;
  }

  writeJson(RECIPES_PATH, recipes);
  console.log(`synced ${updated} book recipes from MinerU`);
  if (missing.length) {
    console.log(`missing MinerU pages: ${missing.join(', ')}`);
  }
}

main();
