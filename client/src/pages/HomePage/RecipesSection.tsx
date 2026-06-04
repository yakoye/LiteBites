import { useState, useMemo, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  SearchIcon,
  ShuffleIcon,
  XIcon,
  ClockIcon,
  FlameIcon,
  HeartIcon,
  ChevronRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
} from 'lucide-react';
import ResponsiveImage, { getImageKeyFromPath } from '@/components/ResponsiveImage';
import recipesData from '@shared/static/data/recipes.json';

const MEAL_CATEGORY_MAP: Record<string, { label: string; value: string }> = {
  all: { label: '全部', value: 'all' },
  breakfast: { label: '早餐', value: 'breakfast' },
  lunch: { label: '午餐', value: 'lunch' },
  dinner: { label: '晚餐', value: 'dinner' },
  snack: { label: '加餐', value: 'snack' },
  baby: { label: '宝宝', value: 'baby' },
  pregnancy: { label: '孕期', value: 'pregnancy' },
  postpartum: { label: '产后', value: 'postpartum' },
  juice: { label: '汁', value: 'dishType:汁' },
  soup: { label: '汤', value: 'dishType:汤' },
  porridge: { label: '羹', value: 'dishType:羹' },
  dish: { label: '菜', value: 'dishType:菜' },
  salad: { label: '沙拉', value: 'dishType:沙拉' },
  beauty: { label: '美容', value: 'benefitType:美容' },
  nourish: { label: '养颜', value: 'benefitType:养颜' },
  slimming: { label: '瘦身', value: 'benefitType:瘦身' },
  favorites: { label: '收藏', value: 'favorites' },
};
const DISPLAY_LABEL_MAP: Record<string, string> = {
  宝宝营养餐: '宝宝',
  孕期营养餐: '孕期',
  产后营养餐: '产后',
};

const BOOK_CHAPTERS = ['蔬果汁', '美容汤', '养颜羹', '瘦身菜', '沙拉'];
const CHAPTER_DISH_TYPE_MAP: Record<string, string> = {
  蔬果汁: '汁',
  美容汤: '汤',
  养颜羹: '羹',
  瘦身菜: '菜',
  沙拉: '沙拉',
};
const BABY_FILTERS = [
  '4-6月启蒙辅食',
  '6-8月辅食',
  '9-12月辅食',
  '1-2岁宝宝餐',
  '2-3岁幼儿餐',
  '补铁餐',
  '高钙餐',
  '便秘友好餐',
  '感冒恢复期清淡餐',
];
const PREGNANCY_POSTPARTUM_FILTERS = [
  '孕早期（1~12周）',
  '孕中期（13~27周）',
  '孕晚期（28~40周）',
  '月子期（产后42天）',
  '哺乳期（产后1年左右）',
];
const PREGNANCY_FILTERS = PREGNANCY_POSTPARTUM_FILTERS.slice(0, 3);
const POSTPARTUM_FILTERS = PREGNANCY_POSTPARTUM_FILTERS.slice(3);

interface IRecipe {
  id: string;
  title: string;
  category: string;
  chapter?: string;
  intro?: string;
  tags: string[];
  image: string;
  imageRatio: 'square' | 'portrait';
  calories: number;
  nutrition: { protein: number; carbs: number; fat: number };
  cookTime: string;
  ingredientGroups?: { main?: string[]; side?: string[] };
  ingredients: string[];
  steps: string[];
  tips?: string[];
  source: string;
}

const allRecipes = recipesData as IRecipe[];
const RECOMMENDED_KEYWORDS = [
  '鸡胸肉',
  '虾仁',
  '牛肉',
  '鸡蛋',
  '三文鱼',
  '藜麦',
  '西蓝花',
  '牛油果',
  '宝宝',
  '辅食',
  '孕期',
  '产后',
  '孕产营养餐',
  ...BABY_FILTERS,
  ...PREGNANCY_POSTPARTUM_FILTERS,
  ...BOOK_CHAPTERS,
];
const FAVORITES_STORAGE_KEY = 'litebites:favorites';

