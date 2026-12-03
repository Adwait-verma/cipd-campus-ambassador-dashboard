export default function BrandLogo({ className = "" }: { className?: string }) {
  return (
    <div className={`text-left ${className}`} aria-label="Campus Ambassador Programme">
      <span className="block text-xl font-semibold leading-tight tracking-tight">Campus Ambassador</span>
      <span className="mt-2 block text-[10px] font-medium uppercase tracking-[0.18em] text-[#54B9B4]">Programme · IIIT-Delhi</span>
    </div>
  );
}
