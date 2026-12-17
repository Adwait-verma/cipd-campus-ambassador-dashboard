"use client";
import { authFetch, LOGIN_PATH } from "@/lib/api";
import CampaignManagement from "@/components/CampaignManagement";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";

type Campaign = {
  campaign_id: number;
  title: string;
  description: string | null;
  mandatory_hashtag: string | null;
  target_url: string | null;
  start_date: string;
  end_date: string;
  is_active: boolean;
  status: "ACTIVE" | "UPCOMING" | "COMPLETED";
};

export default function AdminCampaignDetailPage() {
  const params = useParams();
  const campaignId = Number(params.id);

  const [campaign, setCampaign] = useState<Campaign | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const loadCampaign = useCallback(async () => {
    try {
      setLoading(true);

      const response = await authFetch(
        `http://127.0.0.1:8000/admin/campaigns/${campaignId}`
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.detail || "Failed to load campaign.");
        return;
      }

      setCampaign(data.campaign ?? data);
    } catch {
      setError(
        "Could not connect to the backend. Make sure FastAPI is running."
      );
    } finally {
      setLoading(false);
    }
  }, [campaignId]);

  useEffect(() => {
    const storedUser = sessionStorage.getItem("cipd_user");

    if (!storedUser) {
      window.location.replace(LOGIN_PATH);
      return;
    }

    try {
      const user = JSON.parse(storedUser);

      if (user.role !== "ADMIN") {
        window.location.replace(LOGIN_PATH);
        return;
      }

      queueMicrotask(() => loadCampaign());
    } catch {
      sessionStorage.removeItem("cipd_user");
      window.location.replace(LOGIN_PATH);
    }
  }, [loadCampaign]);

  function formatDate(date: string) {
    return new Date(date).toLocaleDateString();
  }

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <p className="text-sm text-gray-500">
          Loading campaign...
        </p>
      </div>
    );
  }

  if (error || !campaign) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <div className="rounded-2xl border border-red-200 bg-red-50 p-6">
          <p className="font-semibold text-red-700">
            Could not load campaign
          </p>

          <p className="mt-2 text-sm text-red-600">
            {error || "Campaign not found."}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1400px]">
      <div className="mb-6">
        <Link
          href="/admin/campaigns"
          className="text-sm font-semibold text-[#9383D8]"
        >
          ← Back to campaigns
        </Link>
      </div>

      <section className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="mb-2 text-sm font-semibold uppercase tracking-wider text-[#9383D8]">
            Campaign Management
          </p>

          <h1 className="text-3xl font-bold tracking-tight text-[#202629]">
            {campaign.title}
          </h1>

          <p className="mt-3 max-w-3xl text-sm leading-6 text-gray-500">
            {campaign.description || "No description provided."}
          </p>
        </div>

        <span
          className={`w-fit rounded-full px-4 py-2 text-xs font-bold ${
            campaign.status === "ACTIVE"
              ? "bg-green-50 text-green-700"
              : campaign.status === "UPCOMING"
                ? "bg-blue-50 text-blue-700"
                : "bg-gray-100 text-gray-600"
          }`}
        >
          {campaign.status}
        </span>
      </section>

      <CampaignManagement campaignId={campaignId} />
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Start Date
          </p>

          <p className="mt-3 text-lg font-bold text-[#202629]">
            {formatDate(campaign.start_date)}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            End Date
          </p>

          <p className="mt-3 text-lg font-bold text-[#202629]">
            {formatDate(campaign.end_date)}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Hashtag
          </p>

          <p className="mt-3 text-lg font-bold text-[#202629]">
            {campaign.mandatory_hashtag || "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
            Campaign ID
          </p>

          <p className="mt-3 text-lg font-bold text-[#202629]">
            #{campaign.campaign_id}
          </p>
        </div>
      </section>

      <section className="mt-6 grid grid-cols-1 gap-6">
        <div className="rounded-2xl border border-gray-200 bg-white p-7 shadow-sm">
          <h2 className="text-xl font-bold text-[#202629]">
            Campaign details
          </h2>

          <div className="mt-6 space-y-5">
            <div className="border-b border-gray-100 pb-4">
              <p className="text-xs uppercase tracking-wider text-gray-400">
                Description
              </p>

              <p className="mt-2 whitespace-pre-line text-sm leading-6 text-gray-600">
                {campaign.description || "No description provided."}
              </p>
            </div>

            <div className="border-b border-gray-100 pb-4">
              <p className="text-xs uppercase tracking-wider text-gray-400">
                Mandatory hashtag
              </p>

              <p className="mt-2 font-semibold text-[#202629]">
                {campaign.mandatory_hashtag || "—"}
              </p>
            </div>

            <div>
              <p className="text-xs uppercase tracking-wider text-gray-400">
                Target URL
              </p>

              {campaign.target_url ? (
                <a
                  href={campaign.target_url}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-2 block break-all text-sm font-semibold text-[#238C89]"
                >
                  {campaign.target_url}
                </a>
              ) : (
                <p className="mt-2 text-sm text-gray-400">
                  No target URL
                </p>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
