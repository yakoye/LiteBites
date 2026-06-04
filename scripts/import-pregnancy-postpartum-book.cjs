#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');
const sharp = require('sharp');

const repoRoot = path.resolve(__dirname, '..');
const bookDir = 'C:\\Users\\color\\Downloads\\怀孕坐月子哺乳期营养餐全书 (掌中宝系列)';
const publicImagesDir = path.join(repoRoot, 'client', 'public', 'images');
const recipesPath = path.join(repoRoot, 'shared', 'static', 'data', 'recipes.json');
const articlesPath = path.join(repoRoot, 'shared', 'static', 'data', 'articles.json');
const bookSource = '《怀孕坐月子哺乳期营养餐全书（掌中宝系列）》';
const manualRecipeImageCrops = {
  46: { left: 70, top: 930, width: 1260, height: 870 },
  53: { left: 120, top: 1050, width: 1220, height: 850 },
  57: { left: 120, top: 1050, width: 1220, height: 850 },
  60: { left: 120, top: 1050, width: 1220, height: 850 },
  73: { left: 120, top: 1050, width: 1220, height: 850 },
  79: { left: 120, top: 1050, width: 1220, height: 850 },
  80: { left: 120, top: 1050, width: 1220, height: 850 },
  87: { left: 120, top: 1050, width: 1220, height: 850 },
  95: { left: 120, top: 1050, width: 1220, height: 850 },
  119: { left: 0, top: 80, width: 1391, height: 760 },
  223: { left: 120, top: 1050, width: 1220, height: 850 },
  249: { left: 120, top: 1050, width: 1220, height: 850 },
  250: { left: 120, top: 1050, width: 1220, height: 850 },
  260: { left: 120, top: 1050, width: 1220, height: 820 },
  310: { left: 110, top: 120, width: 1090, height: 790 },
  316: { left: 120, top: 1050, width: 1220, height: 850 },
  353: { left: 120, top: 1050, width: 1220, height: 850 },
  365: { left: 120, top: 1050, width: 1220, height: 850 },
  424: { left: 105, top: 1030, width: 1180, height: 820 },
};

const mineruConfigs = [
  {
    match: '_1_200__',
    start: 1,
    end: 207,
  },
  {
    match: '_201_400__',
    start: 208,
    end: 407,
  },
  {
    match: '_401_441__',
    start: 408,
    end: 448,
  },
];

function readJson(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  return JSON.parse(fs.readFileSync(filePath, 'utf8').replace(/^\uFEFF/, ''));
}

function writeJson(filePath, value) {
  fs.writeFileSync(filePath, `${JSON.stringify(value, null, 2)}\n`, 'utf8');
}

function uniq(items) {
  return [...new Set(items.filter(Boolean))];
}

function normalizeSpaces(text) {
  return String(text || '')
    .replace(/\s+/g, ' ')
    .replace(/([0-9])\s+(克|毫升|分钟|个|只|片|段|根|条|匙|勺)/g, '$1$2')
    .replace(/~|～/g, '～')
    .trim();
}

function hasChinese(text) {
  return /[\u4e00-\u9fa5]/.test(text);
}

function splitContent(content) {
  return String(content || '')
    .split(/\n+/)
    .map(normalizeSpaces)
    .filter(Boolean);
}

function collectContent(pageInfo) {
  const out = [];
  const walk = (node) => {
    if (!node) return;
    if (Array.isArray(node)) {
      node.forEach(walk);
      return;
    }
    if (typeof node !== 'object') return;
    if (typeof node.content === 'string' && node.content !== '[Unreadable]') {
      out.push(...splitContent(node.content));
    }
    for (const value of Object.values(node)) {
      walk(value);
    }
  };

  walk(pageInfo.preproc_blocks || []);

  const cleaned = [];
  for (const line of out) {
    if (!hasChinese(line)) continue;
    if (/^\d{1,3}$/.test(line)) continue;
    if (line.includes('怀孕坐月子哺乳期营养餐全书')) continue;
    cleaned.push(line);
  }

  return uniq(cleaned);
}

