import RankingBoard from "@/components/RankingBoard";

export default function PerformancePage() {
  return (
    <>
      <RankingBoard />
      <section aria-labelledby="ambassador-rewards" className="mt-6 rounded-2xl border border-gray-200 bg-white p-6">
        <h2 id="ambassador-rewards" className="text-lg font-semibold">Rewards</h2>
        <p className="mt-2 text-sm text-gray-700">
          Surprise goodies are part of the Campus Ambassador Programme. The CiPD team will announce reward details and eligibility.
        </p>
      </section>
    </>
  );
}
