import Link from "next/link";

// Public policy links; both pages open without signing in.
export default function PolicyLinks({ className = "" }: { className?: string }) {
  return (
    <p className={`text-xs text-gray-500 ${className}`}>
      <Link href="/privacy" className="underline hover:text-[#238C89]">Privacy Policy</Link>
      {" · "}
      <Link href="/privacy#data-deletion" className="underline hover:text-[#238C89]">Data deletion</Link>
      {" · "}
      <Link href="/terms" className="underline hover:text-[#238C89]">Terms of Service</Link>
    </p>
  );
}
