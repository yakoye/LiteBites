const fs = require('fs');
const path = require('path');

const repoRoot = path.resolve(__dirname, '..');
const booksRoot = 'C:\\Users\\color\\Downloads\\litebites_books';
const recipesPath = path.join(repoRoot, 'shared/static/data/recipes.json');
const articlesPath = path.join(repoRoot, 'shared/static/data/articles.json');
const publicImagesDir = path.join(repoRoot, 'client/public/images');

const bookConfigs = [
  {
    match: '0-3岁宝宝辅食添加与营养配餐',
    source: '《0-3岁宝宝辅食添加与营养配餐（悦然·亲亲小脚丫系列）》',
    prefix: 'baby-03',
    recipeTags: ['h4'],
    chapterTags: ['h1', 'h2'],
  },
  {
    match: '养个宝宝好胃口',
    source: '《养个宝宝好胃口——婴幼儿营养配餐制作全方案》周忠蜀',
    prefix: 'baby-good-appetite',
    recipeTags: ['h3'],
    chapterTags: ['h1', 'h2'],
  },
  {
    match: '聪明宝宝营养餐328例',
    source: '《聪明宝宝营养餐328例（健康餐桌）》',
    prefix: 'baby-smart-328',
    recipeTags: ['p-title'],
    chapterTags: ['h1', 'h2'],
    centeredBoldTitles: true,
  },
];

const labelOnlyTitles = new Set([
  '原料',
  '材料',
  '主料',
  '用料',
  '食材',
  '调料',
  '辅料',
  '做法',
  '制作',
  '制作方法',
  '操作',
  '喂养经',
  '营养便利贴',
  '巧手厨房',
  '营养提示',
  '营养师点评',
  '营养快线',
  '小贴士',
  '提示',
  '妈妈下厨房DIY宝贝餐',
]);

const skipTitlePatterns = [
  /^(书名页|版权页|目录|前言|推荐序|附录|Foreword|Part\.)/,
  /^第[一二三四五六七八九十\d]+章/,
  /^(0～18天|2～3个月|4～6个月|7～9个月|10～12个月|1～2岁|2～3岁|1～1\.5岁|1\.5～2岁|4～6岁)/,
  /(原则|技巧|方法|注意事项|护理|宜忌|方案|营养素|摄入量|喂养方式|体质|疫苗|常见病|缺钙|缺锌|缺碘|贫血|感冒|腹泻|湿疹|水痘|扁桃体炎|鹅口疮|咽炎|呼吸道感染|蛋白质缺乏|维生素)/,
];

const sectionLabels = {
  ingredient: ['原料', '材料', '主料', '用料', '食材'],
  side: ['调料', '辅料'],
  steps: ['做法', '做法一', '做法二', '制作方法', '制作', '操作'],
  tips: ['喂养经', '营养便利贴', '巧手厨房', '营养提示', '营养师点评', '营养快线', '贴心小提示', '小贴士', '提示'],
};

const allSectionLabels = Object.values(sectionLabels).flat();

function decodeEntities(value) {
  return value
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

function cleanText(value) {
  return decodeEntities(value)
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\r/g, '')
    .replace(/[ \t\f\v\u00a0]+/g, ' ')
    .replace(/\n\s+/g, '\n')
    .trim();
}

function normalizeLabel(label) {
  return label
    .replace(/[：:]\s*$/, '')
    .replace(/\s+/g, '')
    .trim();
}

