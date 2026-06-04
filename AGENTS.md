- **场景类型**: <scene_type>prototype-app</scene_type>
- **主题偏好**: light
- **界面语言**: zh-CN

# 减脂健康餐响应式网站 - 需求拆解文档

## 产品概述

- **产品类型**: 响应式单页网站（个人内容展示与工具站）
- **场景类型**: <scene_type>prototype-app</scene_type>
- **目标用户**: 个人自用（减脂爱好者/自媒体内容创作者），追求极简维护与清新视觉
- **核心价值**: 提供零代码、纯静态的减脂食谱与科普展示平台，支持手机/电脑直接替换图文更新，内置轻量级热量计算工具
- **界面语言**: 中文
- **主题偏好**: 浅色（薄荷绿 + 米白色，有机流畅设计）
- **导航模式**: 锚点导航 `#anchor`（单页应用结构）

---

## 页面结构总览

> **说明**：本项目为单页静态网站（交付为单 `index.html` 文件），通过顶部锚点导航实现区块平滑滚动。以下为页面区块划分。

**页面文件**: `HomePage.tsx`（实际交付合并为单HTML文件）

| 区块名称 | 锚点 | 区块说明 |
|---------|------|---------|
| 首屏/Hero | `#hero` | 网站名称、标语展示、视觉引导区 |
| 食谱分类 | `#recipes` | 搜索框、餐别标签筛选、食谱卡片网格列表 |
| 营养科普 | `#science` | 科普短文列表、图文混排、来源标注区 |
| 热量查询 | `#calculator` | 简易热量计算器交互模块 |
| 页脚 | `#footer` | 版权信息、更新提示、快捷返回导航 |

---

## 导航配置

> **说明**：此表为导航生成的数据源，路由需与页面结构总览一致

- **导航布局**: Topbar（顶部固定，移动端折叠为汉堡菜单）
- **导航项**（锚点跳转）:
  | 导航文字 | 锚点 |
  |---------|------|
  | 首页 | `#hero` |
  | 食谱分类 | `#recipes` |
  | 营养科普 | `#science` |
  | 食材热量查询 | `#calculator` |

---

## 功能列表

> **说明**：每个页面/区块的功能点，供页面生成使用

- **页面/区块**: 首屏/Hero (`#hero`)
  - **页面目标**: 建立品牌认知，传递清新治愈的减脂生活理念
  - **功能点**:
    - **品牌展示**: 动态展示3组预设标语与名称（支持后续替换）
    - **视觉引导**: 主视觉区放置占位图（标注「替换为抖音/小红书保存的实拍图」）
    - **快速跳转**: 提供向下滚动至食谱区的视觉提示（箭头动画）
    - **响应式适配**: 桌面端横向排版，移动端垂直堆叠，保持大量留白

- **页面/区块**: 食谱分类 (`#recipes`)
  - **页面目标**: 高效展示减脂食谱，支持按场景筛选与详情查看
  - **功能点**:
    - **标签筛选**: 提供早餐/午餐/晚餐/加餐标签，点击即时过滤卡片
    - **搜索过滤**: 输入框支持按菜名/食材关键词实时匹配
    - **卡片网格**: 自适应网格布局，兼容小红书方图(1:1)与抖音竖图(9:16)比例
    - **详情弹窗**: 点击卡片触发模态框，展示完整食材、步骤、热量数据及来源标注位
    - **数据占位**: 内置12套示例食谱JSON结构，所有字段预留「来源：抖音/小红书 @昵称」输入位

- **页面/区块**: 营养科普 (`#science`)
  - **页面目标**: 传递科学减脂知识，强化内容专业性与自媒体属性
  - **功能点**:
    - **短文列表**: 垂直流式布局展示4篇科普短文，支持图文混排
    - **来源标注**: 每篇文章底部固定显示「来源：抖音/小红书」及博主昵称字段
    - **阅读体验**: 优化移动端阅读行高与字号，采用圆角卡片+浅灰背景区分区块
    - **内容扩展**: 预留HTML注释标记，方便用户直接复制粘贴新增文章模块

