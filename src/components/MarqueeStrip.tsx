const MARQUEE_ITEMS = [
  'دروع تكريم كريستال ونحاس',
  'أختام رسمية وجيب',
  'فيستات أمن صناعي مطبوعة',
  'بانرات ورول أب مستورد',
  'يونيفورم وطباعة لوجو',
  'شهادات تكريم وميداليات',
  'ستيكر برينت اند كت',
  'أوسكارات وبورتريهات',
  'توصيل لجميع محافظات مصر',
];

export function MarqueeStrip() {
  const repeated = [...MARQUEE_ITEMS, ...MARQUEE_ITEMS];

  return (
    <div
      aria-label="أبرز منتجات الجوكر برنت"
      className="relative border-y border-white/10 bg-[#141417] overflow-hidden py-3.5 select-none"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#141417] to-transparent z-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#141417] to-transparent z-10"
      />

      <div className="marquee-track flex items-center gap-8 whitespace-nowrap w-max">
        {repeated.map((label, idx) => (
          <div key={`${label}-${idx}`} className="flex items-center gap-8">
            <span className="text-sm sm:text-base font-bold text-white/90">
              {label}
            </span>
            <span
              aria-hidden="true"
              className="w-2 h-2 rotate-45 bg-[#FF6A13] shrink-0"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
