#!/usr/bin/env node
const fs = require('node:fs');
const path = require('node:path');

const recipesPath = path.resolve(__dirname, '..', 'shared', 'static', 'data', 'recipes.json');
const sourceNeedle = '《轻食瘦身营养餐全书';

const quantityPattern = /(\d+\s*(克|毫升|个|只|根|片|勺|匙|粒|朵|块|颗|副)|适量|少许|半个|半根|一小勺)/;
const blockedIngredientPattern =
  /(洗净|切|加入|放入|腌|炒|煮|捞|下|上锅|调味|即可|小块|小炒|转|出锅|提前|浸泡|更易|建议|最后|拌匀|烧开|锅中|水分|备用|去皮|去壳|去衣|去除|起油锅|小贴士|小时)/;

const titleFixes = {
  r35: '芦笋苹果汁',
  r40: '枸杞春笋丝',
  r46: '牛肉萝卜汤',
  r56: '五彩豆芽木耳',
  r64: '香菜拌金针菇',
  r72: '芹菜芦笋苹果汁',
  r75: '金枪鱼蔬菜刺身',
  r93: '卷心菜蜜桃柠檬汁',
  r95: '梨苹果香蕉汁',
  r104: '糯米红枣',
  r107: '草莓葡萄酸奶',
  r109: '番茄菠菜汤',
  r122: '彩蔬沙拉',
  r132: '蜜汁糯米红枣',
  r138: '排骨小白菜汤',
  r157: '苹果番荔枝汁',
  r166: '党参黄豆芽番茄汤',
  r179: '西芹杏仁',
  r182: '银鱼炒鸡蛋',
  r186: '薏米南瓜浓汤',
  r194: '草菇丝瓜瘦肉汤',
  r204: '黄芪鱼汤',
  r212: '百合玉米粒',
  r213: '炝拌苜蓿',
  r216: '山药玉米排骨汤',
  r221: '番茄猪肝金针菇汤',
  r223: '苦瓜菠萝拌圣女果',
  r224: '滑子菇炒肉丝',
  r236: '白瓜咸蛋瘦肉汤',
  r237: '白菜拌粉丝',
  r245: '柠檬鱼汤',
  r247: '山药凉薯瘦肉汤',
  r252: '橘汁拌白菜',
  r260: '荔枝牛肉',
  r268: '银耳雪梨百合汤',
  r276: '党参瘦肉海带汤',
  r282: '芦笋炒牛肉',
  r286: '娃娃菜拌海蜇',
  r294: '双耳彩蔬沙拉',
  r301: '菠萝虾仁沙拉',
  r337: '丝瓜毛豆炒肉',
};

const replacements = [
  [/洗兆|洗交|洗奖|洗干区/g, '洗净'],
  [/薄上月|薄月/g, '薄片'],
  [/桨油/g, '酱油'],
  [/蜂密/g, '蜂蜜'],
  [/白酷/g, '白醋'],
  [/膝制/g, '腌制'],
  [/灶水/g, '焯水'],
  [/余熟/g, '焯熟'],
  [/余沱/g, '焯水'],
  [/芦敌/g, '芦笋'],
  [/水密桃/g, '水蜜桃'],
  [/香芍|香获|香人/g, '香蕉'],
  [/番功枝/g, '番荔枝'],
  [/胡葛卜/g, '胡萝卜'],
  [/白荔卜|白葛卜/g, '白萝卜'],
  [/红概|红柚/g, '红椒'],
  [/金针茹/g, '金针菇'],
  [/草茹/g, '草菇'],
  [/涓子菇/g, '滑子菇'],
  [/海拖|海故/g, '海蜇'],
  [/凉鞋|京著/g, '凉薯'],
  [/丝仅/g, '丝瓜'],
  [/瓯花/g, '葱花'],
  [/小瓯/g, '小葱'],
  [/瓯/g, '葱'],
  [/莹花/g, '葱花'],
  [/营花/g, '葱花'],
  [/去上/g, '去皮'],
  [/了本|小本/g, '小块'],
  [/榨汗机/g, '榨汁机'],
  [/威蛋/g, '咸蛋'],
  [/黄苞/g, '黄芪'],
  [/首苦|攻攻/g, '苜蓿'],
  [/盖10克/g, '姜10克'],
];

