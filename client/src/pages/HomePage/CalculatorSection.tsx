import React, { useState, useMemo } from 'react';
import { PlusIcon, Trash2Icon, RotateCcwIcon, SearchIcon, ArrowLeftRightIcon } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import foodDb from '@shared/static/data/food-db.json';

interface IFoodItem {
  name: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
}

interface ISelectedFood {
  id: string;
  name: string;
  grams: number;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

const allFoods: IFoodItem[] = foodDb as IFoodItem[];

const CalculatorSection: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedFoods, setSelectedFoods] = useState<ISelectedFood[]>([]);
  const [kcalValue, setKcalValue] = useState('');
  const [kjValue, setKjValue] = useState('');

  const filteredFoods = useMemo(() => {
    if (!searchQuery.trim()) return allFoods;
    return allFoods.filter(f => f.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [searchQuery]);

  const totals = useMemo(() => {
    return selectedFoods.reduce(
      (acc, item) => ({
        calories: acc.calories + item.calories,
        protein: acc.protein + item.protein,
        carbs: acc.carbs + item.carbs,
        fat: acc.fat + item.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }, [selectedFoods]);

  const handleSelectFood = (food: IFoodItem) => {
    const newItem: ISelectedFood = {
      id: `${food.name}-${Date.now()}`,
      name: food.name,
      grams: 100,
      calories: food.caloriesPer100g,
      protein: food.proteinPer100g,
      carbs: food.carbsPer100g,
      fat: food.fatPer100g,
    };
    setSelectedFoods(prev => [...prev, newItem]);
    setSearchQuery('');
    setShowDropdown(false);
  };

  const handleGramsChange = (id: string, grams: number) => {
    setSelectedFoods(prev =>
      prev.map(item => {
        if (item.id !== id) return item;
        const food = allFoods.find(f => f.name === item.name);
        if (!food) return item;
        const ratio = grams / 100;
        return {
          ...item,
          grams,
          calories: Math.round(food.caloriesPer100g * ratio),
          protein: Math.round(food.proteinPer100g * ratio * 10) / 10,
          carbs: Math.round(food.carbsPer100g * ratio * 10) / 10,
          fat: Math.round(food.fatPer100g * ratio * 10) / 10,
        };
      })
    );
  };

  const handleRemove = (id: string) => {
    setSelectedFoods(prev => prev.filter(item => item.id !== id));
  };

  const handleReset = () => {
    setSelectedFoods([]);
    setSearchQuery('');
  };

  const formatEnergy = (value: number) => {
    return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, '');
  };

  const handleKcalChange = (value: string) => {
    setKcalValue(value);
    if (value.trim() === '') {
      setKjValue('');
      return;
    }

    const numericValue = Math.max(0, Number(value));
    if (Number.isNaN(numericValue)) return;
    setKjValue(formatEnergy(numericValue * 4.184));
  };

  const handleKjChange = (value: string) => {
    setKjValue(value);
    if (value.trim() === '') {
      setKcalValue('');
      return;
    }

    const numericValue = Math.max(0, Number(value));
    if (Number.isNaN(numericValue)) return;
    setKcalValue(formatEnergy(numericValue / 4.184));
  };

  return (
    <section className="w-full scroll-mt-20" id="calculator">
      <style>{`
        .calculator-section {
          position: relative;
        }
        .dropdown-menu {
          position: absolute;
          z-index: 50;
          max-height: 240px;
          overflow-y: auto;
        }
      `}</style>

      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-6 md:py-10">
        {/* Section Header */}
        <div className="text-center mb-8 md:mb-12">
          <span className="inline-block px-4 py-1.5 rounded-full bg-accent text-accent-foreground text-sm font-medium mb-3">
            实用工具
          </span>
          <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-3">
            食材热量查询
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            选择食材并输入分量，实时计算热量与营养数据，支持多食材累计
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 md:gap-8">
          {/* Left: Input Area */}
          <div className="lg:col-span-3">
            <div className="bg-card rounded-2xl border border-border shadow-sm p-5 md:p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">添加食材</h3>

              {/* Search Input with Dropdown */}
              <div className="relative mb-4">
                <SearchIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="text"
                  placeholder="搜索食材名称，如鸡胸肉、西兰花..."
                  value={searchQuery}
                  onChange={e => {
                    setSearchQuery(e.target.value);
                    setShowDropdown(true);
                  }}
                  onFocus={() => setShowDropdown(true)}
                  className="pl-10 h-11 rounded-xl border-border focus:ring-primary/30 focus:border-primary"
                />
                {showDropdown && filteredFoods.length > 0 && (
                  <div className="dropdown-menu w-full mt-2 bg-card border border-border rounded-xl shadow-md">
                    {filteredFoods.slice(0, 8).map(food => (
                      <button
                        key={food.name}
                        onClick={() => handleSelectFood(food)}
                        className="w-full text-left px-4 py-2.5 hover:bg-accent hover:text-accent-foreground transition-colors text-sm text-foreground border-b border-border last:border-b-0"
                      >
                        <span className="font-medium">{food.name}</span>
                        <span className="ml-2 text-muted-foreground">
                          {food.caloriesPer100g} kcal/100g
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Foods List */}
              {selectedFoods.length === 0 ? (
                <div className="text-center py-10 text-muted-foreground">
                  <p className="text-sm">点击上方搜索框添加食材</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {selectedFoods.map(item => (
                    <div
                      key={item.id}
                      className="flex flex-col sm:flex-row sm:items-center gap-3 p-4 bg-muted/30 rounded-xl border border-border"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground text-sm">{item.name}</p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="text-xs text-muted-foreground whitespace-nowrap">克数</label>
                        <Input
                          type="number"
                          min="0"
                          value={item.grams}
                          onChange={e => handleGramsChange(item.id, Math.max(0, Number(e.target.value)))}
                          className="w-20 h-9 rounded-lg text-sm"
                        />
                        <span className="text-xs text-muted-foreground whitespace-nowrap">
                          g · <span className="font-medium text-primary">{item.calories} kcal</span>
                        </span>
                        <button
                          onClick={() => handleRemove(item.id)}
                          className="p-1.5 rounded-full hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                          aria-label="删除"
                        >
                          <Trash2Icon className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Reset Button */}
              {selectedFoods.length > 0 && (
                <div className="mt-4 pt-4 border-t border-border">
                  <Button
                    variant="ghost"
                    onClick={handleReset}
                    className="w-full h-10 rounded-xl text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                  >
                    <RotateCcwIcon className="w-4 h-4 mr-2" />
                    清空重置
                  </Button>
                </div>
              )}
            </div>
          </div>

          {/* Right: Results Area */}
          <div className="lg:col-span-2">
            <div className="sticky top-24 space-y-5">
              <div className="bg-card rounded-2xl border border-border shadow-sm p-5 md:p-6">
                <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                  <ArrowLeftRightIcon className="w-4 h-4 text-primary" />
                  热量单位换算
                </h3>

                <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                  <label className="min-w-0">
                    <span className="mb-1.5 block text-xs text-muted-foreground">大卡 (kcal)</span>
                    <Input
                      type="number"
                      min="0"
                      inputMode="decimal"
                      placeholder="100"
                      value={kcalValue}
                      onChange={e => handleKcalChange(e.target.value)}
                      className="h-10 rounded-xl text-sm"
                    />
                  </label>
                  <ArrowLeftRightIcon className="mb-3 h-4 w-4 text-primary" />
                  <label className="min-w-0">
                    <span className="mb-1.5 block text-xs text-muted-foreground">千焦 (kJ)</span>
                    <Input
                      type="number"
                      min="0"
                      inputMode="decimal"
                      placeholder="418.4"
                      value={kjValue}
                      onChange={e => handleKjChange(e.target.value)}
                      className="h-10 rounded-xl text-sm"
                    />
                  </label>
                </div>
                <p className="mt-3 text-center text-xs text-muted-foreground">1 大卡 = 4.184 千焦</p>
              </div>

              {selectedFoods.length > 0 && (
                <div className="bg-card rounded-2xl border border-border shadow-sm p-5 md:p-6">
                  <h3 className="text-lg font-semibold text-foreground mb-5">营养总计</h3>

                  <div className="space-y-4">
                    {/* Total Calories */}
                    <div className="text-center p-4 bg-gradient-to-br from-primary/10 to-accent/10 rounded-xl">
                      <p className="text-sm text-muted-foreground mb-1">总热量</p>
                      <p className="text-3xl font-bold text-primary">{totals.calories}</p>
                      <p className="text-xs text-muted-foreground mt-1">千卡 (kcal)</p>
                    </div>

                    {/* Nutrition Breakdown */}
                    <div className="grid grid-cols-3 gap-3">
                      <div className="text-center p-3 bg-muted/30 rounded-xl">
                        <p className="text-xs text-muted-foreground mb-1">蛋白质</p>
                        <p className="text-lg font-semibold text-foreground">{totals.protein}g</p>
                      </div>
                      <div className="text-center p-3 bg-muted/30 rounded-xl">
                        <p className="text-xs text-muted-foreground mb-1">碳水</p>
                        <p className="text-lg font-semibold text-foreground">{totals.carbs}g</p>
                      </div>
                      <div className="text-center p-3 bg-muted/30 rounded-xl">
                        <p className="text-xs text-muted-foreground mb-1">脂肪</p>
                        <p className="text-lg font-semibold text-foreground">{totals.fat}g</p>
                      </div>
                    </div>

                    {/* Food Count */}
                    <div className="flex items-center justify-between text-xs text-muted-foreground pt-2 border-t border-border">
                      <span>共 {selectedFoods.length} 种食材</span>
                      <span>按100g标准换算</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default CalculatorSection;