function getImageNumbersForRange(start, end) {
  return fs
    .readdirSync(bookDir)
    .map((name) => {
      const match = name.match(/^Pregnancy_Postpartum_(\d{3})\.(jpe?g|png)$/i);
      return match ? Number(match[1]) : null;
    })
    .filter((num) => num !== null && num >= start && num <= end)
    .sort((left, right) => left - right);
}

function getPeriod(imageNumber) {
  if (imageNumber >= 20 && imageNumber < 102) {
    return { top: 'pregnancy', label: '孕早期', tag: '孕早期（1~12周）' };
  }
  if (imageNumber >= 102 && imageNumber < 178) {
    return { top: 'pregnancy', label: '孕中期', tag: '孕中期（13~27周）' };
  }
  if (imageNumber >= 178 && imageNumber < 242) {
    return { top: 'pregnancy', label: '孕晚期', tag: '孕晚期（28~40周）' };
  }
  if (imageNumber >= 242 && imageNumber < 372) {
    return { top: 'postpartum', label: '月子期', tag: '月子期（产后42天）' };
  }
  if (imageNumber >= 372) {
    return { top: 'postpartum', label: '哺乳期', tag: '哺乳期（产后1年左右）' };
  }
  return { top: 'pregnancy', label: '孕产营养', tag: '孕产营养' };
}

function getImageSource(imageNumber) {
  const base = `Pregnancy_Postpartum_${String(imageNumber).padStart(3, '0')}`;
  for (const ext of ['.jpg', '.jpeg', '.png']) {
    const sourcePath = path.join(bookDir, `${base}${ext}`);
    if (fs.existsSync(sourcePath)) {
      return sourcePath;
    }
  }
  return null;
}

function copyImage(imageNumber) {
  const sourcePath = getImageSource(imageNumber);
  if (!sourcePath) return null;
  const ext = path.extname(sourcePath).toLowerCase() || '.jpg';
  const fileName = `pregnancy-postpartum-${String(imageNumber).padStart(3, '0')}${ext}`;
  const targetPath = path.join(publicImagesDir, fileName);
  if (!fs.existsSync(targetPath)) {
    fs.copyFileSync(sourcePath, targetPath);
  }
  return fileName;
}

async function copyRecipeImage(imageNumber) {
  const sourcePath = getImageSource(imageNumber);
  if (!sourcePath) return null;
  const fileName = `pregnancy-postpartum-food-${String(imageNumber).padStart(3, '0')}.jpg`;
  const targetPath = path.join(publicImagesDir, fileName);
  const manualCrop = manualRecipeImageCrops[imageNumber];
  let crop = manualCrop || (await detectRecipeImageCrop(sourcePath));
  crop = manualCrop ? await normalizeCrop(sourcePath, crop) : await improveBadRecipeCrop(sourcePath, crop);

  await sharp(sourcePath)
    .extract(crop)
    .resize({ width: 960, height: 720, fit: 'cover' })
    .jpeg({ quality: 88 })
    .toFile(targetPath);
  return fileName;
}

async function measureCropQuality(sourcePath, crop) {
  const safeCrop = await normalizeCrop(sourcePath, crop);
  const { data, info } = await sharp(sourcePath)
    .extract(safeCrop)
    .resize(120, 90, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  let peach = 0;
  let background = 0;
  let white = 0;
  let color = 0;
  let textColor = 0;
  let saturation = 0;

  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const offset = (y * info.width + x) * 3;
      const red = data[offset];
      const green = data[offset + 1];
      const blue = data[offset + 2];
      const max = Math.max(red, green, blue);
      const min = Math.min(red, green, blue);
      const luma = (red + green + blue) / 3;
      const sat = max - min;

      if (red > 220 && green > 170 && green < 225 && blue > 130 && blue < 210 && red - green > 5) peach += 1;
      if (luma > 205 && sat < 48) background += 1;
      if (luma > 238 && sat < 24) white += 1;
      if (sat > 38 && luma < 246) color += 1;
      if (
        (red > 145 && green < 130 && blue < 130 && red - green > 18) ||
        (red > 165 && green > 65 && green < 180 && blue < 130 && red - green > 25) ||
        (green > 135 && red < 130 && blue < 140 && green - red > 30)
      ) {
        textColor += 1;
      }
      saturation += sat;
    }
  }

  const total = info.width * info.height;
  const quality = {
    peach: peach / total,
    background: background / total,
    white: white / total,
    color: color / total,
    textColor: textColor / total,
    saturation: saturation / total,
  };
  quality.bad =
    quality.peach > 0.68 ||
    quality.color < 0.09 ||
    quality.saturation < 9 ||
    (quality.background > 0.68 && quality.textColor > 0.11) ||
    (quality.white > 0.78 && quality.color < 0.13);
  quality.score =
    quality.color * 2 +
    Math.min(quality.saturation / 45, 1) -
    quality.textColor * 3 -
    quality.peach * 2 -
    Math.max(0, quality.white - 0.72) * 3;

  return quality;
}

