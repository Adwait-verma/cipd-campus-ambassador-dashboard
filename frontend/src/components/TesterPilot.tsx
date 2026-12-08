"use client";
import { authFetch } from "@/lib/api";
import { useState } from "react";

export type PilotStage = "NOT_INVITED" | "INVITED" | "ACCEPTED" | "CONNECTED" | "METRICS_VERIFIED";

const STEPS: { stage: PilotStage; label: string }[] = [
  { stage: "INVITED", label: "Invited" },
  { stage: "ACCEPTED", label: "Accepted" },
  { stage: "CONNECTED", label: "Connected" },
  { stage: "METRICS_VERIFIED", label: "Metrics verified" },
];

const ORDER: PilotStage[] = ["NOT_INVITED", "INVITED", "ACCEPTED", "CONNECTED", "METRICS_VERIFIED"];

export const PILOT_STAGE_LABELS: Record<PilotStage, string> = {
  NOT_INVITED: "Not invited",
  INVITED: "Invited",
  ACCEPTED: "Accepted",
  CONNECTED: "Connected",
  METRICS_VERIFIED: "Metrics verified",
};

export function PilotStageBadge({ stage }: { stage: PilotStage | null | undefined }) {
  const value = stage || "NOT_INVITED";
  const tone = value === "METRICS_VERIFIED" ? "bg-green-50 text-green-700"
    : value === "NOT_INVITED" ? "bg-gray-100 text-gray-600" : "bg-[#F6F3FC] text-[#6855B5]";
  return <span className={`rounded-full px-3 py-1 text-xs font-semibold ${tone}`}>{PILOT_STAGE_LABELS[value]}</span>;
}

function formatDate(value: string | null) {
  return value ? new Date(value).toLocaleString() : "";
}

export default function TesterPilot({ ambassadorId, handle, stage, invitedAt, acceptedAt, onUpdated }: {
  ambassadorId: number;
  handle: string | null;
  stage: PilotStage;
  invitedAt: string | null;
  acceptedAt: string | null;
  onUpdated: () => void | Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const reached = ORDER.indexOf(stage);
  const invited = Boolean(invitedAt);
  const accepted = Boolean(acceptedAt);

  async function save(next: { invited: boolean; accepted: boolean }) {
    setBusy(true); setMessage("");
    try {
      const r = await authFetch(`http://127.0.0.1:8000/admin/ambassadors/${ambassadorId}/tester-pilot`, {
        method: "PUT", body: JSON.stringify(next),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.detail || "Could not update the pilot stage.");
      setMessage(d.message);
      await onUpdated();
    } catch (e) {
      setMessage(e instanceof Error ? e.message : "Could not update the pilot stage.");
    } finally { setBusy(false); }
  }

  return (
    <section className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold text-[#202629]">Instagram tester pilot</h2>
          <p className="mt-1 text-sm text-gray-600">
            Supplied username: {handle ? <strong>@{handle}</strong> : "Not provided"}. Invite it in the Meta app under
            <strong> App roles → Instagram Testers</strong>, then record progress here.
          </p>
        </div>
        <PilotStageBadge stage={stage} />
      </div>

      <ol className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {STEPS.map((step, index) => {
          const done = reached >= index + 1;
          return (
            <li key={step.stage} className={`rounded-xl border p-4 text-sm ${done ? "border-[#BDE3E0] bg-[#EDF8F7]" : "border-gray-200 bg-[#F8FAFA]"}`}>
              <p className="font-semibold text-[#202629]">{done ? "✓ " : `${index + 1}. `}{step.label}</p>
              <p className="mt-1 text-xs text-gray-600">
                {step.stage === "INVITED" && (invitedAt ? formatDate(invitedAt) : "Recorded by admin")}
                {step.stage === "ACCEPTED" && (acceptedAt ? formatDate(acceptedAt) : "Ambassador accepts in Instagram → Apps and websites")}
                {step.stage === "CONNECTED" && "Ambassador connects Instagram in the portal"}
                {step.stage === "METRICS_VERIFIED" && "A submitted post has fetched metrics"}
              </p>
            </li>
          );
        })}
      </ol>

      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" disabled={busy} onClick={() => save({ invited: !invited, accepted: invited ? false : accepted })}
          className="rounded-xl border border-[#9383D8] px-4 py-2 text-sm font-semibold disabled:opacity-50">
          {invited ? "Clear invitation" : "Mark invited"}
        </button>
        <button type="button" disabled={busy} onClick={() => save({ invited: true, accepted: !accepted })}
          className="rounded-xl border border-[#9383D8] px-4 py-2 text-sm font-semibold disabled:opacity-50">
          {accepted ? "Clear acceptance" : "Mark accepted"}
        </button>
      </div>
      {stage === "CONNECTED" && <p className="mt-3 text-sm text-gray-600">Confirm the connected account below matches the supplied username, then sync a test post to reach Metrics verified.</p>}
      {message && <p role="status" className="mt-3 text-sm font-medium text-[#202629]">{message}</p>}
    </section>
  );
}