- **页面/区块**: 热量查询 (`#calculator`)
  - **页面目标**: 提供轻量级热量估算工具，提升网站实用价值
  - **功能点**:
    - **食材选择**: 下拉/输入常见减脂食材（鸡胸肉、西兰花、糙米等）
    - **分量输入**: 支持克数(g)输入，实时联动计算热量/蛋白质/碳水/脂肪
    - **结果展示**: 卡片式输出计算结果，支持添加多食材累计总热量
    - **本地重置**: 一键清空当前计算记录，恢复初始状态

- **页面/区块**: 页脚 (`#footer`)
  - **页面目标**: 提供版权信息与极简操作指引
  - **功能点**:
    - **更新提示**: 醒目提示「本站为纯静态，双击HTML即可本地运行与修改」
    - **版权标注**: 预留网站名称、创建日期、自媒体素材来源声明
    - **返回顶部**: 悬浮或固定按钮，点击平滑滚动至 `#hero`

---

## 数据共享配置

> **说明**：所有数据直接内嵌于 `<script>` 标签的 JS 对象中，方便零代码替换。以下为数据结构定义。

| 存储键名 | 数据说明 | 使用页面 |
|---------|---------|---------|
| `__global_site_config` | 网站基础配置（名称、标语、主题色），类型为 `ISiteConfig` | 首屏/Hero |
| `__global_recipes` | 食谱数据列表，类型为 `IRecipe[]` | 食谱分类 |
| `__global_articles` | 科普短文列表，类型为 `IArticle[]` | 营养科普 |
| `__global_food_db` | 食材热量基础数据库，类型为 `IFoodItem[]` | 热量查询 |