function getRecipeChapter(recipe: IRecipe) {
  const label = recipe.chapter || BOOK_CHAPTERS.find((chapter) => recipe.tags.includes(chapter)) || '';
  return DISPLAY_LABEL_MAP[label] || label;
}

function getFilterLabel(value: string) {
  let label = value;
  if (value.startsWith('chapter:')) {
    label = value.replace('chapter:', '');
  } else if (value.startsWith('dishType:')) {
    label = value.replace('dishType:', '');
  } else if (value.startsWith('benefitType:')) {
    label = value.replace('benefitType:', '');
  } else if (value.startsWith('babyTag:')) {
    label = value.replace('babyTag:', '');
  } else if (value.startsWith('pregPostTag:')) {
    label = value.replace('pregPostTag:', '');
  } else if (value.startsWith('pregnancyTag:')) {
    label = value.replace('pregnancyTag:', '');
  } else if (value.startsWith('postpartumTag:')) {
    label = value.replace('postpartumTag:', '');
  } else {
    label = MEAL_CATEGORY_MAP[value]?.label || value;
  }

  return DISPLAY_LABEL_MAP[label] || label;
}

function getDetailFilterContext(value: string) {
  const label = getFilterLabel(value);

  if (value === 'baby' || value.startsWith('babyTag:')) {
    return { label: '宝宝', filters: BABY_FILTERS, prefix: 'babyTag' };
  }
  if (
    value === 'pregnancy' ||
    value.startsWith('pregnancyTag:') ||
    (value.startsWith('pregPostTag:') && PREGNANCY_FILTERS.includes(label))
  ) {
    return { label: '孕期', filters: PREGNANCY_FILTERS, prefix: 'pregnancyTag' };
  }
  if (
    value === 'postpartum' ||
    value.startsWith('postpartumTag:') ||
    (value.startsWith('pregPostTag:') && POSTPARTUM_FILTERS.includes(label))
  ) {
    return { label: '产后', filters: POSTPARTUM_FILTERS, prefix: 'postpartumTag' };
  }

  return null;
}

function getRecipeDishType(recipe: IRecipe) {
  const chapter = getRecipeChapter(recipe);
  if (CHAPTER_DISH_TYPE_MAP[chapter]) {
    return CHAPTER_DISH_TYPE_MAP[chapter];
  }

  if (recipe.title.includes('沙拉')) return '沙拉';
  if (recipe.title.includes('汁') || recipe.title.includes('饮')) return '汁';
  if (recipe.title.includes('汤')) return '汤';
  if (recipe.title.includes('羹')) return '羹';
  return '菜';
}

function getRecipeBenefitTypes(recipe: IRecipe) {
  const haystack = [
    getRecipeChapter(recipe),
    recipe.title,
    recipe.intro || '',
    ...(recipe.tags || []),
  ].join(' ');
  const types: string[] = [];

  if (haystack.includes('美容')) types.push('美容');
  if (haystack.includes('养颜')) types.push('养颜');
  if (haystack.includes('瘦身') || haystack.includes('减脂')) types.push('瘦身');

  return types;
}

