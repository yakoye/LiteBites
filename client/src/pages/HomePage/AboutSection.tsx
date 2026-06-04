import React from 'react';
import { HeartIcon, MailIcon, SparklesIcon } from 'lucide-react';

export default function AboutSection() {
  return (
    <section className="w-full scroll-mt-20 bg-[hsl(150_22%_96%)] border-t border-[hsl(150_18%_88%)]" id="about">
      <div className="max-w-6xl mx-auto px-4 md:px-6 lg:px-8 py-10 md:py-16">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-8 lg:gap-12 items-start">
          <div>
            <div className="inline-flex items-center gap-2 bg-white/70 text-primary rounded-full px-4 py-1.5 text-sm font-medium mb-4">
              <SparklesIcon className="w-4 h-4" />
              关于本站
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-4">
              把中式轻食整理成更容易坚持的日常菜单
            </h2>
            <p className="text-muted-foreground leading-relaxed mb-4">
              LiteBites 是一个个人轻食食谱与营养科普小站，主要整理适合中国家庭日常操作的清蒸、炖煮、凉拌、少油快炒和轻量备餐思路。
            </p>
            <p className="text-muted-foreground leading-relaxed">
              网站内容会优先保留有真实食材、有清楚做法、能作为一餐参考的菜谱；营养数据用于辅助比较，实际饮食仍建议按个人体质、运动量和食材情况调整。
            </p>
          </div>

          <div className="bg-white/75 border border-white/80 rounded-2xl p-5 md:p-6 shadow-sm">
            <h3 className="text-lg font-bold text-foreground mb-4">联系与支持</h3>
            <div className="space-y-3">
              <a
                href="mailto:hello@litebites.site"
                className="flex items-center justify-between gap-3 rounded-xl bg-[hsl(150_20%_97%)] px-4 py-3 text-sm text-foreground hover:bg-accent/60 transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <MailIcon className="w-4 h-4 text-primary" />
                  联系作者
                </span>
                <span className="text-muted-foreground">hello@litebites.site</span>
              </a>
              <div className="rounded-xl bg-[hsl(0_65%_98%)] px-4 py-3 text-sm text-foreground">
                <div className="flex items-center gap-2 font-medium mb-1">
                  <HeartIcon className="w-4 h-4 text-red-500 fill-red-500" />
                  打赏作者
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  喜欢这个小站的话，可以在后续页面中补充收款码或赞赏入口，支持作者继续整理更多中式轻食内容。
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