```ts
interface ISiteConfig {
  siteName: string;
  slogans: string[]; // 预留3组标语
  theme: { primary: string; background: string; text: string; };
}

interface IRecipe {
  id: string;
  title: string;
  category: 'breakfast' | 'lunch' | 'dinner' | 'snack';
  image: string; // 支持本地路径或网络链接
  imageRatio: 'square' | 'portrait'; // 适配方图或竖图
  calories: number; // 千卡
  nutrition: { protein: number; carbs: number; fat: number; };
  cookTime: string; // 烹饪时长，如 "15分钟"
  ingredients: string[];
  steps: string[];
  source: string; // 预留：来源：抖音/小红书 @昵称
}

interface IArticle {
  id: string;
  title: string;
  coverImage: string;
  content: string; // 支持HTML片段或纯文本
  source: string; // 预留：来源标注位
}

interface IFoodItem {
  name: string;
  caloriesPer100g: number;
  proteinPer100g: number;
  carbsPer100g: number;
  fatPer100g: number;
}

-------

# UI 设计指南

> **场景类型**: <scene_type>prototype-app</scene_type>（应用架构设计）
> **确认检查**: 本指南适用于可交互的单页展示与工具网站。产出物为纯静态 HTML+Tailwind+JS，通过锚点导航与模态弹窗实现交互，无后端依赖。

> ℹ️ Section 1-2 为设计意图与决策上下文。Code agent 实现时以 Section 3 及之后的具体参数为准。

## 1. Design Archetype (设计原型)

### 1.1 内容理解
- **目标用户**: 减脂爱好者/自媒体内容创作者（个人自用），追求低维护成本与高视觉舒适度
- **核心目的**: 零代码展示食谱与科普内容，提供轻量级热量计算工具，建立清新治愈的个人品牌感
- **期望情绪**: 轻松、治愈、生活化、清晰可控
- **需避免的感受**: 医疗感过重、数据冰冷、布局拥挤、操作复杂

### 1.2 设计语言
- **Aesthetic Direction**: 现代简约轻食风 + 有机流畅排版。以柔和的几何形态承载自媒体生活化内容，强调“呼吸感”与“自然触感”
- **Visual Signature**: 
  1. 全局大圆角（`rounded-2xl` / `rounded-full`）消除尖锐边界，呼应食物与生活的柔和感
  2. 米白暖调基底 + 薄荷绿主色，营造低饱和、高舒适度的视觉环境
  3. 卡片采用 `shadow-sm` 微悬浮层级，配合充足内边距，避免信息压迫
  4. 适配 1:1 与 9:16 图片比例的弹性网格，保留自媒体原生质感
- **Emotional Tone**: 清新治愈（低对比度色彩过渡 + 充裕留白，传递“健康饮食是愉悦日常”的心理暗示）
- **Design Style**: `Soft Blocks 柔色块` + 有机圆润感 — 轻食主题需亲和力，柔色块重叠与圆润几何能完美承载生活化图文排版
- **Application Type**: Tool / Content SPA（单页锚点滚动，无持久侧边栏，聚焦内容流与轻量工具）

## 2. Design Principles (设计理念)
1. **内容即主角，界面退居其次**：UI 仅提供清晰的容器与引导，绝不抢夺实拍图与食谱文字的视觉焦点
2. **零摩擦维护体验**：所有数据与图片路径集中管理于 `<script>` 顶层对象，DOM 结构通过 JS 动态渲染，用户修改数据即更新全站
3. **弹性适配自媒体比例**：卡片网格采用 `aspect-ratio` 容器自适应方图/竖图，避免裁剪失真，保留抖音/小红书原生构图
4. **工具轻量化**：热量计算器以“输入-即时反馈”为核心，摒弃复杂表单，采用卡片式结果堆叠，降低认知负担
5. **一致的生活化隐喻**：圆角、柔光、暖调贯穿始终，交互反馈（hover/active）采用微位移与透明度变化，模拟“轻触实体卡片”的自然手感

## 3. Color System (色彩系统)

> 基于内容理解推导配色方案，确保整体协调。
> **⚠️ App 场景配色规则**：App 子场景**禁止使用**共用预设配色方案库中的 7 个方案。App 必须根据产品定位、品牌特征和目标用户自主设计完整配色体系，参考「配色基础原则」中的衍生规则从基础色推导。

**配色设计理由**：用户明确指定「薄荷绿+米白色」，推导时以薄荷绿为行动标识，米白为承载基底。通过降低饱和度与提高明度，确保长时间阅读不疲劳，同时保持清新治愈的轻食调性。

### 3.1 主题颜色

> **App 场景约束**：当 Application Type = App 时，`primary` 与 `accent` 必须遵循「App 场景 Primary / Accent 映射规则」及差异阈值要求，避免主色与强调色过于接近。

| 角色 | CSS 变量 | Tailwind Class | HSL 值 | 设计说明 |
|-----|---------|----------------|--------|---------|
| bg | `--background` | `bg-background` | `hsl(40 30% 97%)` | 米白暖调，营造温馨生活氛围，减少纯白刺眼感 |
| surface | `--card` | `bg-card` | `hsl(0 0% 100%)` | 纯白卡片，与背景形成微妙层次，突出内容 |
| text | `--foreground` | `text-foreground` | `hsl(30 10% 15%)` | 暖调深灰，替代纯黑，阅读更柔和 |
| textMuted | `--muted-foreground` | `text-muted-foreground` | `hsl(30 5% 45%)` | 中性灰，用于标签、次要说明、来源标注 |
| primary | `--primary` | `bg-primary` | `hsl(150 50% 45%)` | 薄荷绿主色，用于 CTA、激活态、关键高亮 |
| primary-foreground | `--primary-foreground` | `text-primary-foreground` | `hsl(0 0% 100%)` | 主交互文字色，白字保证对比度 |
| accent | `--accent` | `bg-accent` | `hsl(150 30% 94%)` | 浅薄荷绿，用于 hover/focus/筛选标签激活背景 |
| accent-foreground | `--accent-foreground` | `text-accent-foreground` | `hsl(150 40% 25%)` | accent 区域文字色，深绿保证可读性 |
| border | `--border` | `border-border` | `hsl(30 15% 90%)` | 浅暖灰边框，划分区块不抢视觉 |

> **Color Token 语义速查（供 code agent 参考）**:
> - `primary` → 主行动：按钮填充、激活态高亮、关键操作 CTA
> - `accent` → 状态反馈：Ghost/Outline 按钮 hover、DropdownMenu focus、Toggle 激活、Skeleton 占位背景
> - `muted` → 静态非交互：禁用态背景、次级说明背景、占位文字色（`text-muted-foreground`）
> - **选择原则**：用户"可以点击" → primary；交互"正在发生" → accent；内容"不可操作" → muted

### 3.2 Sidebar 颜色（仅当使用 Sidebar 导航时定义）
> 本场景采用 Topbar 导航，无需定义 Sidebar 颜色。

### 3.2.1 Topbar 颜色（仅当使用 Topbar 导航时参考）
- Topbar 背景使用 `hsl(0 0% 100%)`（纯白），底部添加 `border-b border-border` 区分内容区
- 文字色使用 `text-foreground`，激活态链接使用 `text-primary`
- 移动端折叠菜单背景同 Topbar，确保视觉连贯

### 3.3 语义颜色（可选）
| 用途 | HSL 值 | 说明 |
|-----|--------|------|
| 热量/正向 | `hsl(150 50% 45%)` | 复用 primary，保持清新感 |
| 警告/高热量 | `hsl(35 80% 55%)` | 暖橙，用于热量偏高提示 |
| 错误/无效输入 | `hsl(0 65% 55%)` | 柔和红，表单验证反馈 |

## 4. Typography (字体排版)
- **Heading**: `system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`
- **Body**: `system-ui, -apple-system, "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif`
- **字体导入**: 使用系统字体栈，禁止引入 Google Fonts（确保本地双击秒开，零网络依赖）
- **字重策略**: 标题 `font-bold` / `font-extrabold`，正文 `font-normal`，标签 `font-medium`，营造清晰层级