async function normalizeCrop(sourcePath, crop) {
  const metadata = await sharp(sourcePath).metadata();
  const normalized = { ...crop };
  normalized.left = Math.max(0, Math.min(Math.round(normalized.left), metadata.width - 2));
  normalized.top = Math.max(0, Math.min(Math.round(normalized.top), metadata.height - 2));
  normalized.width = Math.max(20, Math.min(Math.round(normalized.width), metadata.width - normalized.left));
  normalized.height = Math.max(20, Math.min(Math.round(normalized.height), metadata.height - normalized.top));
  return normalized;
}

async function improveBadRecipeCrop(sourcePath, crop) {
  const currentQuality = await measureCropQuality(sourcePath, crop);
  if (!currentQuality.bad) {
    return normalizeCrop(sourcePath, crop);
  }

  const metadata = await sharp(sourcePath).metadata();
  const candidates = [
    { left: 0, top: 0, width: metadata.width, height: Math.min(900, metadata.height) },
    { left: 0, top: 80, width: metadata.width, height: Math.min(760, metadata.height - 80) },
    { left: 70, top: 930, width: 1260, height: Math.min(970, metadata.height - 930, 1900 - 930) },
    { left: 120, top: 1050, width: 1220, height: Math.min(850, metadata.height - 1050, 1900 - 1050) },
  ];

  let best = { crop: await normalizeCrop(sourcePath, crop), quality: currentQuality };
  for (const candidate of candidates) {
    const normalized = await normalizeCrop(sourcePath, candidate);
    const quality = await measureCropQuality(sourcePath, normalized);
    if (quality.score > best.quality.score) {
      best = { crop: normalized, quality };
    }
  }

  return best.crop;
}

