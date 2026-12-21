export function SectionDivider() {
  return (
    <div
      aria-hidden="true"
      className="relative py-2 bg-[#0B0B0D] overflow-hidden"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-4">
        <div className="flex-1 h-px bg-gradient-to-l from-[#FF6A13]/65 via-white/15 to-transparent" />
        <div className="relative w-3.5 h-3.5 flex items-center justify-center shrink-0">
          <span className="block w-2.5 h-2.5 rotate-45 bg-[#FF6A13] shadow-[0_0_14px_rgba(255,106,19,0.65)]" />
        </div>
        <div className="flex-1 h-px bg-gradient-to-r from-[#FF6A13]/65 via-white/15 to-transparent" />
      </div>
    </div>
  );
}