const keywordTags = [
  ['鸡', '鸡肉'],
  ['虾', '虾仁'],
  ['牛肉', '牛肉'],
  ['鱼', '鱼肉'],
  ['猪肝', '猪肝'],
  ['排骨', '排骨'],
  ['番茄', '番茄'],
  ['西红柿', '番茄'],
  ['汤', '汤'],
  ['沙拉', '沙拉'],
  ['凉拌', '凉拌'],
  ['拌', '凉拌'],
  ['木耳', '木耳'],
  ['春笋', '春笋'],
  ['芦笋', '芦笋'],
  ['南瓜', '南瓜'],
  ['银耳', '银耳'],
];

const foodTerms = [
  '西红柿',
  '胡萝卜',
  '金枪鱼',
  '三文鱼',
  '石斑鱼',
  '黑木耳',
  '金针菇',
  '茶树菇',
  '滑子菇',
  '娃娃菜',
  '卷心菜',
  '小白菜',
  '紫甘薯',
  '樱桃萝卜',
  '圣女果',
  '上海青',
  '白萝卜',
  '白花菜',
  '西蓝花',
  '西兰花',
  '海底椰',
  '海带芽',
  '银鱼',
  '虾仁',
  '海参',
  '海蜇',
  '墨鱼',
  '章鱼',
  '鲤鱼',
  '鱼肉',
  '牛肉',
  '鸡肉',
  '鸡腿',
  '鸡蛋',
  '乳鸽',
  '猪肝',
  '猪肉',
  '瘦肉',
  '排骨',
  '猪骨',
  '猪肚菇',
  '火腿',
  '豆腐',
  '豆皮',
  '粉丝',
  '莲藕',
  '莲子',
  '百合',
  '银耳',
  '木耳',
  '山药',
  '土豆',
  '红薯',
  '南瓜',
  '冬瓜',
  '丝瓜',
  '苦瓜',
  '黄瓜',
  '芦笋',
  '春笋',
  '玉米',
  '毛豆',
  '黄豆',
  '绿豆',
  '红豆',
  '青豆',
  '菠菜',
  '韭菜',
  '芹菜',
  '西芹',
  '生菜',
  '白菜',
  '苦菜',
  '苜蓿',
  '洋葱',
  '青椒',
  '红椒',
  '彩椒',
  '苹果',
  '雪梨',
  '梨',
  '草莓',
  '葡萄',
  '樱桃',
  '菠萝',
  '柠檬',
  '橙子',
  '柳橙',
  '杨桃',
  '木瓜',
  '哈密瓜',
  '西瓜',
  '蜜桃',
  '水蜜桃',
  '香蕉',
  '番荔枝',
  '芒果',
  '红枣',
  '桂圆',
  '枸杞',
  '杏仁',
  '核桃',
  '腰果',
  '芝麻',
  '薏米',
  '糯米',
  '大米',
  '玉竹',
  '麦冬',
  '黄芪',
  '党参',
  '丹参',
  '芦荟',
];

const seasoningPattern =
  /^(盐|味精|鸡精|白糖|冰糖|红糖|糖|白醋|醋|酱油|料酒|香油|红油|食用油|油|水淀粉|淀粉|胡椒粉|花椒|八角|葱|姜|蒜|葱花|姜片|姜丝|香菜|冰块|高汤|清汤|沙拉酱|色拉酱|奶油)$/;
const methodWords = ['汤', '汁', '沙拉', '粥', '羹', '拌', '炒', '炖', '蒸', '煲', '饮', '茶', '浓汤'];

