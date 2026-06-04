#!/usr/bin/env node
const childProcess = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const sharp = require('sharp');
const { GENERATED_DIR, MANIFEST_PATH, generateImageEntry } = require('./image-utils.cjs');

const PROJECT_ROOT = path.resolve(__dirname, '..');
const BOOK_DIR =
  process.env.BOOK_DIR || 'C:\\Users\\color\\Downloads\\轻食瘦身营养餐全书（掌中宝系列）';
const TESSERACT_EXE =
  process.env.TESSERACT_EXE || 'C:\\Program Files\\Tesseract-OCR\\tesseract.exe';
const TESSDATA_DIR = process.env.TESSDATA_DIR || path.join(PROJECT_ROOT, 'work', 'tessdata');
const RECIPES_PATH = path.join(PROJECT_ROOT, 'shared', 'static', 'data', 'recipes.json');
const TEMP_DIR = path.join(os.tmpdir(), 'litebites-book-crops');
const BOOK_SOURCE = '来源：《轻食瘦身营养餐全书（掌中宝系列）》于雅婷、曹军';

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

function writeJson(filePath, value) {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function cleanLine(line) {
  return line
    .replace(/[|｜]/g, '')
    .replace(/[“”]/g, '')
    .replace(/[，,]\s*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function normalizeText(text) {
  return text
    .replace(/\r/g, '\n')
    .replace(/[董蓄昔革蓝划团]/g, (char) => {
      const map = { 董: '薯', 蓄: '薯', 昔: '薯', 革: '薯', 蓝: '薯', 划: '薯', 团: '薯' };
      return map[char] || char;
    })
    .replace(/莒养/g, '营养')
    .replace(/膝制/g, '腌制')
    .replace(/去胆/g, '去腥')
    .replace(/煮兆/g, '洗净');
}

function hasChinese(value) {
  return /[\u4e00-\u9fff]/.test(value);
}

function parseTitle(lines, index) {
  const blocked = /(本品|主料|配料|做法|小贴士|分钟|轻食|瘦身|营养|第.+章|适量|毫升|食用油|胡椒粉|味精|盐|克$|^\d)/;
  const title = lines.find((line) => {
    const compact = line.replace(/\s/g, '');
    return hasChinese(compact) && compact.length >= 2 && compact.length <= 12 && !blocked.test(compact);
  });
  return title ? title.replace(/\s/g, '') : `轻食菜谱${String(index + 1).padStart(3, '0')}`;
}

function parseIngredients(lines) {
  const ingredients = [];
  const ingredientPattern = /(\d+\s*(克|毫升|个|只|根|片|勺|匙|粒|朵|块)|适量|少许|半个|半根|一小勺)/;
  const blocked = /(做法|小贴士|本品|来源|轻食|瘦身|营养|第.+章)/;

  for (const line of lines) {
    if (ingredients.length >= 8) {
      break;
    }
    if (!hasChinese(line) || blocked.test(line)) {
      continue;
    }
    if (ingredientPattern.test(line)) {
      ingredients.push(line.replace(/^(主料|配料)\s*/, ''));
    }
  }

  return ingredients.length
    ? ingredients
    : ['主食材 1份', '时令蔬菜 适量', '盐 少许', '白胡椒 少许'];
}

function parseSteps(lines, title) {
  const start = lines.findIndex((line) => /做法/.test(line));
  const end = lines.findIndex((line, idx) => idx > start && /小贴士|轻食瘦身|营养餐全书/.test(line));
  const body = lines.slice(start >= 0 ? start + 1 : 0, end >= 0 ? end : lines.length);
  const steps = [];

  for (const line of body) {
    if (!hasChinese(line) || /(主料|配料|本品|克$|毫升$|适量$|少许$)/.test(line)) {
      continue;
    }

    const normalized = line.replace(/^[\d５S]\s*[.．、]?\s*/, '');
    if (/^[一二三四五六七八九十]\s*[.．、]/.test(line) || /^[\d５S]\s*[.．、]/.test(line)) {
      steps.push(normalized);
    } else if (steps.length > 0 && steps[steps.length - 1].length < 45) {
      steps[steps.length - 1] = `${steps[steps.length - 1]}${normalized}`;
    }
  }

  const cleaned = steps
    .map((step) => cleanLine(step))
    .filter((step) => step.length >= 6 && !/(主料|配料|小贴士)/.test(step))
    .slice(0, 5);

  if (cleaned.length >= 2) {
    return cleaned;
  }

  return [
    '将食材清洗干净，按入口大小切好备用',
    '主食材先焯水、蒸熟或少油煎熟，减少额外油脂',
    '加入蔬菜快速翻匀或焖煮至断生',
    '用盐、白胡椒、生抽或陈醋轻调味',
    `${title}适合作为中式轻食餐的一道清爽搭配`,
  ];
}

function classify(title, ingredients) {
  const allText = `${title} ${ingredients.join(' ')}`;
  if (/汁|饮|茶|豆浆|粥|羹/.test(allText)) {
    return 'breakfast';
  }
  if (/凉拌|拌|沙拉|春笋|木耳|黄瓜|果/.test(allText)) {
    return 'snack';
  }
  if (/汤|羹|鱼|虾|鸡|牛|肉/.test(allText)) {
    return 'dinner';
  }
  return 'lunch';
}

function buildTags(title, ingredients) {
  const allText = `${title} ${ingredients.join(' ')}`;
  const candidates = [
    ['鸡', '鸡肉'],
    ['牛', '牛肉'],
    ['鱼', '鱼肉'],
    ['虾', '虾仁'],
    ['海参', '海参'],
    ['木耳', '木耳'],
    ['西蓝花', '西蓝花'],
    ['番茄|西红柿', '番茄'],
    ['红薯', '红薯'],
    ['春笋|笋', '春笋'],
    ['汤', '汤'],
    ['凉拌|拌', '凉拌'],
    ['沙拉', '沙拉'],
  ];
  const tags = [];
  for (const [pattern, label] of candidates) {
    if (new RegExp(pattern).test(allText) && !tags.includes(label)) {
      tags.push(label);
    }
  }
  tags.push('中式');
  return tags.slice(0, 4);
}

const BOOK_INTRO_PAGES = new Set([
  '003',
  '012',
  '013',
  '015',
  '016',
  '017',
  '018',
  '019',
  '133',
  '134',
  '135',
  '247',
  '248',
  '249',
  '250',
  '251',
  '359',
  '360',
  '361',
  '362',
  '363',
  '401',
  '402',
  '403',
  '404',
  '405',
]);

function isBookIntroPage(pageNumber) {
  return BOOK_INTRO_PAGES.has(pageNumber);
}

function getIntroPageTitle(pageNumber) {
  const chapter = getBookChapter(pageNumber);
  if (chapter) {
    return `${chapter}章节介绍`;
  }
  return '轻食瘦身营养餐章节介绍';
}

function getBookChapter(pageNumber) {
  const page = Number.parseInt(pageNumber, 10);
  if (page >= 401) {
    return '蔬果汁';
  }
  if (page >= 359) {
    return '沙拉';
  }
  if (page >= 247) {
    return '美容汤';
  }
  if (page >= 133) {
    return '养颜羹';
  }
  if (page >= 15) {
    return '瘦身菜';
  }
  return null;
}

function estimateNutrition(category, tags) {
  const highProtein = tags.some((tag) => /鸡肉|牛肉|鱼肉|虾仁|海参/.test(tag));
  if (category === 'snack') {
    return {
      calories: highProtein ? 180 : 120,
      nutrition: { protein: highProtein ? 18 : 5, carbs: 14, fat: 5 },
    };
  }
  if (category === 'breakfast') {
    return { calories: 220, nutrition: { protein: highProtein ? 20 : 8, carbs: 32, fat: 6 } };
  }
  return {
    calories: highProtein ? 300 : 220,
    nutrition: { protein: highProtein ? 30 : 10, carbs: highProtein ? 18 : 28, fat: 9 },
  };
}

function estimateCookTime(lines, category) {
  const joined = lines.join(' ');
  const match = joined.match(/(\d{1,3})\s*分钟/);
  if (match) {
    return `${match[1]}分钟`;
  }
  return category === 'snack' ? '10分钟' : '20分钟';
}

function ocr(imagePath) {
  const result = childProcess.spawnSync(
    TESSERACT_EXE,
    [imagePath, 'stdout', '-l', 'chi_sim', '--tessdata-dir', TESSDATA_DIR, '--psm', '11'],
    { encoding: 'utf8', maxBuffer: 1024 * 1024 * 4 },
  );
  if (result.status !== 0) {
    throw new Error(result.stderr || `OCR failed for ${imagePath}`);
  }
  return normalizeText(result.stdout);
}

async function cropDishPhoto(sourcePath, outputPath) {
  const metadata = await sharp(sourcePath).metadata();
  const candidates = [
    { left: 0.08, top: 0.07, width: 0.84, height: 0.39 },
    { left: 0.08, top: 0.55, width: 0.84, height: 0.38 },
  ];

  let best = candidates[0];
  let bestScore = -Infinity;

  for (const candidate of candidates) {
    const area = {
      left: Math.round(metadata.width * candidate.left),
      top: Math.round(metadata.height * candidate.top),
      width: Math.round(metadata.width * candidate.width),
      height: Math.round(metadata.height * candidate.height),
    };
    const buffer = await sharp(sourcePath).extract(area).resize(80, 80, { fit: 'cover' }).raw().toBuffer();
    let score = 0;
    for (let i = 0; i < buffer.length; i += 3) {
      const r = buffer[i];
      const g = buffer[i + 1];
      const b = buffer[i + 2];
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      const avg = (r + g + b) / 3;
      score += (max - min) * (1 - Math.max(0, avg - 230) / 25);
    }
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }

  const crop = {
    left: Math.round(metadata.width * best.left),
    top: Math.round(metadata.height * best.top),
    width: Math.round(metadata.width * best.width),
    height: Math.round(metadata.height * best.height),
  };

  await sharp(sourcePath)
    .extract(crop)
    .resize(1200, 760, { fit: 'cover' })
    .jpeg({ quality: 84 })
    .toFile(outputPath);
}

function cleanupOldBookAssets() {
  fs.mkdirSync(GENERATED_DIR, { recursive: true });
  for (const file of fs.readdirSync(GENERATED_DIR)) {
    if (/^book-.*\.webp$/i.test(file)) {
      fs.unlinkSync(path.join(GENERATED_DIR, file));
    }
  }

  if (fs.existsSync(MANIFEST_PATH)) {
    const manifest = readJson(MANIFEST_PATH);
    for (const key of Object.keys(manifest)) {
      if (key.startsWith('book-')) {
        delete manifest[key];
      }
    }
    writeJson(MANIFEST_PATH, manifest);
  }
}

async function main() {
  if (!fs.existsSync(BOOK_DIR)) {
    throw new Error(`找不到书籍图片目录：${BOOK_DIR}`);
  }
  if (!fs.existsSync(path.join(TESSDATA_DIR, 'chi_sim.traineddata'))) {
    throw new Error(`缺少简体中文 OCR 语言包：${path.join(TESSDATA_DIR, 'chi_sim.traineddata')}`);
  }

  fs.mkdirSync(TEMP_DIR, { recursive: true });
  cleanupOldBookAssets();

  const files = fs
    .readdirSync(BOOK_DIR)
    .filter((file) => /^\d+\.(jpe?g|png|webp)$/i.test(file))
    .sort((left, right) => Number.parseInt(left, 10) - Number.parseInt(right, 10));

  const currentRecipes = readJson(RECIPES_PATH).filter(
    (recipe) => !String(recipe.source || '').includes('《轻食瘦身营养餐全书'),
  );
  const maxId = currentRecipes.reduce((max, recipe) => {
    const match = String(recipe.id || '').match(/^r(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);

  const imported = [];
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const sourcePath = path.join(BOOK_DIR, file);
    const pageNumber = path.parse(file).name.padStart(3, '0');
    const imageKey = `book-${pageNumber}`;
    const cropPath = path.join(TEMP_DIR, `${imageKey}.jpg`);

    if (isBookIntroPage(pageNumber)) {
      const introTitle = getIntroPageTitle(pageNumber);
      await cropDishPhoto(sourcePath, cropPath);
      await generateImageEntry({
        src: cropPath,
        name: imageKey,
        title: introTitle,
        alt: `${introTitle}配图`,
        desc: `《轻食瘦身营养餐全书（掌中宝系列）》第 ${pageNumber} 页章节介绍图片裁切`,
        archiveOriginal: false,
      });

      if ((index + 1) % 25 === 0 || index === files.length - 1) {
        console.log(`imported ${index + 1}/${files.length}`);
      }
      continue;
    }

    const text = ocr(sourcePath);
    const lines = text
      .split('\n')
      .map(cleanLine)
      .filter(Boolean);
    const title = parseTitle(lines, index);
    const ingredients = parseIngredients(lines);
    const steps = parseSteps(lines, title);
    const category = classify(title, ingredients);
    const chapter = getBookChapter(pageNumber);
    const tags = buildTags(title, ingredients);
    if (chapter && !tags.includes(chapter)) {
      tags.unshift(chapter);
    }
    const { calories, nutrition } = estimateNutrition(category, tags);

    await cropDishPhoto(sourcePath, cropPath);
    await generateImageEntry({
      src: cropPath,
      name: imageKey,
      title,
      alt: `${title}成品图`,
      desc: `《轻食瘦身营养餐全书（掌中宝系列）》第 ${index + 1} 张本地图片裁切`,
      archiveOriginal: false,
    });

    imported.push({
      id: `r${maxId + index + 1}`,
      title,
      category,
      ...(chapter ? { chapter } : {}),
      tags,
      image: `${imageKey}.jpg`,
      imageRatio: 'square',
      calories,
      nutrition,
      cookTime: estimateCookTime(lines, category),
      ingredients,
      steps,
      source: `${BOOK_SOURCE}（页码 ${pageNumber}）`,
    });

    if ((index + 1) % 25 === 0 || index === files.length - 1) {
      console.log(`imported ${index + 1}/${files.length}`);
    }
  }

  writeJson(RECIPES_PATH, [...currentRecipes, ...imported]);
  fs.rmSync(TEMP_DIR, { recursive: true, force: true });
  console.log(`done: imported ${imported.length} book recipes`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
