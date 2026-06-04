import React from 'react';
import { ArrowUpIcon, HeartIcon } from 'lucide-react';

export default function FooterSection() {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <section className="w-full bg-gradient-to-t from-[hsl(150_20%_95%)] to-[hsl(40_30%_97%)] border-t border-[hsl(30_15%_90%)]">
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-10 md:py-14">
        <div className="text-center space-y-3">
          <div className="flex items-center justify-center gap-1.5 text-sm text-[hsl(30_5%_45%)]">
            <span>用</span>
            <HeartIcon className="w-3.5 h-3.5 text-red-500 fill-red-500" />
            <span>制作</span>
            <span className="mx-2 text-[hsl(30_15%_85%)]">|</span>
            <span>减脂健康餐</span>
            <span className="mx-2 text-[hsl(30_15%_85%)]">©</span>
            <span>{new Date().getFullYear()}</span>
          </div>
          <p className="text-xs text-[hsl(30_5%_55%)]">
            食谱与科普内容为轻食主题整理，来源见各条目；请根据个人体质和实际食材调整。
          </p>
          <p className="text-xs text-[hsl(30_5%_55%)]">
            本站仅供个人学习与交流使用，如有侵权请联系删除。
          </p>
        </div>

        <div className="flex justify-center mt-8">
          <button
            onClick={scrollToTop}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[hsl(150_50%_45%)] text-white text-sm font-medium shadow-sm hover:bg-[hsl(150_50%_40%)] active:scale-[0.97] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[hsl(150_50%_45%)] focus:ring-offset-2 focus:ring-offset-[hsl(40_30%_97%)]"
            aria-label="返回顶部"
          >
            <ArrowUpIcon className="w-4 h-4" />
            <span>返回顶部</span>
          </button>
        </div>
      </div>
    </section>
  );
}
