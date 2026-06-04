import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookOpenIcon, ExternalLinkIcon, XIcon } from 'lucide-react';
import ResponsiveImage, { getImageKeyFromPath } from '@/components/ResponsiveImage';
import articles from '@shared/static/data/articles.json';

interface IArticle {
  id: string;
  title: string;
  coverImage: string;
  content: string;
  source: string;
}

const typedArticles = articles as IArticle[];
const container = {
  hidden: {},
  visible: {
    transition: { staggerChildren: 0.08, delayChildren: 0.1 },
  },
};

const item = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: 'easeOut' },
  },
};

function renderMarkdown(text: string) {
  return text.split('\n').map((line, i) => {
    let rendered = line;
    rendered = rendered.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    rendered = rendered.replace(/\*(.+?)\*/g, '<em>$1</em>');
    return (
      <span
        key={i}
        dangerouslySetInnerHTML={{ __html: rendered }}
        className={line.trim() === '' ? 'block h-3' : 'block'}
      />
    );
  });
}

function getArticleSummary(content: string) {
  const plain = content
    .replace(/\*\*(.+?)\*\*/g, '$1')
    .replace(/\*(.+?)\*/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();

  return plain.length > 86 ? `${plain.slice(0, 86)}...` : plain;
}

const ARTICLE_BATCH_SIZE = 8;
const ARTICLE_WINDOW_SIZE = ARTICLE_BATCH_SIZE * 4;

function useArticleColumnCount() {
  const getColumns = () => {
    if (typeof window === 'undefined') return 1;
    if (window.innerWidth >= 1024) return 3;
    if (window.innerWidth >= 768) return 2;
    return 1;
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

export default function ScienceSection() {
  const [selectedArticle, setSelectedArticle] = useState<IArticle | null>(null);
  const [visibleCount, setVisibleCount] = useState(ARTICLE_BATCH_SIZE);
  const loadPreviousRef = useRef<HTMLDivElement>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);
  const columnCount = useArticleColumnCount();
  const visibleEnd = Math.min(visibleCount, typedArticles.length);
  const articleWindowStart = Math.max(0, visibleEnd - ARTICLE_WINDOW_SIZE);
  const visibleArticles = typedArticles.slice(articleWindowStart, visibleEnd);
  const hasMoreArticles = visibleEnd < typedArticles.length;
  const hasPreviousArticles = articleWindowStart > 0;
  const topSpacerHeight = Math.ceil(articleWindowStart / columnCount) * 310;

  useEffect(() => {
    if (selectedArticle) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [selectedArticle]);

  useEffect(() => {
    const node = loadMoreRef.current;
    if (!node || !hasMoreArticles) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        setVisibleCount((count) => Math.min(typedArticles.length, count + ARTICLE_BATCH_SIZE));
      },
      { rootMargin: '1200px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMoreArticles, visibleEnd]);

  useEffect(() => {
    const node = loadPreviousRef.current;
    if (!node || !hasPreviousArticles) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting) return;
        setVisibleCount((count) => Math.max(ARTICLE_BATCH_SIZE, count - ARTICLE_BATCH_SIZE));
      },
      { rootMargin: '900px 0px' },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [articleWindowStart, hasPreviousArticles]);

  return (
    <section className="w-full overflow-x-hidden scroll-mt-20 bg-[hsl(40_30%_97%)]" id="science">
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-10 md:py-16 overflow-x-hidden">
        <div className="text-center mb-10 md:mb-14">
          <div className="inline-flex items-center gap-2 bg-accent/60 text-accent-foreground rounded-full px-4 py-1.5 text-sm font-medium mb-4">
            <BookOpenIcon className="w-4 h-4" />
            科学减脂
          </div>
          <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold text-foreground mb-3">
            营养科普
          </h2>
        </div>

        {topSpacerHeight > 0 && <div aria-hidden="true" style={{ height: topSpacerHeight }} />}
        <div ref={loadPreviousRef} className="h-px" aria-hidden="true" />

        <motion.div
          className="columns-1 md:columns-2 lg:columns-3 gap-3 md:gap-4"
          variants={container}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
        >
          {visibleArticles.map((article, index) => (
            <motion.button
              key={article.id}
              variants={item}
              type="button"
              onClick={() => setSelectedArticle(article)}
              className="group mb-3 md:mb-4 w-full min-w-0 break-inside-avoid text-left bg-card rounded-xl border border-border shadow-sm overflow-hidden hover:shadow-md hover:-translate-y-1 transition-all duration-200 [content-visibility:auto] [contain-intrinsic-size:360px]"
            >
              <div className="aspect-[16/9] bg-muted/30 relative overflow-hidden">
                <ResponsiveImage
                  imageKey={getImageKeyFromPath(article.coverImage)}
                  variant="card"
                  alt={article.title}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute top-3 left-3 bg-primary/90 text-primary-foreground text-xs font-medium rounded-full px-3 py-1">
                  第 {articleWindowStart + index + 1} 篇
                </div>
              </div>

              <div className="p-4 md:p-5">
                <h3 className="text-base md:text-lg font-bold text-foreground mb-2 leading-snug line-clamp-2 break-words [overflow-wrap:anywhere]">
                  {article.title}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed line-clamp-2 break-words [overflow-wrap:anywhere]">
                  {getArticleSummary(article.content)}
                </p>
              </div>
            </motion.button>
          ))}
        </motion.div>

        {typedArticles.length > 0 && hasMoreArticles && <div ref={loadMoreRef} className="h-px" aria-hidden="true" />}
      </div>

      <AnimatePresence>
        {selectedArticle && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden p-3 sm:p-4 bg-black/40 backdrop-blur-sm"
            onClick={() => setSelectedArticle(null)}
          >
            <motion.article
              initial={{ opacity: 0, scale: 0.95, y: 16 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 16 }}
              transition={{ duration: 0.25 }}
              onClick={(e) => e.stopPropagation()}
              className="bg-card rounded-2xl shadow-lg w-full max-w-[calc(100vw-1.5rem)] sm:max-w-3xl max-h-[85vh] overflow-hidden relative"
            >
              <button
                onClick={() => setSelectedArticle(null)}
                className="absolute top-3 right-3 z-10 w-8 h-8 flex items-center justify-center bg-white/90 backdrop-blur-sm rounded-full hover:bg-accent transition-colors"
                aria-label="关闭科普详情"
              >
                <XIcon className="w-4 h-4 text-foreground" />
              </button>

              <div className="max-h-[85vh] overflow-y-auto overflow-x-hidden scrollbar-thin">
                <div className="relative h-[220px] md:aspect-[16/8] md:h-auto md:min-h-[220px] bg-muted/30 overflow-hidden">
                  <ResponsiveImage
                    imageKey={getImageKeyFromPath(selectedArticle.coverImage)}
                    variant="detail"
                    alt={selectedArticle.title}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 to-transparent" />
                  <h3 className="absolute bottom-4 left-5 right-12 text-xl md:text-2xl font-bold text-white drop-shadow-sm leading-snug break-words [overflow-wrap:anywhere]">
                    {selectedArticle.title}
                  </h3>
                </div>

                <div className="min-w-0 p-5 md:p-7 overflow-x-hidden">
                  <div className="max-w-full text-foreground/85 text-sm md:text-base leading-relaxed space-y-2 mb-6 break-words [overflow-wrap:anywhere]">
                    {renderMarkdown(selectedArticle.content)}
                  </div>

                  <div className="flex min-w-0 items-center gap-2 pt-4 border-t border-border/60">
                    <span className="inline-flex max-w-full min-w-0 flex-wrap items-center gap-1 text-xs text-muted-foreground bg-muted/30 rounded-full px-3 py-1 break-words [overflow-wrap:anywhere]">
                      <ExternalLinkIcon className="w-3 h-3" />
                      {selectedArticle.source}
                    </span>
                  </div>
                </div>
              </div>
            </motion.article>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
