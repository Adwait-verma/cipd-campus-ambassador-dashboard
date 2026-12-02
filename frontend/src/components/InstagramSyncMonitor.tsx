"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { authFetch } from "@/lib/api";

type Job = { job_id: number; status: string; total: number; processed: number; succeeded: number; failed: number; last_error: string | null };
type Post = { post_id: number; full_name: string; campaign_title: string; mandatory_hashtag: string | null; status: string | null; last_success_at: string | null; last_error: string | null; reach_count: number | null; likes_count: number | null; comments_count: number | null; shares_count: number | null; fetched_at: string | null };
type Status = { enabled: boolean; configured: boolean; interval_minutes: number; calls_last_hour: number; local_hourly_budget: number; posts: Post[]; cooldowns: { scope: string; paused_until: string; reason: string }[] };

export default function InstagramSyncMonitor({ ambassadorId, actionHost, onMetricsUpdated }: { ambassadorId?: number; actionHost?: HTMLElement | null; onMetricsUpdated?: () => void | Promise<void> }) {
  const [data, setData] = useState<Status | null>(null);
  const [job, setJob] = useState<Job | null>(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const fingerprint = useRef<string | null>(null);
  const running = job?.status === "QUEUED" || job?.status === "RUNNING";
  useEffect(() => {
    let active = true, loading = false;
    const controller = new AbortController();
    async function load() {
      if (loading || document.hidden) return;
      loading = true;
      try {
        const responses = await Promise.all([
          authFetch(`/api/admin/instagram/sync-status${ambassadorId ? `?ambassador_id=${ambassadorId}` : ""}`, { signal: controller.signal }),
          authFetch(`/api/admin/instagram/sync-job${ambassadorId ? `?ambassador_id=${ambassadorId}` : ""}`, { signal: controller.signal }),
        ]);
        if (responses.some(response => !response.ok)) throw new Error("Could not load Instagram updates.");
        const status: Status = await responses[0].json();
        const currentJob: Job | null = await responses[1].json();
        if (!active) return;
        setData(status); setJob(currentJob); setError("");
        const next = JSON.stringify(status.posts.map(post => [post.post_id, post.fetched_at]));
        const changed = fingerprint.current !== null && fingerprint.current !== next;
        fingerprint.current = next;
        if (changed) void onMetricsUpdated?.();
      } catch (e) { if (active) setError(e instanceof Error ? e.message : "Could not load updates."); }
      finally { loading = false; }
    }
    void load();
    const timer = window.setInterval(() => void load(), running ? 3000 : 15000);
    return () => { active = false; controller.abort(); clearInterval(timer); };
  }, [ambassadorId, onMetricsUpdated, running]);
  async function syncAll() {
    setStarting(true); setError("");
    try {
      const response = await authFetch(ambassadorId ? `/api/admin/ambassadors/${ambassadorId}/sync-instagram-metrics` : "/api/admin/instagram/sync-all", { method: "POST" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.detail || "Could not start sync.");
      setJob(result);
    } catch (e) { setError(e instanceof Error ? e.message : "Could not start sync."); }
    finally { setStarting(false); }
  }
  const time = (value: string | null) => value ? new Date(value).toLocaleString() : "Never synced";
  const number = (value: number | null) => value === null ? "—" : Number(value).toLocaleString();
  const button = <button disabled={starting || running || !data?.configured} onClick={() => void syncAll()} className="rounded-xl bg-[#202629] px-5 py-3 font-semibold text-white disabled:opacity-50">
    {starting ? "Starting..." : running ? "Syncing..." : ambassadorId ? "Sync all submissions" : "Sync all ambassadors"}
  </button>;
  return <section className="my-6 rounded-2xl border border-gray-200 bg-white p-6 text-[#202629]">
    <div className="flex flex-wrap items-center justify-between gap-4"><h2 className="text-2xl font-bold">Instagram updates</h2>
      {actionHost === undefined ? button : actionHost ? createPortal(button, actionHost) : null}</div>
    <p className="mt-3 text-sm text-gray-700">{ambassadorId ? "Refreshes all eligible Instagram submissions from this ambassador across active campaigns." : "Refreshes eligible submissions across all ambassadors and active campaigns."} Latest fetched data appears below. Use Sync now beside a submission to refresh only that post.</p>
    {job && <p role="status" className="mt-3 rounded-lg bg-[#F1FAFA] p-3 text-sm">{running ? "In progress" : job.status === "PARTIAL" ? "Finished with some unsuccessful requests" : "Completed"}: {job.processed}/{job.total} posts processed · {job.succeeded} synced · {job.failed} unsuccessful. {job.last_error}</p>}
    {data && <>
      <p className="mt-3 text-sm">Automatic refresh target: every {data.interval_minutes} minutes · API requests: {data.calls_last_hour}/{data.local_hourly_budget} this hour.</p>
      {!data.enabled && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm">Scheduled sync is disabled. Manual sync remains available.</p>}
      {data.cooldowns.map(item => <p key={item.scope} className="mt-2 text-sm text-amber-800">{item.reason} Retry after {time(item.paused_until)}.</p>)}
      <p className="mt-4 text-sm font-medium">{ambassadorId ? "This ambassador’s latest submission data" : "Latest submission data across all ambassadors"}</p>
      <div className="mt-2 overflow-x-auto"><table className="w-full text-left text-sm">
        <thead><tr className="border-b">{["Ambassador / campaign", "Last synced", "Reach", "Likes", "Comments", "Shares", "Status"].map(label => <th key={label} className="p-2">{label}</th>)}</tr></thead>
        <tbody>{data.posts.map(post => <tr key={post.post_id} className="border-b">
          <td className="p-2">{post.full_name}<span className="block text-xs text-gray-600">{post.campaign_title}{post.mandatory_hashtag ? ` · ${post.mandatory_hashtag}` : ""}</span></td>
          <td className="p-2">{time(post.last_success_at)}</td>
          <td className="p-2">{number(post.reach_count)}</td><td className="p-2">{number(post.likes_count)}</td>
          <td className="p-2">{number(post.comments_count)}</td><td className="p-2">{number(post.shares_count)}</td>
          <td className="p-2">{post.last_error || post.status || "Awaiting sync"}</td>
        </tr>)}{!data.posts.length && <tr><td colSpan={7} className="p-3">No Instagram campaign submissions yet.</td></tr>}</tbody>
      </table></div>
    </>}{error && <p role="alert" className="mt-3 text-red-800">{error}</p>}
  </section>;
}