async function detectRecipeImageCrop(sourcePath) {
  const metadata = await sharp(sourcePath).metadata();
  const analysisWidth = 360;
  const analysisHeight = Math.round((metadata.height * analysisWidth) / metadata.width);
  const { data, info } = await sharp(sourcePath)
    .resize(analysisWidth, analysisHeight, { fit: 'fill' })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const photoPixels = new Uint8Array(info.width * info.height);

  for (let y = 0; y < info.height; y += 1) {
    for (let x = 0; x < info.width; x += 1) {
      const offset = (y * info.width + x) * 3;
      const red = data[offset];
      const green = data[offset + 1];
      const blue = data[offset + 2];
      const max = Math.max(red, green, blue);
      const min = Math.min(red, green, blue);
      const luma = (red + green + blue) / 3;
      const saturation = max - min;
      let edge = 0;

      if (x > 0) {
        const leftOffset = offset - 3;
        edge += Math.abs(luma - (data[leftOffset] + data[leftOffset + 1] + data[leftOffset + 2]) / 3);
      }
      if (y > 0) {
        const topOffset = ((y - 1) * info.width + x) * 3;
        edge += Math.abs(luma - (data[topOffset] + data[topOffset + 1] + data[topOffset + 2]) / 3);
      }

      const isWhitePaper = luma > 238 && saturation < 26;
      const isPastelBackground = luma > 205 && saturation < 48;
      const isBlackText = luma < 90 && saturation < 35;
      const isOrangeText = red > 165 && green > 65 && green < 180 && blue < 120 && red - green > 25;
      const isGreenText = green > 135 && red < 120 && blue < 130 && green - red > 35;
      const looksLikePhoto =
        !isWhitePaper &&
        !isPastelBackground &&
        ((saturation > 38 && luma < 246) ||
          (edge > 36 && luma < 235 && !isBlackText && !isOrangeText && !isGreenText));

      photoPixels[y * info.width + x] = looksLikePhoto ? 1 : 0;
    }
  }

  const rowDensity = (y, left = 0, right = info.width - 1) => {
    let sum = 0;
    for (let x = left; x <= right; x += 1) {
      sum += photoPixels[y * info.width + x];
    }
    return sum / (right - left + 1);
  };

  const scaledY = (value) => Math.round((value * info.height) / metadata.height);
  const candidates = [
    { name: 'top', y0: 0, y1: scaledY(900) },
    { name: 'middle', y0: scaledY(520), y1: scaledY(1450) },
    { name: 'bottom', y0: scaledY(850), y1: scaledY(1900) },
  ].map((candidate) => {
    let sum = 0;
    let count = 0;
    for (let y = candidate.y0; y < Math.min(info.height, candidate.y1); y += 2) {
      sum += rowDensity(y);
      count += 1;
    }
    return { ...candidate, score: count > 0 ? sum / count : 0 };
  });

  candidates.sort((left, right) => right.score - left.score);
  let candidate = candidates[0];
  if (candidate.name === 'middle') {
    const bestOuter = candidates.filter((item) => item.name !== 'middle').sort((left, right) => right.score - left.score)[0];
    if (candidate.score < bestOuter.score * 1.25) {
      candidate = bestOuter;
    }
  }

  const yMin = Math.max(0, candidate.y0);
  const yMax = Math.min(info.height - 1, candidate.y1);
  const rows = [];
  for (let y = yMin; y <= yMax; y += 1) {
    rows[y] = rowDensity(y);
  }

  const smoothRows = [];
  for (let y = yMin; y <= yMax; y += 1) {
    let sum = 0;
    let count = 0;
    for (let yy = Math.max(yMin, y - 8); yy <= Math.min(yMax, y + 8); yy += 1) {
      sum += rows[yy];
      count += 1;
    }
    smoothRows[y] = sum / count;
  }

  const threshold = Math.max(0.025, candidate.score * 0.55);
  const segments = [];
  let start = -1;
  let sum = 0;
  for (let y = yMin; y <= yMax + 1; y += 1) {
    if (y <= yMax && smoothRows[y] > threshold) {
      if (start < 0) {
        start = y;
        sum = 0;
      }
      sum += smoothRows[y];
    } else if (start >= 0) {
      const end = y - 1;
      const height = end - start + 1;
      if (height > info.height * 0.07) {
        segments.push({ start, end, height, score: sum * Math.sqrt(height) });
      }
      start = -1;
    }
  }

  segments.sort((left, right) => right.score - left.score);
  let segment = segments[0] || { start: yMin, end: yMax };
  if (candidate.name === 'top') {
    const upperSegment = segments.filter((item) => item.start < scaledY(520)).sort((left, right) => right.score - left.score)[0];
    if (upperSegment) segment = upperSegment;
  }
  if (candidate.name === 'bottom') {
    const lowerSegment = segments.filter((item) => item.end > scaledY(1200)).sort((left, right) => right.score - left.score)[0];
    if (lowerSegment) segment = lowerSegment;
  }

  while (segment.start < segment.end && rows[segment.start] < threshold * 0.55) segment.start += 1;
  while (segment.end > segment.start && rows[segment.end] < threshold * 0.55) segment.end -= 1;

  const columns = [];
  for (let x = 0; x < info.width; x += 1) {
    let columnSum = 0;
    for (let y = segment.start; y <= segment.end; y += 1) {
      columnSum += photoPixels[y * info.width + x];
    }
    columns[x] = columnSum / (segment.end - segment.start + 1);
  }

  const smoothColumns = columns.map((_, x) => {
    let columnSum = 0;
    let count = 0;
    for (let xx = Math.max(0, x - 6); xx <= Math.min(info.width - 1, x + 6); xx += 1) {
      columnSum += columns[xx];
      count += 1;
    }
    return columnSum / count;
  });

  const averageColumn = smoothColumns.reduce((total, value) => total + value, 0) / smoothColumns.length;
  const columnThreshold = Math.max(0.018, averageColumn * 0.42);
  let left = 0;
  let right = info.width - 1;
  while (left < right && smoothColumns[left] < columnThreshold) left += 1;
  while (right > left && smoothColumns[right] < columnThreshold) right -= 1;
  if (right - left < info.width * 0.42) {
    left = Math.round(info.width * 0.07);
    right = Math.round(info.width * 0.93);
  }

  const xPadding = Math.round((right - left) * 0.025);
  const yPadding = Math.round((segment.end - segment.start) * 0.018);
  left = Math.max(0, left - xPadding);
  right = Math.min(info.width - 1, right + xPadding);
  segment.start = Math.max(0, segment.start - yPadding);
  segment.end = Math.min(scaledY(1900), segment.end + yPadding);

  const scaleX = metadata.width / info.width;
  const scaleY = metadata.height / info.height;
  const crop = {
    left: Math.round(left * scaleX),
    top: Math.round(segment.start * scaleY),
    width: Math.round((right - left + 1) * scaleX),
    height: Math.round((segment.end - segment.start + 1) * scaleY),
  };

  crop.left = Math.max(0, Math.min(crop.left, metadata.width - 2));
  crop.top = Math.max(0, Math.min(crop.top, metadata.height - 2));
  crop.width = Math.max(20, Math.min(crop.width, metadata.width - crop.left));
  crop.height = Math.max(20, Math.min(crop.height, metadata.height - crop.top));
  return crop;
}

