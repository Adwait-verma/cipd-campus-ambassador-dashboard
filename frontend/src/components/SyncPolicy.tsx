"use client";
import { useEffect, useState } from "react";
import { authFetch } from "@/lib/api";

export default function SyncPolicy({ admin = false, compact = false }: { admin?: boolean; compact?: boolean }) {
  const [policy, setPolicy] = useState<{ interval_minutes: number; enabled: boolean; connection_configured: boolean } | null>(null);
  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const r = await authFetch(`http://127.0.0.1:8000/${admin ? "admin" : "ambassador"}/instagram/sync-policy`);
        if (r.ok && active) setPolicy(await r.json());
      } catch { /* Other page requests display connection errors. */ }
    }
    void load();
    const timer = window.setInterval(() => { if (!document.hidden) void load(); }, 60000);
    return () => { active = false; clearInterval(timer); };
  }, [admin]);
  const cadence = policy?.interval_minutes === 1440 ? "once a day" : `every ${policy?.interval_minutes} minutes`;
  if (compact) return <p className="mt-3 text-xs leading-5 text-gray-500">
    {policy ? policy.enabled ? `Active campaign metrics refresh automatically about ${cadence}. Rankings follow updates. Instagram limits or connection issues may delay a refresh.` : "Automatic metric updates are paused. Your last saved results remain visible." : "Showing the latest saved metrics while checking the automatic update schedule."}
    {" "}Closed campaign results stay fixed. Monthly report emails wait for required syncs and ranking updates to finish.
  </p>;
  return <div className="text-sm leading-6 text-gray-700">
    {policy ? policy.enabled ? <>Instagram metrics update automatically about <strong>{cadence}</strong> during active campaigns. Rankings follow changed metrics. API limits or connection issues can delay updates.</> : <>Automatic Instagram updates are paused. Contact the programme team if you need help.</> : "Instagram update schedule is loading."}
    <span className="mt-1 block text-xs text-gray-700">Posts submitted before the India-time deadline get a final verification window of up to 24 hours. Rankings are fixed once final verification finishes. Overall ranking combines stored campaign scores.</span>
    <span className="mt-1 block text-xs text-gray-700">Monthly report emails wait for required Instagram syncs and ranking updates to finish. If a required sync fails, reports wait for a retry.</span>
  </div>;
}
