import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDownIcon } from 'lucide-react';
import ResponsiveImage from '@/components/ResponsiveImage';

const SITE_NAME = '轻食记';
const SLOGANS = [
  '吃得轻盈，活得自在',
  '每一口都是对身体的温柔',
  '减脂不挨饿，美味与健康兼得',
];

export default function HeroSection() {
  const [currentSlogan, setCurrentSlogan] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlogan((prev) => (prev + 1) % SLOGANS.length);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  const scrollToRecipes = () => {
    window.dispatchEvent(new CustomEvent('litebites:section-request', { detail: { hash: '#recipes' } }));
    const el = document.querySelector('#recipes');
    if (el) {
      const top = Math.max(0, el.getBoundingClientRect().top + window.scrollY - 76);
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  return (
    <section className="w-full relative overflow-hidden scroll-mt-20" id="hero">
      <style>{`
        .hero-bg {
          position: absolute;
          inset: 0;
          z-index: -1;
        }
        .hero-bg::before {
          content: '';
          position: absolute;
          inset: 0;
          background: linear-gradient(
            180deg,
            hsla(150, 30%, 96%, 0.85) 0%,
            hsla(40, 30%, 97%, 0.92) 60%,
            hsla(40, 30%, 97%, 1) 100%
          );
          z-index: 1;
        }
        .hero-bg img {
          width: 100%;
          height: 100%;
          object-fit: cover;
          opacity: 0.15;
        }
        .wave-divider {
          position: absolute;
          bottom: -2px;
          left: 0;
          width: 100%;
          z-index: 2;
        }
      `}</style>

      {/* 背景层 */}
      <div className="hero-bg">
        <ResponsiveImage imageKey="hero-bg" variant="hero" priority alt="轻食健康餐背景" />
      </div>

      {/* 内容区 */}
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 pt-20 pb-32 md:pt-28 md:pb-40 relative z-10">
        <div className="text-center">
          {/* 网站名称 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-block px-4 py-1.5 rounded-full bg-accent text-accent-foreground text-sm font-medium mb-6">
              🥗 个人健康食谱与科普站
            </span>
          </motion.div>

          <motion.h1
            className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-foreground tracking-tight mb-6"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.1 }}
          >
            {SITE_NAME}
          </motion.h1>

          {/* 标语轮播 */}
          <div className="h-16 md:h-20 flex items-center justify-center mb-10">
            <AnimatePresence mode="wait">
              <motion.p
                key={currentSlogan}
                className="text-xl md:text-2xl lg:text-3xl text-muted-foreground font-normal"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.4, ease: 'easeOut' }}
              >
                {SLOGANS[currentSlogan]}
              </motion.p>
            </AnimatePresence>
          </div>

          {/* CTA 按钮 */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.3 }}
          >
            <button
              onClick={scrollToRecipes}
              className="inline-flex items-center gap-2 px-8 py-3.5 rounded-full bg-primary text-primary-foreground font-semibold text-base shadow-sm hover:bg-primary/90 active:bg-primary/80 transition-all duration-200 hover:shadow-md focus:outline-none focus:ring-2 focus:ring-primary/50 focus:ring-offset-2"
            >
              浏览健康食谱
              <ChevronDownIcon className="w-4 h-4" />
            </button>
          </motion.div>
        </div>
      </div>

      {/* 波浪分隔 */}
      <svg
        className="wave-divider"
        viewBox="0 0 1440 80"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        preserveAspectRatio="none"
        style={{ height: '60px' }}
      >
        <path
          d="M0 40C240 80 480 0 720 40C960 80 1200 0 1440 40V80H0V40Z"
          fill="hsl(40 30% 97%)"
        />
      </svg>

      {/* 向下滚动提示 */}
      <motion.div
        className="absolute bottom-20 left-1/2 -translate-x-1/2 z-10"
        animate={{ y: [0, 8, 0] }}
        transition={{ duration: 2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <ChevronDownIcon className="w-6 h-6 text-muted-foreground/60" />
      </motion.div>
    </section>
  );
}