function isRecipePage(lines) {
  return lines.includes('主料') && lines.includes('做法');
}

function canImportAsRecipe(imageNumber, lines) {
  if (imageNumber < 20) return false;
  if (/阅读导航|食谱名称|食材清单|页码/.test(lines.join(' '))) return false;
  return isRecipePage(lines);
}

function sectionIndex(lines, label) {
  return lines.findIndex((line) => line === label || line.startsWith(`${label} `));
}

function cleanRecipeLine(line) {
  return normalizeSpaces(line)
    .replace(/^(\d+)[\.、]\s*/, '$1. ')
    .replace(/^9\.\s*/, '2. ')
    .replace(/^5\.\s*/, '3. ');
}

function parseRecipe(lines, imageNumber, imageFile) {
  const mainIndex = sectionIndex(lines, '主料');
  const sideIndex = sectionIndex(lines, '配料');
  const methodIndex = sectionIndex(lines, '做法');
  const tipsIndex = sectionIndex(lines, '小贴士');
  if (mainIndex < 1 || methodIndex < 0) return null;

  const title = lines[0];
  const metaLines = lines.slice(1, mainIndex);
  const cookTime = metaLines.find((line) => /\d+\s*分钟/.test(line))?.replace(/\s+/g, '') || '20分钟';
  const intro = metaLines.filter((line) => !/\d+\s*分钟/.test(line)).join(' ');
  const mainEnd = sideIndex > mainIndex ? sideIndex : methodIndex;
  const sideEnd = methodIndex;
  const main = lines.slice(mainIndex + 1, mainEnd).map(cleanRecipeLine).filter(Boolean);
  const side = sideIndex > 0 ? lines.slice(sideIndex + 1, sideEnd).map(cleanRecipeLine).filter(Boolean) : [];
  const stepsEnd = tipsIndex > methodIndex ? tipsIndex : lines.length;
  const steps = lines
    .slice(methodIndex + 1, stepsEnd)
    .map(cleanRecipeLine)
    .filter((line) => /^\d+[\.、]/.test(line) || line.length > 8)
    .map((line) => line.replace(/^\d+[\.、]\s*/, ''));
  const tips = tipsIndex > 0 ? lines.slice(tipsIndex + 1).map(cleanRecipeLine).filter(Boolean) : [];
  const period = getPeriod(imageNumber);
  const ingredients = [...main, ...side];
  const tags = uniq([
    '孕产营养餐',
    period.top === 'pregnancy' ? '孕期' : '产后',
    period.tag,
    ...metaLines.filter((line) => !/\d+\s*分钟/.test(line) && line.length <= 8),
    `图片编号 ${String(imageNumber).padStart(3, '0')}`,
  ]);

  return {
    id: `preg-post-${String(imageNumber).padStart(3, '0')}`,
    title,
    category: period.top,
    chapter: period.label,
    intro,
    tags,
    image: imageFile || 'science-nutrition.jpg',
    imageRatio: 'square',
    calories: estimateCalories(title, ingredients),
    nutrition: estimateNutrition(title, ingredients),
    cookTime,
    ingredientGroups: { main, side },
    ingredients,
    steps: steps.length > 0 ? steps : ['按书中食材清单处理原料，按页面做法顺序完成烹调。'],
    tips,
    source: `来源：${bookSource}（图片编号 ${String(imageNumber).padStart(3, '0')}）`,
  };
}