## 5. Global Layout Structure (全局布局结构)

### 5.1 Page Content Zones (页面区块配置)

> ⚠️ **全局统一规则**：以下参数为所有页面共享的**唯一**内容区定义。禁止按页面拆分、禁止为不同页面定义不同的 max-w。
> 禁止使用 `max-w-full` 或 `w-full` 作为内容区最大宽度（大屏溢出风险，违反全局布局契约）。

**Standard Content Zone（全页面统一）**:
- **Maximum Width**: `max-w-6xl`（适配图文混排与多列卡片网格，保持桌面端开阔视野）
- **Padding**: `px-4 md:px-6 lg:px-8 py-6 md:py-10`（移动端紧凑，桌面端充裕）
- **Alignment**: `mx-auto`
- **Vertical Spacing**: `gap-8` / `space-y-16`（区块间保持 8px 倍数一致性，营造呼吸感）

**宽内容溢出策略**：当页面内某个组件（如多列表格、甘特图）超出 Standard Content Zone 宽度时，在该组件外层使用 `overflow-x-auto` 实现横向滚动，禁止为此放大容器 max-w。

**Hero/Banner 区块**（如适用）:
- **Width**: `w-full`（仅背景可全宽，内部文字内容仍受 Standard Content Zone 的 max-w 约束）
- **Padding**: `0`
- **Background**: `bg-gradient-to-b from-[hsl(150_30%_96%)] to-[hsl(40_30%_97%)]`（顶部浅薄荷渐变过渡至米白背景）

## 6. Visual Effects & Motion (视觉效果与动效)

