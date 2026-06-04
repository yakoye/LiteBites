const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const recipesPath = path.join(root, 'shared/static/data/recipes.json');
const outPath = path.join(root, 'shared/static/data/recipes-catalog.csv');

const recipes = JSON.parse(fs.readFileSync(recipesPath, 'utf8'));

const chapterDishTypeMap = {
  蔬果汁: '汁',
  美容汤: '汤',
  养颜羹: '羹',
  瘦身菜: '菜',
  沙拉: '沙拉',
};
const bookChapters = Object.keys(chapterDishTypeMap);
const categoryLabels = {
  breakfast: '早餐',
  lunch: '午餐',
  dinner: '晚餐',
  snack: '加餐',
  baby: '宝宝',
  pregnancy: '孕期',
  postpartum: '产后',
};

function getChapter(recipe) {
  return recipe.chapter || bookChapters.find((chapter) => (recipe.tags || []).includes(chapter)) || '';
}

function getDishType(recipe) {
  const chapter = getChapter(recipe);
  if (chapterDishTypeMap[chapter]) return chapterDishTypeMap[chapter];
  if ((recipe.title || '').includes('沙拉')) return '沙拉';
  if ((recipe.title || '').includes('汁') || (recipe.title || '').includes('饮')) return '汁';
  if ((recipe.title || '').includes('汤')) return '汤';
  if ((recipe.title || '').includes('羹')) return '羹';
  return '菜';
}

function getBenefitTypes(recipe) {
  const haystack = [
    getChapter(recipe),
    recipe.title || '',
    recipe.intro || '',
    ...(recipe.tags || []),
  ].join(' ');
  const types = [];

  if (haystack.includes('美容')) types.push('美容');
  if (haystack.includes('养颜')) types.push('养颜');
  if (haystack.includes('瘦身') || haystack.includes('减脂')) types.push('瘦身');

  return types;
}

function getPage(recipe) {
  const source = recipe.source || '';
  const match = source.match(/页码\s*(\d+)/);
  return match ? match[1] : '';
}

function csvCell(value) {
  const text = Array.isArray(value) ? value.join('；') : String(value ?? '');
  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

const headers = [
  '大分类',
  '功能分类',
  '细分',
  '名称',
  '引用图片',
  '页数',
  '网页编号',
  '原始分类',
  '标签',
  '主料',
  '配料',
  '来源',
];

const rows = recipes.map((recipe) => [
  getDishType(recipe),
  getBenefitTypes(recipe),
  getChapter(recipe),
  recipe.title,
  recipe.image,
  getPage(recipe),
  recipe.id,
  categoryLabels[recipe.category] || recipe.category,
  recipe.tags || [],
  recipe.ingredientGroups?.main || [],
  recipe.ingredientGroups?.side || [],
  recipe.source || '',
]);

const csv = [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\n');
fs.writeFileSync(outPath, `\uFEFF${csv}\n`, 'utf8');
console.log(`Exported ${rows.length} recipes to ${path.relative(root, outPath)}`);