function estimateCalories(title, ingredients) {
  const text = `${title} ${ingredients.join(' ')}`;
  if (/五花肉|扣肉|红烧肉|猪蹄|肘|排骨|牛腩|鸭|鹅/.test(text)) return 380;
  if (/鸡|鱼|虾|牛肉|瘦肉|豆腐|蛋/.test(text)) return 260;
  if (/汤|羹|粥/.test(text)) return 160;
  if (/蔬|菜|瓜|菇|笋/.test(text)) return 140;
  return 220;
}

function estimateNutrition(title, ingredients) {
  const text = `${title} ${ingredients.join(' ')}`;
  if (/五花肉|扣肉|红烧肉|猪蹄|肘|排骨|鸭|鹅/.test(text)) {
    return { protein: 22, carbs: 12, fat: 24 };
  }
  if (/鸡|鱼|虾|牛肉|瘦肉|豆腐|蛋/.test(text)) {
    return { protein: 24, carbs: 10, fat: 12 };
  }
  if (/汤|羹|粥/.test(text)) {
    return { protein: 12, carbs: 14, fat: 6 };
  }
  return { protein: 8, carbs: 18, fat: 6 };
}

function parseArticle(lines, imageNumber, imageFile) {
  const useful = lines.filter((line) => !/^Part\s*\d+/i.test(line));
  if (useful.join('').length < 80) return null;
  const period = getPeriod(imageNumber);
  const title = getArticleTitle(useful, imageNumber, period);
  const firstTitleIndex = useful.findIndex((line) => line === title || title.includes(line));
  const contentLines = useful.slice(firstTitleIndex >= 0 && firstTitleIndex < 2 ? firstTitleIndex + 1 : 0);
  const content = contentLines
    .filter((line) => line !== title)
    .map((line) => {
      if (/^(误区|正解|营养建议|月子小贴士|孕早期|孕中期|孕晚期|产后|哺乳|维生素|蛋白质|脂肪|碳水|牛磺酸)/.test(line)) {
        return `**${line}**`;
      }
      return line;
    })
    .join('\n\n');

  if (content.length < 60) return null;

  return {
    id: `science-preg-post-${String(imageNumber).padStart(3, '0')}`,
    title,
    coverImage: `/images/${imageFile || 'science-nutrition.jpg'}`,
    content,
    source: `来源：${bookSource}（图片编号 ${String(imageNumber).padStart(3, '0')}）`,
  };
}