- **Header/Hero 视觉方案**: 顶部浅薄荷渐变 + 底部柔和波浪曲线（SVG path）过渡至内容区，营造“自然流淌”的视觉引导
- **装饰手法**: 卡片顶部 3px 浅薄荷色条（`border-t-3 border-primary/30`），来源标注位使用 `text-xs` + 胶囊背景，保持自媒体属性不喧宾夺主
- **圆角**: `rounded-2xl`（内容卡片、弹窗、计算器结果区），`rounded-full`（按钮、标签筛选、头像占位）
- **阴影**: `shadow-sm` 默认卡片悬浮，`shadow-md` hover 态，`shadow-lg` 弹窗模态框
- **复杂背景文字处理**:
  - 渐变背景: 文字使用 `text-foreground`，渐变最浅区域对比度 ≥ 4.5:1
  - 图片背景: 占位图区域添加 `bg-muted/10` 半透明底板，文字叠加时使用 `drop-shadow-sm`
  - 有色背景: 明确指定文字颜色 HSL 值，如标签激活态文字 `text-accent-foreground`

### 6.1 动效意图

> 本节只声明动效意图（what / why），不提供实现细节（how）；禁止输出 `@keyframes` / cubic-bezier 字符串 / 完整 CSS 声明 / 具体实现技术选型。

- **整体动效风格**: 克制、短促、以 opacity + 微位移为主，模拟“轻触实体”的自然反馈
- **页面入场**: 无全局入场动画，首屏内容直接渲染，确保本地双击即看
- **滚动揭示**: 区块随滚动进入视口时，卡片以轻微上移（约 8px）+ 淡入方式依次出现，节奏从容（约 300ms），避免视觉跳跃
- **列表项动效 · 变更模式**: `增量增删` / `整批替换`（筛选标签切换时，卡片网格整体淡出后新结果淡入）
- **列表项动效 · 意图**: 过滤操作后，匹配卡片以 stagger 序列依次入场（间隔 40ms），强化“筛选生效”的心理确认
- **对话框/弹层**: 点击食谱卡片触发模态框，背景遮罩淡入，内容区轻微缩放（0.95→1）+ 上移淡入；关闭时反向退场，速度略快于入场
- **关键交互微动效**: 按钮按下时轻微下沉（1px）+ 阴影收缩；计算器结果更新时数字区域轻微闪烁（opacity 0.7→1）提示数据刷新

## 7. Components (组件指南)

> **必须引用 Color System 中的颜色角色**（如 `primary`、`accent`、`border`）
> 每个组件需定义 Default/Hover/Active/Focus/Disabled 状态

### Buttons
- **Primary**: 背景 `bg-primary` / 文字 `text-primary-foreground` / Hover `bg-primary/90` / Active `bg-primary/80` / Focus `ring-2 ring-primary/50 ring-offset-2` / Disabled `bg-primary/40 cursor-not-allowed`
- **Secondary**: 背景 `bg-card` / 边框 `border-border` / 文字 `text-foreground` / Hover `bg-accent border-accent` / Active `bg-accent/80` / Focus `ring-2 ring-accent/50` / Disabled `bg-muted/50 text-muted-foreground`
- **Ghost**: 背景 `transparent` / 文字 `text-foreground` / Hover `bg-accent text-accent-foreground` / Active `bg-accent/80` / Focus `ring-2 ring-accent/50` / Disabled `text-muted-foreground`

### Form Elements
- **输入框**: 背景 `bg-card` / 边框 `border-border` / Focus `ring-2 ring-primary/30 border-primary` / Placeholder `text-muted-foreground`
- **下拉选择**: 同输入框基础样式，展开菜单使用 `bg-card shadow-md rounded-xl`，选项 Hover `bg-accent`
- **滑块/范围输入**（计算器用）: 轨道 `bg-muted`，进度条 `bg-primary`，滑块 `bg-primary shadow-sm`，Hover `scale-105`