function isCenteredBoldTitle(attrs, inner, text) {
  return (
    /align=["']?center/i.test(attrs) &&
    /<b\b/i.test(inner) &&
    /font[^>]+size=["']?6/i.test(inner) &&
    isRecipeTitle(text)
  );
}

function parseHtmlTokens(html) {
  const tokens = [];
  const pattern =
    /<(h[1-6])\b[^>]*>([\s\S]*?)<\/\1>|<p\b([^>]*)>([\s\S]*?)<\/p>|<img\b[^>]*src=["']([^"']+)["'][^>]*>/gi;
  let match;

  while ((match = pattern.exec(html))) {
    if (match[1]) {
      tokens.push({
        type: 'heading',
        level: Number(match[1][1]),
        tag: match[1].toLowerCase(),
        text: cleanText(match[2]),
      });
      continue;
    }

    if (match[4]) {
      const attrs = match[3] || '';
      const inner = match[4] || '';
      const imageMatches = [...inner.matchAll(/<img\b[^>]*src=["']([^"']+)["'][^>]*>/gi)];
      for (const imageMatch of imageMatches) {
        tokens.push({ type: 'img', src: imageMatch[1] });
      }

      const text = cleanText(inner);
      if (!text) continue;

      if (isCenteredBoldTitle(attrs, inner, text)) {
        tokens.push({ type: 'heading', level: 3, tag: 'p-title', text });
      } else {
        tokens.push({ type: 'p', text });
      }
      continue;
    }

    if (match[5]) {
      tokens.push({ type: 'img', src: match[5] });
    }
  }

  return tokens;
}

function isRecipeTitle(title) {
  if (!title || title.length > 28) return false;
  const normalized = normalizeLabel(title);
  return !labelOnlyTitles.has(normalized) && !skipTitlePatterns.some((pattern) => pattern.test(normalized));
}

function firstNonEmpty(...groups) {
  for (const group of groups) {
    if (Array.isArray(group) && group.length > 0) return group;
  }
  return [];
}

function getSectionKey(label) {
  const normalized = normalizeLabel(label);
  for (const [key, labels] of Object.entries(sectionLabels)) {
    if (labels.includes(normalized)) return key;
  }
  return null;
}

function detectLeadingLabel(text) {
  const normalized = text.replace(/\u3000/g, ' ').trim();
  for (const label of allSectionLabels.sort((a, b) => b.length - a.length)) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const pattern = new RegExp(`^\\[?${escaped}\\]?[：:\\s]*(.*)$`);
    const match = normalized.match(pattern);
    if (match) {
      return { key: getSectionKey(label), rest: match[1].trim() };
    }
  }
  return null;
}

function pushSectionLine(sections, key, value) {
  const line = value.trim();
  if (!key || !line) return;
  if (!sections.has(key)) sections.set(key, []);
  sections.get(key).push(line);
}

function cleanStepLine(value) {
  return value
    .replace(/^\s*\d+\s*[、．.。]?\s*/, '')
    .replace(/^\s*[①②③④⑤⑥⑦⑧⑨⑩]\s*/, '')
    .trim();
}

function splitIngredients(lines) {
  return lines
    .flatMap((line) => line.split(/[，、；;。]/))
    .map((item) => item.trim())
    .filter((item) => item && item.length <= 36);
}

function estimateNutrition(title, ingredients) {
  const text = `${title} ${ingredients.join(' ')}`;
  const isDrink = /(汁|饮|露|汤|水)$/.test(title);
  const isPorridge = /(粥|糊|羹|泥|汤|米粉)/.test(title);
  const hasMeat = /(肉|牛|羊|鸡|鸭|鱼|虾|猪|排骨|蛋|豆腐)/.test(text);
  const hasNut = /(核桃|芝麻|花生|坚果|杏仁|松子)/.test(text);

  if (isDrink) return { calories: 80, protein: hasMeat ? 8 : 2, carbs: 16, fat: 1 };
  if (isPorridge) return { calories: hasMeat ? 180 : 140, protein: hasMeat ? 12 : 5, carbs: 24, fat: hasNut ? 7 : 3 };
  if (hasMeat) return { calories: 220, protein: 18, carbs: 18, fat: 8 };
  return { calories: 160, protein: 6, carbs: 24, fat: hasNut ? 8 : 4 };
}

function getAgeTag(context, title, blockTexts) {
  const text = `${context} ${title} ${blockTexts.join(' ')}`;
  const match = text.match(/(适合[^。；，\n]*宝宝|0～6个月|4～6个月|7～9个月|10～12个月|1～2岁|2～3岁|1～1\.5岁|1\.5～2岁|4～6岁)/);
  return match ? match[1] : '宝宝营养餐';
}

function hasAny(text, pattern) {
  return pattern.test(text);
}

function getBabyStandardTags({ title, ageTag, ingredientLines, intro, tips }) {
  const text = [title, ageTag, ...ingredientLines, intro, ...tips].join(' ');
  const tags = [];

  if (/(0～6个月|4～6个月|4个月|5～6个月|5个月|6个月)/.test(text)) {
    tags.push('4-6月启蒙辅食');
  }
  if (/(7～9个月|7个月|8个月)/.test(text)) {
    tags.push('6-8月辅食');
  }
  if (/(适合9个月|9～12个月|10～12个月|10个月|11个月|12个月|12个月以上)/.test(text)) {
    tags.push('9-12月辅食');
  }
  if (/(1～1\.5岁|1\.5～2岁|1～2岁|12个月以上|1岁)/.test(text)) {
    tags.push('1-2岁宝宝餐');
  }
  if (/(2～3岁|2岁的宝宝|3岁)/.test(text)) {
    tags.push('2-3岁幼儿餐');
  }

  if (hasAny(text, /(铁|贫血|补血|造血|猪肝|鸡肝|肝|牛肉|瘦肉|红枣|枣泥|菠菜|蛋黄|黑木耳|紫米)/)) {
    tags.push('补铁餐');
  }
  if (hasAny(text, /(钙|补钙|骨骼|牙齿|牛奶|奶粉|酸奶|豆腐|虾皮|银鱼|芝麻|排骨|骨汤|小鱼|海带)/)) {
    tags.push('高钙餐');
  }
  if (hasAny(text, /(便秘|通便|排便|膳食纤维|粗纤维|肠胃蠕动|红薯|香蕉|燕麦|南瓜|油菜|菠菜|芹菜|荸荠|木耳|苹果|梨|玉米|豌豆)/)) {
    tags.push('便秘友好餐');
  }
  if (
    hasAny(text, /(感冒|咳嗽|发热|退热|清淡|恢复期)/) ||
    (/(粥|汤|羹|米汤)$/.test(title) && /(白萝卜|萝卜|雪梨|梨|葱白|山药|莲藕|银耳|百合)/.test(text))
  ) {
    tags.push('感冒恢复期清淡餐');
  }

  return tags;
}

function uniq(values) {
  return [...new Set(values.filter(Boolean))];
}

function resolveImagePath(htmlPath, imageName) {
  const candidates = [
    path.resolve(path.dirname(htmlPath), imageName),
    path.resolve(path.dirname(htmlPath), path.basename(imageName)),
    path.resolve(path.dirname(htmlPath), imageName.replace(/^(\.\.\/)+/g, '')),
  ];
  return candidates.find((candidate) => fs.existsSync(candidate)) || null;
}

function copyImage(htmlPath, imageName, outputName) {
  if (!imageName) return null;
  const sourcePath = resolveImagePath(htmlPath, imageName);
  if (!sourcePath) return null;
  const targetName = `${outputName}${path.extname(sourcePath).toLowerCase() || '.jpg'}`;
  fs.copyFileSync(sourcePath, path.join(publicImagesDir, targetName));
  return targetName;
}

function isSectionHeading(text) {
  return Boolean(getSectionKey(text));
}

function extractRecipesFromFile({ htmlPath, config, bookStartIndex }) {
  const html = fs.readFileSync(htmlPath, 'utf8');
  const tokens = parseHtmlTokens(html);
  const recipes = [];
  let chapter = '';

  for (let i = 0; i < tokens.length; i += 1) {
    const token = tokens[i];
    if (token.type !== 'heading') continue;

    if (config.chapterTags.includes(token.tag) && token.text) {
      chapter = token.text;
    }

    if (!config.recipeTags.includes(token.tag) || !isRecipeTitle(token.text)) {
      continue;
    }

    const title = token.text;
    const block = [];
    let firstImage = '';

    for (let j = i + 1; j < tokens.length; j += 1) {
      const next = tokens[j];
      if (next.type === 'heading') {
        const isNextRecipe = config.recipeTags.includes(next.tag) && isRecipeTitle(next.text);
        const isChapterBreak = config.chapterTags.includes(next.tag) && next.level <= token.level && !isSectionHeading(next.text);
        if (isNextRecipe || isChapterBreak) break;
      }
      if (next.type === 'img' && !firstImage) firstImage = next.src;
      block.push(next);
    }

    const sections = new Map();
    const intro = [];
    let active = 'intro';

    for (const item of block) {
      if (item.type === 'heading') {
        const sectionKey = getSectionKey(item.text);
        if (sectionKey) active = sectionKey;
        continue;
      }

      if (item.type !== 'p') continue;
      const detected = detectLeadingLabel(item.text);
      if (detected) {
        active = detected.key || active;
        if (detected.rest) pushSectionLine(sections, active, detected.rest);
        continue;
      }

      if (active === 'intro') {
        intro.push(item.text);
      } else {
        pushSectionLine(sections, active, item.text);
      }
    }

    const mainLines = sections.get('ingredient') || [];
    const sideLines = sections.get('side') || [];
    const stepLines = (sections.get('steps') || []).map(cleanStepLine).filter(Boolean);

    if (mainLines.length === 0 || stepLines.length === 0) {
      continue;
    }

    const tips = sections.get('tips') || [];
    const count = bookStartIndex + recipes.length + 1;
    const id = `${config.prefix}-${String(count).padStart(3, '0')}`;
    const image = copyImage(htmlPath, firstImage, id) || 'science-nutrition.jpg';
    const ingredientLines = [...mainLines, ...sideLines];
    const ingredients = splitIngredients(ingredientLines);
    const nutrition = estimateNutrition(title, ingredientLines);
    const ageTag = getAgeTag(chapter, title, intro);
    const sourceTag = config.source.replace(/[《》（）]/g, '').slice(0, 14);
    const introText = tips[0] || intro.find((line) => !/^适合/.test(line)) || `${ageTag}食谱，制作时请按宝宝月龄、咀嚼能力和过敏情况调整质地。`;
    const standardTags = getBabyStandardTags({
      title,
      ageTag,
      ingredientLines,
      intro: introText,
      tips,
    });

    recipes.push({
      id,
      title,
      category: 'baby',
      chapter: '宝宝营养餐',
      intro: introText,
      tags: uniq(['宝宝营养餐', ...standardTags, ageTag, sourceTag]),
      image,
      imageRatio: 'square',
      calories: nutrition.calories,
      nutrition: {
        protein: nutrition.protein,
        carbs: nutrition.carbs,
        fat: nutrition.fat,
      },
      cookTime: /汁|饮|泥|汤/.test(title) ? '10分钟' : '20分钟',
      ingredientGroups: {
        main: mainLines,
        side: sideLines,
      },
      ingredients: ingredients.length > 0 ? ingredients : ingredientLines,
      steps: stepLines,
      tips,
      source: `来源：${config.source}`,
    });
  }

  return recipes;
}

function cleanupGeneratedBabyImages() {
  if (!fs.existsSync(publicImagesDir)) return;
  for (const name of fs.readdirSync(publicImagesDir)) {
    if (/^baby-.*\.(jpe?g|png|webp)$/i.test(name)) {
      fs.unlinkSync(path.join(publicImagesDir, name));
    }
  }
}

function importBabyRecipes() {
  cleanupGeneratedBabyImages();

  const bookDirs = fs.readdirSync(booksRoot, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => path.join(booksRoot, entry.name));

  const babyRecipes = [];
  const byBook = {};

  for (const config of bookConfigs) {
    const bookDir = bookDirs.find((dir) => path.basename(dir).includes(config.match));
    if (!bookDir) {
      console.warn(`Missing book directory: ${config.match}`);
      continue;
    }

    const oebpsDir = path.join(bookDir, 'OEBPS');
    const htmlFiles = fs.readdirSync(oebpsDir)
      .filter((name) => /^text\d+\.html$/i.test(name))
      .sort((a, b) => a.localeCompare(b))
      .map((name) => path.join(oebpsDir, name));

    const bookRecipes = [];
    for (const htmlPath of htmlFiles) {
      bookRecipes.push(
        ...extractRecipesFromFile({
          htmlPath,
          config,
          bookStartIndex: bookRecipes.length,
        }),
      );
    }

    byBook[config.prefix] = bookRecipes.length;
    babyRecipes.push(...bookRecipes);
  }

  const recipes = JSON.parse(fs.readFileSync(recipesPath, 'utf8'));
  const retained = recipes.filter((recipe) => !String(recipe.id).startsWith('baby-'));
  fs.writeFileSync(recipesPath, JSON.stringify([...retained, ...babyRecipes], null, 2) + '\n', 'utf8');

  return { count: babyRecipes.length, byBook };
}

function upsertArticles() {
  const articles = JSON.parse(fs.readFileSync(articlesPath, 'utf8'));
  const replacements = [
    {
      id: 'science-weight-loss-diet-patterns',
      title: '减重膳食不止一种：限能量、高蛋白、低碳和低GI怎么选',
      coverImage: '/images/science-nutrition.jpg',
      content: '体重管理的关键不是把饭越吃越少，而是在能长期坚持的前提下，建立合理的热量缺口，并保证蛋白质、蔬菜和主食的基本质量。\n\n**限能量膳食更像基础款。** 它不是断食，而是在原本目标能量基础上减少一部分摄入，同时仍然保证基本营养。适合多数刚开始管理体重的人。\n\n**高蛋白膳食适合想保住肌肉的人。** 每餐有鱼虾、鸡蛋、鸡肉、瘦肉、奶或豆制品，饱腹感更稳，也有助于减少减重期肌肉流失。\n\n**低碳和低GI不是不吃主食。** 更实用的做法是把精白米面换成燕麦、玉米、豆类、芋头、杂粮饭等，减少血糖波动。完全断碳往往难坚持。\n\n**轻断食只是其中一种工具。** 它适合部分作息规律、身体基础状态较好的人；孕产妇、营养不良、消瘦、慢病患者和胃部严重不适者，不建议自行尝试。',
      source: '来源：北京协和医院《协和医生说减重｜肥胖症患者怎么吃？一文详解五种减重膳食模式》https://www.pumch.cn/detail/40864.html',
    },
    {
      id: 'science-168-early-time-window',
      title: '16:8轻断食，为什么更建议把进食窗口放早一点',
      coverImage: '/images/science-mealprep.jpg',
      content: '16:8轻断食的核心，是把一天的进食集中在8小时左右，其余时间不摄入能量。它并不等于随便挑8小时吃，也不等于在进食窗口里放纵。\n\n**更早的进食窗口可能更友好。** 把主要热量放在上午到下午较早时间，可能比很晚才开始吃更有利于体重、血糖波动和胰岛素敏感性。\n\n**不要把16:8做成“白天扛、晚上补”。** 如果白天硬扛，晚上在8小时里集中吃高油高糖，最后仍然可能热量超标，还会影响睡眠和胃肠舒适度。\n\n**比较温和的尝试方式：** 先从12小时夜间空腹开始，例如晚8点后不再吃夜宵，早8点后吃早餐；适应后再尝试14:10或16:8。',
      source: '来源：生物谷《16:8轻断食，减肥又健康，但要选对时间！》https://news.bioon.com/article/d8f1e8118929.html；北京协和医院减重膳食科普 https://www.pumch.cn/detail/40864.html',
    },
    {
      id: 'science-168-risk-context',
      title: '看到“16+8增加心血管风险”别慌，先看研究怎么解读',
      coverImage: '/images/science-protein.jpg',
      content: '关于16+8轻断食，网上曾出现“心血管死亡风险增加”的说法。这样的标题容易制造焦虑，但更重要的是看研究类型和证据边界。\n\n**相关不等于因果。** 这类结论多来自观察性数据或会议摘要，饮食信息记录方式、混杂因素、长期饮食习惯是否稳定等，都可能影响结果。它能提示研究方向，但不能简单得出“轻断食导致死亡”的因果结论。\n\n**短期获益也没有被一条报道推翻。** 既往研究仍显示，合适的限时进食可能帮助部分人降低体重，改善血糖、血压或情绪状态。\n\n**更稳妥的态度：** 如果你已经在做16:8，且没有头晕、暴食、睡眠变差、月经紊乱、胃痛等问题，可以继续观察并优化食物质量；如果有慢病、用药、孕产、进食障碍史，先别自行断食。',
      source: '来源：丁香医生《16+8 跌下神坛，增加 91% 心血管死亡风险？轻断食该继续吗？》https://m.dxy.com/article/191465',
    },
    {
      id: 'science-fasting-power-safe-practice',
      title: '空腹力革命：把空腹当作节律训练，而不是硬饿比赛',
      coverImage: '/images/science-herbs.jpg',
      content: '“空腹力”这个说法容易让人联想到越饿越好，但放到日常饮食里，更适合理解成：减少无意识加餐，拉开夜间空腹时间，让身体有稳定的消化和休息节律。\n\n**第一步不是断食，而是戒夜宵。** 很多人并不是正餐吃太多，而是晚上零食、奶茶、坚果、饼干不断。先把晚餐后到睡前的额外热量减掉，通常比直接跳到16:8更容易坚持。\n\n**空腹期可以喝水，但不要硬扛不适。** 空腹时可以喝白水、淡茶或黑咖啡；如果出现明显头晕、手抖、心慌、胃痛、暴躁或注意力下降，说明当前方案不适合你。\n\n**进食窗口要吃够营养。** 轻断食失败常常不是因为“断得不够狠”，而是吃的时候蛋白质太少、蔬菜太少、主食质量太差。空腹力真正服务的是规律，而不是惩罚。',
      source: '来源：本站整理；参考北京协和医院、丁香医生关于轻断食和减重膳食的科普资料',
    },
    {
      id: 'science-baby-feeding-timeline',
      title: '0～3岁辅食添加：先看月龄，再看咀嚼能力',
      coverImage: '/images/science-nutrition.jpg',
      content: '宝宝辅食不是越早越好，也不是一到某个月龄就必须吃同一种食物。更稳的做法，是同时看月龄、发育状态、咀嚼能力和过敏反应。\n\n**4～6个月以尝试为主。** 可从细腻泥糊、米粉、果蔬泥开始，量少、质地软，先观察宝宝能不能接受。\n\n**7～9个月逐步增加颗粒感。** 可以加入菜粥、肉末粥、鱼泥豆腐、蛋黄泥等，让宝宝练习吞咽和咀嚼。\n\n**10～12个月向家庭饮食靠近。** 软饭、面片、馄饨、蒸蛋、碎菜肉末都可以尝试，但仍要少盐、少糖、软烂。\n\n**1岁以后重点是习惯。** 固定餐位、固定餐具、规律进餐，比单纯追求某一种“聪明食物”更重要。',
      source: '来源参考：《0-3岁宝宝辅食添加与营养配餐》《养个宝宝好胃口——婴幼儿营养配餐制作全方案》',
    },
    {
      id: 'science-baby-nutrients',
      title: '宝宝营养餐里，蛋白质、铁、钙、DHA分别怎么安排',
      coverImage: '/images/science-protein.jpg',
      content: '宝宝生长速度快，饮食里不能只看“吃饱了没有”，还要看关键营养素是否稳定出现。\n\n**蛋白质是基础。** 鸡蛋、鱼虾、瘦肉、豆腐、奶类都适合放进不同月龄的宝宝餐里，质地要按咀嚼能力调整。\n\n**铁要尽早重视。** 肝泥、瘦肉泥、鱼肉泥、蛋黄等都能帮助补充铁；和富含维生素C的蔬果搭配，吸收更友好。\n\n**钙来自奶和豆制品。** 1岁以内仍以母乳或配方奶为重要来源，之后可在饮食中加入奶制品、豆腐、虾皮等。\n\n**DHA不必神化。** 经常安排合适的鱼类，比只盯着单一补充品更接近日常。',
      source: '来源参考：《0-3岁宝宝辅食添加与营养配餐》《聪明宝宝营养餐328例（健康餐桌）》',
    },
    {
      id: 'science-baby-meal-habits',
      title: '让宝宝好好吃饭，先把家庭餐桌节奏稳定下来',
      coverImage: '/images/science-mealprep.jpg',
      content: '宝宝不爱吃饭时，家长很容易把注意力放在“做什么菜更香”。但很多时候，餐桌节奏比菜本身更重要。\n\n**固定时间和餐位。** 让宝宝知道吃饭是一件有规律的事，减少边玩边吃、追着喂的情况。\n\n**给宝宝参与感。** 适龄时让宝宝拿小勺、摸碗、尝试自己进食，虽然会弄脏，但能帮助建立主动进餐的兴趣。\n\n**不要用零食破坏正餐。** 加餐可以有，但要安排在固定时间，避免临近正餐吃太多饼干、糖果或甜饮。\n\n**挑食要慢慢引导。** 不喜欢某种蔬菜时，可以换形状、换做法、和熟悉食材搭配，不要一次失败就永久放弃。',
      source: '来源参考：《养个宝宝好胃口——婴幼儿营养配餐制作全方案》《0-3岁宝宝辅食添加与营养配餐》',
    },
  ];

  for (const item of replacements) {
    const index = articles.findIndex((article) => article.id === item.id);
    if (index >= 0) articles[index] = item;
    else articles.push(item);
  }

  fs.writeFileSync(articlesPath, JSON.stringify(articles, null, 2) + '\n', 'utf8');
  return replacements.length;
}

const importedRecipes = importBabyRecipes();
const updatedArticles = upsertArticles();

console.log(JSON.stringify({ importedRecipes, updatedArticles }, null, 2));