function getArticleTitle(lines, imageNumber, period) {
  const first = lines[0] || '';
  const second = lines[1] || '';
  const imageLabel = String(imageNumber).padStart(3, '0');

  if (/^前言$/.test(first)) return '前言';
  if (/^孕早期/.test(first) || /^孕中期/.test(first) || /^孕晚期/.test(first)) {
    if (/饮食/.test(second)) {
      return normalizeArticleTitle(`${first}${second}`);
    }
    return normalizeArticleTitle(first);
  }
  if (/^产后/.test(first) || /^哺乳/.test(first) || /^坐月子/.test(first)) {
    return normalizeArticleTitle(first);
  }
  if (imageNumber < 20) {
    return `孕产营养基础（图片编号 ${imageLabel}）`;
  }
  if (first.length >= 3 && first.length <= 24 && !/[，。；：]/.test(first)) {
    return normalizeArticleTitle(first);
  }
  if (second.length >= 3 && second.length <= 24 && !/[，。；：]/.test(second)) {
    return normalizeArticleTitle(second);
  }
  return `${period.label}营养科普（图片编号 ${imageLabel}）`;
}

function normalizeArticleTitle(title) {
  return normalizeSpaces(title)
    .replace(/\(\s*/g, '（')
    .replace(/\s*\)/g, '）')
    .replace(/\s*~\s*/g, '~')
    .replace(/\s*～\s*/g, '~')
    .replace(/(\d+)\s*周/g, '$1周')
    .replace(/）\s*饮食/g, '）饮食')
    .slice(0, 36);
}

function loadMappedPages() {
  const pages = [];
  for (const config of mineruConfigs) {
    const fileName = fs
      .readdirSync(bookDir)
      .find((name) => name.startsWith('MinerU_') && name.includes(config.match) && name.endsWith('.json'));
    if (!fileName) {
      throw new Error(`未找到 MinerU JSON：${config.match}`);
    }
    const data = readJson(path.join(bookDir, fileName), null);
    const imageNumbers = getImageNumbersForRange(config.start, config.end);
    if (imageNumbers.length !== data.pdf_info.length) {
      console.warn(
        `页数不完全一致：${fileName} JSON=${data.pdf_info.length} images=${imageNumbers.length}`,
      );
    }
    for (let index = 0; index < Math.min(imageNumbers.length, data.pdf_info.length); index += 1) {
      pages.push({
        imageNumber: imageNumbers[index],
        pageInfo: data.pdf_info[index],
      });
    }
  }
  return pages;
}

async function main() {
  fs.mkdirSync(publicImagesDir, { recursive: true });
  const pages = loadMappedPages();
  const recipes = [];
  const articles = [];
  const skipped = [];

  for (const page of pages) {
    const lines = collectContent(page.pageInfo);
    if (canImportAsRecipe(page.imageNumber, lines)) {
      const imageFile = await copyRecipeImage(page.imageNumber);
      const recipe = parseRecipe(lines, page.imageNumber, imageFile);
      if (recipe) recipes.push(recipe);
      else skipped.push({ imageNumber: page.imageNumber, reason: 'recipe-parse-failed', lines });
    } else {
      const imageFile = copyImage(page.imageNumber);
      const article = parseArticle(lines, page.imageNumber, imageFile);
      if (article) articles.push(article);
      else skipped.push({ imageNumber: page.imageNumber, reason: 'no-structured-content' });
    }
  }

  const existingRecipes = readJson(recipesPath, []);
  const retainedRecipes = existingRecipes.filter((recipe) => !String(recipe.id || '').startsWith('preg-post-'));
  writeJson(recipesPath, [...retainedRecipes, ...recipes]);

  const existingArticles = readJson(articlesPath, []);
  const retainedArticles = existingArticles.filter((article) => !String(article.id || '').startsWith('science-preg-post-'));
  writeJson(articlesPath, [...retainedArticles, ...articles]);

  const report = {
    recipes: recipes.length,
    articles: articles.length,
    skipped: skipped.length,
    skippedSample: skipped.slice(0, 80),
  };
  fs.writeFileSync(
    path.join(bookDir, 'Pregnancy_Postpartum_web_import_report.json'),
    `${JSON.stringify(report, null, 2)}\n`,
    'utf8',
  );
  console.log(`imported pregnancy/postpartum recipes=${recipes.length} articles=${articles.length}`);
  console.log(`skipped=${skipped.length}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