function normalizeText(value) {
  let text = String(value || '').trim();
  for (const [pattern, replacement] of replacements) {
    text = text.replace(pattern, replacement);
  }
  return text.replace(/\s+/g, ' ');
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function cleanIngredientName(item) {
  return normalizeText(item)
    .replace(/\d+\s*(克|毫升|个|只|根|片|勺|匙|粒|朵|块|颗|副)?/g, '')
    .replace(/适量|少许|半个|半根|一小勺/g, '')
    .replace(/^(熟|鲜|干|水发|炸熟|带须)/, '')
    .replace(/[，,、;；.。:：()（）[\]【】"']/g, '')
    .trim();
}

function titleHasFood(title) {
  return foodTerms.some((term) => title.includes(term));
}

function isSuspiciousTitle(title, hasManualFix) {
  if (hasManualFix) {
    return false;
  }
  if (!title || title.length <= 2) {
    return true;
  }
  if (/[A-Za-z0-9()[\]（）【】=~、，。；;?？!！/\\\-"'“”]/.test(title)) {
    return true;
  }
  if (/(作用|维生素|蛋白|脂肪|预防|红枣\d|鸡蛋\d|石斑鱼\d)/.test(title)) {
    return true;
  }
  if (title.length <= 4 && /[一二三四五六七八九十本人全国天站帮严知加呈提握屋负习仙量所号直]/.test(title)) {
    return true;
  }
  return !titleHasFood(title);
}

function collectFoodNames(recipe) {
  const names = [];
  for (const item of recipe.ingredients || []) {
    const name = cleanIngredientName(item);
    if (name && !seasoningPattern.test(name) && !/^\d+$/.test(name)) {
      names.push(name);
    }
  }

  const text = `${recipe.title} ${(recipe.ingredients || []).join(' ')} ${(recipe.steps || []).join(' ')}`;
  for (const term of foodTerms) {
    if (text.includes(term)) {
      names.push(term);
    }
  }

  return unique(names)
    .map((name) => name.replace(/仁$|肉$/g, (suffix) => suffix))
    .filter((name) => name.length >= 1 && name.length <= 6)
    .slice(0, 3);
}

function inferMethod(recipe) {
  const text = `${recipe.title} ${(recipe.ingredients || []).join(' ')} ${(recipe.steps || []).join(' ')}`;
  if (/榨汁|果汁|搅打|酸奶|蜂蜜|鲜奶|牛奶/.test(text)) return '汁';
  if (/沙拉|色拉|沙拉酱|色拉酱/.test(text)) return '沙拉';
  if (/汤|高汤|清汤|煲|炖|浓汤|煮沸/.test(text)) return '汤';
  if (/拌|白醋|香油|凉拌|冰镇/.test(text)) return '拌';
  if (/炒|油锅|翻炒|爆香/.test(text)) return '炒';
  if (/蒸|上锅/.test(text)) return '蒸';
  return '';
}

function deriveTitle(recipe) {
  const foods = collectFoodNames(recipe);
  if (!foods.length) {
    return `轻食菜谱${String(recipe.image || recipe.id).match(/\d+/)?.[0] || recipe.id}`;
  }

  const base = foods.join('');
  const method = inferMethod(recipe);
  if (!method) return base;
  if (base.endsWith(method)) return base;
  if (method === '拌') return `${base}拌菜`;
  if (method === '炒') return `清炒${base}`;
  if (method === '蒸') return `清蒸${base}`;
  return `${base}${method}`;
}

function deriveTags(recipe) {
  const text = `${recipe.title} ${(recipe.ingredients || []).join(' ')}`;
  const tags = [];
  for (const [needle, tag] of keywordTags) {
    if (text.includes(needle)) {
      tags.push(tag);
    }
  }
  tags.push('中式');
  return unique(tags).slice(0, 5);
}

const recipes = JSON.parse(fs.readFileSync(recipesPath, 'utf8').replace(/^\uFEFF/, ''));

for (const recipe of recipes) {
  if (!String(recipe.source || '').includes(sourceNeedle)) {
    continue;
  }

  const previousTitle = recipe.title;
  const hasManualFix = false;
  recipe.title = normalizeText(recipe.title);

  const filtered = (recipe.ingredients || [])
    .map(normalizeText)
    .filter((item) => quantityPattern.test(item))
    .filter((item) => !blockedIngredientPattern.test(item))
    .filter((item) => !/[?;；。]/.test(item))
    .slice(0, 8);

  recipe.ingredients =
    filtered.length >= 2 ? filtered : ['主食材 1份', '时令蔬菜 适量', '盐 少许', '白胡椒 少许'];

  recipe.steps = (recipe.steps || []).map(normalizeText).filter(Boolean);

  if (isSuspiciousTitle(recipe.title, hasManualFix)) {
    recipe.title = deriveTitle(recipe);
  }

  const lastStepIndex = recipe.steps.length - 1;
  if (
    lastStepIndex >= 0 &&
    recipe.steps[lastStepIndex].includes('适合作为中式轻食餐') &&
    previousTitle !== recipe.title
  ) {
    recipe.steps[lastStepIndex] = `${recipe.title}适合作为中式轻食餐的一道清爽搭配`;
  }

  recipe.tags = deriveTags(recipe);
}

fs.writeFileSync(recipesPath, `${JSON.stringify(recipes, null, 2)}\n`, 'utf8');
console.log('cleaned book recipe data');
