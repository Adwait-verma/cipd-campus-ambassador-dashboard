import Link from "next/link";
import BrandLogo from "./BrandLogo";
import PolicyLinks from "./PolicyLinks";

// Programme contact for privacy, deletion and terms questions.
export const PROGRAMME_CONTACT_EMAIL = "cipd@iiitd.ac.in";
// Update when the policy text changes.
export const POLICY_LAST_UPDATED = "8 December 2026";

export default function PolicyLayout({ title, intro, children }: { title: string; intro: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-[#F5F7F7] text-[#202629]">
      <header className="bg-[#202629] text-white">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-6 py-6">
          <BrandLogo className="w-40" />
          <Link href="/login" className="text-sm font-semibold text-[#54B9B4] hover:underline">Sign in</Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-6 py-10">
        <p className="text-sm font-semibold uppercase tracking-wider text-[#238C89]">Campus Ambassador Programme · IIIT-Delhi</p>
        <h1 className="mt-2 text-3xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-gray-500">Last updated: {POLICY_LAST_UPDATED}</p>
        <p className="mt-6 leading-7 text-gray-700">{intro}</p>
        <div className="policy-body mt-8 space-y-8 leading-7 text-gray-700">{children}</div>
        <footer className="mt-12 border-t border-gray-200 pt-6 text-sm text-gray-500">
          Questions: <a className="font-semibold text-[#238C89] underline" href={`mailto:${PROGRAMME_CONTACT_EMAIL}`}>{PROGRAMME_CONTACT_EMAIL}</a>
          <PolicyLinks className="mt-3" />
        </footer>
      </main>
    </div>
  );
}

export function PolicySection({ id, title, children }: { id?: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-6">
      <h2 className="text-xl font-bold text-[#202629]">{title}</h2>
      <div className="mt-3 space-y-3">{children}</div>
    </section>
  );
}
