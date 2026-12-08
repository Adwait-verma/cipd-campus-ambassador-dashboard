import type { Metadata } from "next";
import Link from "next/link";
import PolicyLayout, { PolicySection, PROGRAMME_CONTACT_EMAIL } from "@/components/PolicyLayout";

export const metadata: Metadata = {
  title: "Terms of Service | Campus Ambassador Programme",
  description: "Terms for using the IIIT-Delhi Campus Ambassador Programme portal.",
};

const mail = <a className="font-semibold text-[#238C89] underline" href={`mailto:${PROGRAMME_CONTACT_EMAIL}`}>{PROGRAMME_CONTACT_EMAIL}</a>;

export default function TermsPage() {
  return (
    <PolicyLayout
      title="Terms of Service"
      intro="These terms apply to the Campus Ambassador Programme portal operated by CiPD at IIIT-Delhi. By registering or using the portal you agree to them. Applicable IIIT-Delhi rules and policies also apply."
    >
      <PolicySection title="Eligibility and your account">
        <ul className="list-disc space-y-1 pl-6">
          <li>Register with accurate details and keep them up to date. One account per person.</li>
          <li>Keep your password private. You are responsible for activity under your account; tell us at {mail} if you suspect misuse.</li>
          <li>Your account stays pending until you connect and verify an Instagram Business or Creator account that you own or manage. During the pilot, that account must first accept a tester invitation from the programme team.</li>
        </ul>
      </PolicySection>

      <PolicySection title="Connecting Instagram">
        <p>
          You connect Instagram yourself and choose what to approve. You can disconnect from the portal or remove access in
          Instagram at any time. How we use Instagram data is described in the{" "}
          <Link href="/privacy" className="font-semibold text-[#238C89] underline">Privacy Policy</Link>. Your use of Instagram remains
          subject to Instagram&apos;s own terms.
        </p>
      </PolicySection>

      <PolicySection title="Campaign posts">
        <ul className="list-disc space-y-1 pl-6">
          <li>Submit only posts that you published from your connected account for the campaign, following the campaign instructions and required hashtag.</li>
          <li>Do not buy engagement, use automated or fake accounts, or otherwise manipulate metrics. Posts must be honest, respectful and lawful, and must not misrepresent IIIT-Delhi.</li>
          <li>You keep ownership of your posts. You allow the programme team to view, link to and report on submitted posts and their metrics for running the programme.</li>
        </ul>
      </PolicySection>

      <PolicySection title="Scores, rankings and awards">
        <p>
          Scores are calculated from Instagram metrics available to the portal, using the published campaign method. Metrics
          depend on Instagram and may be delayed or unavailable. Results are final when a campaign closes. Awards and recognition
          are at the programme team&apos;s discretion and may be withheld where these terms are not followed.
        </p>
      </PolicySection>

      <PolicySection title="Leaving, suspension and changes">
        <ul className="list-disc space-y-1 pl-6">
          <li>You can leave the programme at any time from your Profile. To have your data deleted, follow the <Link href="/privacy#data-deletion" className="font-semibold text-[#238C89] underline">data deletion instructions</Link>.</li>
          <li>The programme team may suspend or remove accounts that break these terms or IIIT-Delhi rules.</li>
          <li>The portal is provided as is for the programme and may change, pause or end. We will update these terms and the date above when they change.</li>
        </ul>
      </PolicySection>

      <PolicySection title="Contact">
        <p>Questions about these terms: {mail}.</p>
      </PolicySection>
    </PolicyLayout>
  );
}