function readStoredFavorites() {
  if (typeof window === 'undefined') {
    return [];
  }

  try {
    const raw = window.localStorage.getItem(FAVORITES_STORAGE_KEY);
    const value = raw ? JSON.parse(raw) : [];
    return Array.isArray(value) ? value.filter((id) => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

function useRecipeBatchSize() {
  const getLimit = () => {
    if (typeof window === 'undefined') return 10;
    const width = window.innerWidth;
    const columns = width >= 1024 ? 4 : width >= 768 ? 3 : 2;
    return columns * 5;
  };

  const [limit, setLimit] = useState(getLimit);

  useEffect(() => {
    const onResize = () => setLimit(getLimit());
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return limit;
}

function useRecipeColumnCount() {
  const getColumns = () => {
    if (typeof window === 'undefined') return 2;
    const width = window.innerWidth;
    return width >= 1024 ? 4 : width >= 768 ? 3 : 2;
  };

  const [columns, setColumns] = useState(getColumns);

  useEffect(() => {
    const onResize = () => setColumns(getColumns());
    onResize();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  return columns;
}

function buildRecipeColumns(recipes: IRecipe[], columnCount: number) {
  const columns = Array.from({ length: columnCount }, () => [] as Array<{ recipe: IRecipe; index: number }>);
  const heights = Array.from({ length: columnCount }, () => 0);

  recipes.forEach((recipe, index) => {
    const targetIndex = heights.indexOf(Math.min(...heights));
    columns[targetIndex].push({ recipe, index });
    heights[targetIndex] += recipe.imageRatio === 'portrait' ? 1.38 : 1.12;
  });

  return columns;
}

interface IVirtualizedRecipeCardProps {
  recipe: IRecipe;
  initiallyActive: boolean;
  isFavorite: boolean;
  onOpen: () => void;
  onToggleFavorite: () => void;
}

function VirtualizedRecipeCard({
  recipe,
  initiallyActive,
  isFavorite,
  onOpen,
  onToggleFavorite,
}: IVirtualizedRecipeCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [shouldRenderContent, setShouldRenderContent] = useState(initiallyActive);
  const imageRatioClass = recipe.imageRatio === 'portrait' ? 'aspect-[4/5]' : 'aspect-[1/1]';
  const bodyClass = 'h-[76px] overflow-hidden p-3 md:h-[84px] md:p-4';
  const recipeCalories = Number.isFinite(recipe.calories) ? recipe.calories : 0;
  const recipeCookTime = recipe.cookTime || '未标注';

  useEffect(() => {
    const node = cardRef.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        setShouldRenderContent(Boolean(entries[0]?.isIntersecting));
      },
      { rootMargin: '1100px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return (
    <motion.div
      ref={cardRef}
      key={recipe.id}
      initial={false}
      onClick={shouldRenderContent ? onOpen : undefined}
      className={`group bg-card border border-border rounded-xl shadow-sm transition-[box-shadow,transform] duration-200 overflow-hidden ${
        shouldRenderContent
          ? 'cursor-pointer hover:shadow-md hover:-translate-y-1'
          : 'pointer-events-none'
      } w-full`}
      data-recipe-card="true"
      data-recipe-title={recipe.title}
    >
      {shouldRenderContent ? (
        <>
          <div className={`relative overflow-hidden ${imageRatioClass}`}>
            <ResponsiveImage
              imageKey={getImageKeyFromPath(recipe.image)}
              fallbackSrc={recipe.image}
              variant="card"
              alt={recipe.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
            <span className="absolute top-2 left-2 px-2 py-0.5 bg-white/90 backdrop-blur-sm rounded-full text-xs font-medium text-foreground">
              {getRecipeChapter(recipe) || MEAL_CATEGORY_MAP[recipe.category]?.label || recipe.category}
            </span>
          </div>

          <div className={bodyClass}>
            <div className="flex items-start gap-2 mb-2">
              <h3 className="min-w-0 flex-1 font-semibold text-foreground text-sm md:text-base line-clamp-1">
                {recipe.title}
              </h3>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleFavorite();
                }}
                className={`shrink-0 w-7 h-7 -mt-1 flex items-center justify-center rounded-full transition-colors ${
                  isFavorite
                    ? 'text-red-500 hover:bg-red-50'
                    : 'text-muted-foreground hover:text-red-500 hover:bg-red-50'
                }`}
                aria-label={isFavorite ? '取消收藏' : '收藏菜谱'}
                aria-pressed={isFavorite}
              >
                <HeartIcon className="w-4 h-4" fill={isFavorite ? 'currentColor' : 'none'} />
              </button>
            </div>

            <div className="flex items-center gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1">
                <FlameIcon className="w-3 h-3" />
                {recipeCalories}kcal
              </span>
              <span className="flex items-center gap-1">
                <ClockIcon className="w-3 h-3" />
                {recipeCookTime}
              </span>
            </div>
          </div>
        </>
      ) : (
        <div aria-hidden="true">
          <div className={`${imageRatioClass} bg-muted/25`} />
          <div className={bodyClass}>
            <div className="flex items-start gap-2 mb-2">
              <div className="h-5 flex-1 rounded bg-muted/25" />
              <div className="h-7 w-7 shrink-0 rounded-full bg-muted/20" />
            </div>
            <div className="h-4 w-3/4 rounded bg-muted/20" />
          </div>
        </div>
      )}
    </motion.div>
  );
}

export default function RecipesSection() {
  const [activeMealCategory, setActiveMealCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<IRecipe | null>(null);
  const [isFilterPanelOpen, setIsFilterPanelOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(10);
  const [favoriteIds, setFavoriteIds] = useState<string[]>(readStoredFavorites);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const batchSize = useRecipeBatchSize();
  const columnCount = useRecipeColumnCount();
  const favoriteIdSet = useMemo(() => new Set(favoriteIds), [favoriteIds]);

  useEffect(() => {
    if (selectedRecipe) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedRecipe]);

  useEffect(() => {
    setVisibleCount(batchSize);
  }, [activeMealCategory, searchQuery, batchSize]);

  useEffect(() => {
    try {
      window.localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoriteIds));
    } catch {
      // 收藏只影响本地偏好，存储不可用时不阻塞页面浏览。
    }
  }, [favoriteIds]);

  const toggleFavorite = (recipeId: string) => {
    setFavoriteIds((current) =>
      current.includes(recipeId)
        ? current.filter((id) => id !== recipeId)
        : [...current, recipeId],
    );
  };

  const filteredRecipes = useMemo(() => {
    const keyword = searchQuery.trim().toLowerCase();

    return allRecipes.filter((recipe) => {
      const matchCategory =
        activeMealCategory === 'all' ||
        (activeMealCategory === 'favorites'
          ? favoriteIdSet.has(recipe.id)
          : false) ||
        (activeMealCategory.startsWith('chapter:')
          ? getRecipeChapter(recipe) === getFilterLabel(activeMealCategory)
          : activeMealCategory.startsWith('dishType:')
            ? getRecipeDishType(recipe) === getFilterLabel(activeMealCategory)
          : activeMealCategory.startsWith('benefitType:')
            ? getRecipeBenefitTypes(recipe).includes(getFilterLabel(activeMealCategory))
          : activeMealCategory.startsWith('babyTag:')
            ? recipe.category === 'baby' && recipe.tags.includes(getFilterLabel(activeMealCategory))
          : activeMealCategory.startsWith('pregnancyTag:')
            ? recipe.category === 'pregnancy' && recipe.tags.includes(getFilterLabel(activeMealCategory))
          : activeMealCategory.startsWith('postpartumTag:')
            ? recipe.category === 'postpartum' && recipe.tags.includes(getFilterLabel(activeMealCategory))
          : activeMealCategory.startsWith('pregPostTag:')
            ? ['pregnancy', 'postpartum'].includes(recipe.category) &&
              recipe.tags.includes(getFilterLabel(activeMealCategory))
          : recipe.category === activeMealCategory);
      const matchSearch =
        !keyword ||
        recipe.title.toLowerCase().includes(keyword) ||
        (recipe.ingredients || []).some((ing) => ing.toLowerCase().includes(keyword)) ||
        (recipe.tags || []).some((tag) => tag.toLowerCase().includes(keyword));
      return matchCategory && matchSearch;
    });
  }, [activeMealCategory, favoriteIdSet, searchQuery]);

  const visibleEnd = Math.min(visibleCount, filteredRecipes.length);
  const visibleRecipes = filteredRecipes.slice(0, visibleEnd);
  const visibleRecipeColumns = useMemo(
    () => buildRecipeColumns(visibleRecipes, columnCount),
    [columnCount, visibleRecipes],
  );
  const hasMoreRecipes = visibleEnd < filteredRecipes.length;
  const isDetailedFilterActive =
    activeMealCategory.startsWith('chapter:') ||
    activeMealCategory.startsWith('dishType:') ||
    activeMealCategory.startsWith('benefitType:') ||
    activeMealCategory.startsWith('babyTag:') ||
    activeMealCategory.startsWith('pregnancyTag:') ||
    activeMealCategory.startsWith('postpartumTag:') ||
    activeMealCategory.startsWith('pregPostTag:');
  const detailFilterContext = getDetailFilterContext(activeMealCategory);

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || !hasMoreRecipes) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        setVisibleCount((count) => Math.min(filteredRecipes.length, count + batchSize));
      },
      { rootMargin: '1200px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [batchSize, filteredRecipes.length, hasMoreRecipes, visibleEnd]);

  const selectCategory = (value: string, shouldCloseFilterPanel = false) => {
    setActiveMealCategory(value);
    if (shouldCloseFilterPanel) {
      setIsFilterPanelOpen(false);
    }
  };

  const pickRandomMeal = () => {
    if (filteredRecipes.length === 0) {
      return;
    }

    const randomIndex = Math.floor(Math.random() * filteredRecipes.length);
    setSelectedRecipe(filteredRecipes[randomIndex]);
  };

  const selectedNutrition = selectedRecipe?.nutrition || { protein: 0, carbs: 0, fat: 0 };
  const selectedCalories = Number.isFinite(selectedRecipe?.calories) ? selectedRecipe?.calories : 0;
  const selectedCookTime = selectedRecipe?.cookTime || '未标注';
  const selectedIngredients = selectedRecipe?.ingredients || [];
  const selectedSteps = selectedRecipe?.steps || [];
  const selectedTips = selectedRecipe?.tips || [];

  return (
    <section className="w-full scroll-mt-20" id="recipes">
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-10 md:py-16">
        <div className="text-center mb-8 md:mb-12">
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">食谱分类</h2>
          <p className="text-muted-foreground text-sm md:text-base">按餐次筛选轻食食谱</p>
        </div>

        <div className="flex flex-col gap-4 mb-6">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                id="recipe-search-input"
                ref={searchInputRef}
                type="text"
                placeholder="搜索菜名或食材..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                className="w-full h-10 pl-10 pr-4 bg-card border border-border rounded-full text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all"
              />

              {isSearchFocused && !searchQuery && (
                <div className="absolute top-full left-0 right-0 mt-2 max-h-[min(70vh,420px)] overflow-y-auto bg-card border border-border rounded-2xl shadow-lg p-4 z-10">
                  <p className="text-xs text-muted-foreground mb-3">热门食材推荐</p>
                  <div className="flex flex-wrap gap-2">
                    {RECOMMENDED_KEYWORDS.map((keyword) => (
                      <button
                        key={keyword}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          selectCategory('all', true);
                          setSearchQuery(keyword);
                          setIsSearchFocused(false);
                        }}
                        className="px-3 py-1.5 bg-muted/30 hover:bg-accent hover:text-accent-foreground rounded-full text-sm text-muted-foreground transition-colors"
                      >
                        {keyword}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={pickRandomMeal}
              disabled={filteredRecipes.length === 0}
              className="h-10 sm:w-auto px-4 rounded-full bg-primary text-primary-foreground text-sm font-medium inline-flex items-center justify-center gap-2 hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ShuffleIcon className="w-4 h-4" />
              今天吃点啥
            </button>
          </div>

          <div className="flex gap-2 flex-wrap">
            {Object.values(MEAL_CATEGORY_MAP).map((cat) => (
              <button
                key={cat.value}
                onClick={() => selectCategory(cat.value, true)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                  activeMealCategory === cat.value
                    ? 'bg-accent text-accent-foreground border border-accent/30'
                    : 'bg-muted/30 text-muted-foreground hover:bg-accent/60'
                }`}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {detailFilterContext && (
            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={() => setIsFilterPanelOpen((value) => !value)}
                className={`h-10 w-fit px-4 rounded-full text-sm font-medium inline-flex items-center gap-2 transition-all ${
                  isDetailedFilterActive
                    ? 'bg-accent text-accent-foreground border border-accent/30'
                    : 'bg-muted/30 text-muted-foreground hover:bg-accent/60'
                }`}
                aria-expanded={isFilterPanelOpen}
              >
                {isDetailedFilterActive ? `细分：${getFilterLabel(activeMealCategory)}` : `${detailFilterContext.label}细分`}
                {isFilterPanelOpen ? <ChevronUpIcon className="w-4 h-4" /> : <ChevronDownIcon className="w-4 h-4" />}
              </button>

              <AnimatePresence initial={false}>
                {isFilterPanelOpen && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    transition={{ duration: 0.18 }}
                    className="overflow-hidden"
                  >
                    <div className="border border-border rounded-2xl bg-card/70 p-3 md:p-4">
                      <div className="flex gap-2 flex-wrap">
                        {detailFilterContext.filters.map((tag) => {
                          const value = `${detailFilterContext.prefix}:${tag}`;
                          return (
                            <button
                              key={tag}
                              onClick={() => selectCategory(value, true)}
                              className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${
                                activeMealCategory === value
                                  ? 'bg-accent text-accent-foreground border border-accent/30'
                                  : 'bg-muted/30 text-muted-foreground hover:bg-accent/60'
                              }`}
                            >
                              {tag}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 text-xs md:text-sm text-muted-foreground">
            <span>共 {filteredRecipes.length} 道</span>
          </div>
        </div>

        <motion.div
          key={`${activeMealCategory}-${searchQuery}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="grid grid-cols-2 gap-2 md:grid-cols-3 md:gap-3 lg:grid-cols-4"
        >
          {visibleRecipeColumns.map((column, columnIndex) => (
            <div key={columnIndex} className="flex min-w-0 flex-col gap-2 md:gap-3">
              {column.map(({ recipe, index }) => (
                <VirtualizedRecipeCard
                  key={recipe.id}
                  recipe={recipe}
                  initiallyActive={index < batchSize * 2}
                  isFavorite={favoriteIdSet.has(recipe.id)}
                  onOpen={() => setSelectedRecipe(recipe)}
                  onToggleFavorite={() => toggleFavorite(recipe.id)}
                />
              ))}
            </div>
          ))}
        </motion.div>

        {filteredRecipes.length > 0 && hasMoreRecipes && <div ref={loadMoreRef} className="h-px" aria-hidden="true" />}

        {filteredRecipes.length === 0 && (
          <div className="text-center py-16">
            <p className="text-muted-foreground">没有找到匹配的食谱，试试其他关键词吧</p>
          </div>
        )}
      </div>

      <AnimatePresence>
        {selectedRecipe && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setSelectedRecipe(null)}
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card rounded-2xl shadow-lg max-w-2xl w-full max-h-[85vh] overflow-hidden relative"
            >
              <button
                onClick={() => setSelectedRecipe(null)}
                className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center bg-white/90 backdrop-blur-sm rounded-full hover:bg-accent transition-colors"
                aria-label="关闭食谱详情"
              >
                <XIcon className="w-4 h-4 text-foreground" />
              </button>

              <div className="max-h-[85vh] overflow-y-auto scrollbar-thin">
                <div className="relative">
                  <div
                    className={`relative ${
                      selectedRecipe.imageRatio === 'portrait' ? 'aspect-[16/10]' : 'aspect-[16/9]'
                    }`}
                  >
                    <ResponsiveImage
                      imageKey={getImageKeyFromPath(selectedRecipe.image)}
                      fallbackSrc={selectedRecipe.image}
                      variant="detail"
                      alt={selectedRecipe.title}
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                  </div>
                  <div className="absolute bottom-3 left-4 right-4">
                    <h3 className="text-xl font-bold text-white drop-shadow-sm">
                      {selectedRecipe.title}
                    </h3>
                  </div>
                </div>

                <div className="p-5 md:p-6">
                  <div className="flex flex-wrap gap-2 mb-5">
                    {(selectedRecipe.tags || []).map((tag) => (
                      <span
                        key={tag}
                        className="px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>

                  {selectedRecipe.intro && (
                    <div className="mb-6 rounded-xl bg-primary/5 border border-primary/10 px-4 py-3 text-sm text-foreground/80 leading-relaxed">
                      {selectedRecipe.intro}
                    </div>
                  )}

                  <div className="grid grid-cols-4 gap-3 mb-6">
                    <div className="text-center p-3 bg-muted/30 rounded-xl">
                      <div className="text-lg font-bold text-foreground">{selectedCalories}</div>
                      <div className="text-xs text-muted-foreground">千卡</div>
                    </div>
                    <div className="text-center p-3 bg-primary/10 rounded-xl">
                      <div className="text-lg font-bold text-primary">{selectedNutrition.protein}g</div>
                      <div className="text-xs text-muted-foreground">蛋白质</div>
                    </div>
                    <div className="text-center p-3 bg-warning/10 rounded-xl">
                      <div className="text-lg font-bold text-warning">{selectedNutrition.carbs}g</div>
                      <div className="text-xs text-muted-foreground">碳水</div>
                    </div>
                    <div className="text-center p-3 bg-destructive/10 rounded-xl">
                      <div className="text-lg font-bold text-destructive">{selectedNutrition.fat}g</div>
                      <div className="text-xs text-muted-foreground">脂肪</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
                    <ClockIcon className="w-4 h-4" />
                    <span>烹饪时长：{selectedCookTime}</span>
                  </div>

                  <div className="mb-6">
                    <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                      <span className="w-1 h-4 bg-primary rounded-full" />
                      食材清单
                    </h4>
                    {selectedRecipe.ingredientGroups ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        {[
                          ['主料', selectedRecipe.ingredientGroups.main || []],
                          ['配料', selectedRecipe.ingredientGroups.side || []],
                        ].map(([label, items]) => (
                          <div key={label as string} className="rounded-xl bg-muted/20 p-3">
                            <div className="text-sm font-semibold text-foreground mb-2">{label as string}</div>
                            <div className="space-y-2">
                              {(items as string[]).map((ing, idx) => (
                                <div key={idx} className="flex items-center gap-2 text-sm text-foreground">
                                  <ChevronRightIcon className="w-3 h-3 text-primary shrink-0" />
                                  {ing}
                                </div>
                              ))}
                              {(items as string[]).length === 0 && (
                                <div className="text-sm text-muted-foreground">无</div>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {selectedIngredients.map((ing, idx) => (
                          <div key={idx} className="flex items-center gap-2 text-sm text-foreground">
                            <ChevronRightIcon className="w-3 h-3 text-primary shrink-0" />
                            {ing}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="mb-6">
                    <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                      <span className="w-1 h-4 bg-primary rounded-full" />
                      烹饪步骤
                    </h4>
                    <div className="space-y-3">
                      {selectedSteps.map((step, idx) => (
                        <div key={idx} className="flex gap-3">
                          <span className="shrink-0 w-6 h-6 flex items-center justify-center bg-primary text-primary-foreground text-xs font-bold rounded-full">
                            {idx + 1}
                          </span>
                          <p className="text-sm text-foreground leading-relaxed pt-0.5">{step}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {selectedTips.length > 0 && (
                    <div className="mb-6">
                      <h4 className="font-semibold text-foreground mb-3 flex items-center gap-2">
                        <span className="w-1 h-4 bg-primary rounded-full" />
                        小贴士
                      </h4>
                      <div className="rounded-xl bg-accent/20 px-4 py-3 text-sm text-foreground/85 leading-relaxed space-y-2">
                        {selectedTips.map((tip, idx) => (
                          <p key={idx}>{tip}</p>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-center gap-1 text-xs text-muted-foreground bg-muted/30 rounded-full px-3 py-1.5 w-fit">
                    {selectedRecipe.source}
                  </div>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
