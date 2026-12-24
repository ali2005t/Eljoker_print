import { WHY_US_ITEMS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { Reveal } from './Reveal';

export function WhyUs() {
  const { siteConfig } = useStore();
  return (
    <section
      id="why-us"
      className="py-16 sm:py-20 lg:py-24 bg-[#0B0B0D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl mb-10 sm:mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              ليه <span className="text-[#FF6A13]">{siteConfig.brandName}</span>؟
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {WHY_US_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <Reveal key={item.id} delayMs={idx * 60}>
                <div className="card-interactive h-full p-6 rounded-xl bg-[#141417] border border-white/[0.08]">
                  <div className="w-12 h-12 rounded-lg bg-[#0B0B0D] border border-white/10 flex items-center justify-center">
                    <Icon className="w-6 h-6 text-[#FF6A13]" strokeWidth={1.9} />
                  </div>
                  <h3 className="mt-5 text-lg font-extrabold text-white">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-white/65 leading-relaxed">
                    {item.description}
                  </p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