### Cards (食谱/科普/计算器结果)
- **背景**: `bg-card` / **边框**: `border border-border` / **圆角**: `rounded-2xl` / **阴影**: `shadow-sm`
- **Hover**: `shadow-md -translate-y-1 transition-all duration-200`
- **内部结构**: 图片区 `aspect-[4/5]` 或 `aspect-square` + 内容区 `p-4 md:p-5`
- **来源标注位**: 底部 `flex items-center gap-1 text-xs text-muted-foreground bg-muted/30 rounded-full px-2 py-0.5`

### Tags / Filters (餐别筛选)
- **Default**: 背景 `bg-muted/30` / 文字 `text-muted-foreground` / 圆角 `rounded-full`
- **Active**: 背景 `bg-accent` / 文字 `text-accent-foreground` / 边框 `border border-accent/30`
- **Hover**: `bg-accent/60`
- **Focus**: `ring-2 ring-primary/30`

### Modal / Dialog (食谱详情弹窗)
- **遮罩**: `bg-black/40 backdrop-blur-sm`
- **容器**: `bg-card rounded-2xl shadow-lg max-w-2xl w-full mx-auto p-6`
- **关闭按钮**: 右上角 `Ghost` 样式，Hover `bg-accent`
- **内容区**: 滚动条 `scrollbar-thin scrollbar-thumb-muted scrollbar-track-transparent`

## 8. Flexibility Note (灵活性说明)

> **一致性优先原则**：单页应用（SPA）中，所有区块必须使用相同的核心参数（最大宽度、容器边距、圆角、阴影等），确保整体设计语言统一。
>
> **允许的微调范围**（code agent 可自行判断）：
> - 响应式断点适配（如移动端边距可减小至 `px-4`，卡片网格列数自动降级为单列）
> - 区块内部的局部间距（如科普短文段落间距 `space-y-4`）
> - 图片占位符比例（`aspect-square` 或 `aspect-[9/16]` 根据实际素材切换，容器自适应不裁剪）
>
> **禁止的随意变更**：
> - ❌ 不同区块使用不同的圆角半径（如卡片 `rounded-lg` 但弹窗 `rounded-3xl`）
> - ❌ 不同区块使用不同的主色调或阴影深度
> - ❌ 破坏 `max-w-6xl` 统一内容边界，导致大屏内容贴边或无限拉伸

## 9. Signature & Constraints (设计签名与禁区)

### DO (视觉签名)
1. **统一大圆角容器**: 全局卡片/弹窗/计算器模块严格使用 `rounded-2xl`，按钮/标签使用 `rounded-full`
2. **浅薄荷绿行动标识**: 所有可点击主操作使用 `bg-[hsl(150_50%_45%)]`，配合 `text-white` 与微阴影，形成清晰视觉锚点
3. **米白暖调基底**: 页面背景 `bg-[hsl(40_30%_97%)]` 替代纯白，配合卡片纯白 `bg-[hsl(0_0%_100%)]` 形成柔和层级
4. **弹性图片容器**: 食谱卡片图片区使用 `aspect-ratio` + `object-cover`，预留 1:1 与 9:16 双模式切换注释，保留自媒体原生比例
5. **结构化来源标注**: 每篇食谱/科普底部固定 `text-xs` 胶囊标签，背景 `bg-muted/30`，文字 `text-muted-foreground`，明确自媒体属性

### DON'T (禁止做法)
> 通用约束参见「通用约束」。以下为 Prototype 特有：
- ❌ 使用 Tailwind 预设色板（如 `bg-green-500`、`text-gray-600`）替代设计系统定义的 HSL 语义色
- ❌ 在卡片内部使用复杂渐变或霓虹色，破坏轻食清新调性
- ❌ 将热量计算器设计为多步骤表单，必须保持单页输入-即时反馈的轻量模式
- ❌ 隐藏或弱化「来源：抖音/小红书」标注位，该字段必须视觉可见且易于替换
- ❌ 使用固定高度 `h-xxx` 限制内容区，必须采用流式布局与 `min-h` 保证长文本/多步骤食谱的完整展示