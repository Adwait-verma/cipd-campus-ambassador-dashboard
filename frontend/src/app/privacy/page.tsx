import type { Metadata } from "next";
import PolicyLayout, { PolicySection, PROGRAMME_CONTACT_EMAIL } from "@/components/PolicyLayout";

export const metadata: Metadata = {
  title: "Privacy Policy | Campus Ambassador Programme",
  description: "How the IIIT-Delhi Campus Ambassador Programme portal collects, uses and deletes personal and Instagram data.",
};

const mail = <a className="font-semibold text-[#238C89] underline" href={`mailto:${PROGRAMME_CONTACT_EMAIL}`}>{PROGRAMME_CONTACT_EMAIL}</a>;

export default function PrivacyPage() {
  return (
    <PolicyLayout
      title="Privacy Policy"
      intro="This policy explains what the Campus Ambassador Programme portal, operated by CiPD at IIIT-Delhi, collects about ambassadors, how it is used, who can access it, how long it is kept and how to ask for it to be deleted."
    >
      <PolicySection title="Information you give us at registration">
        <ul className="list-disc space-y-1 pl-6">
          <li>Full name, email address and mobile number.</li>
          <li>College or university and graduation year.</li>
          <li>The Instagram username you tell us you will use for campaign posts. This is stored separately from any account you later connect and verify.</li>
          <li>Your password, stored only as a one-way Argon2 hash. We cannot read it.</li>
          <li>Any profile details you later edit, and campaign post links you submit.</li>
        </ul>
      </PolicySection>

      <PolicySection title="Instagram data">
        <p>
          When you choose <strong>Connect Instagram</strong> and approve the request in Instagram, the portal uses
          Instagram API with Instagram Login and the permissions <code>instagram_business_basic</code> and{" "}
          <code>instagram_business_manage_insights</code>. With your consent it stores:
        </p>
        <ul className="list-disc space-y-1 pl-6">
          <li>Your Instagram account ID, username and basic profile counts for the connected Business or Creator account.</li>
          <li>An access token, encrypted on the server and never shown in the browser, with its expiry date.</li>
          <li>For the campaign posts <em>you submit</em> only: the post identifier, link, publish time and insights such as reach, views, likes, comments, shares and saves.</li>
        </ul>
        <p>We do not read your direct messages, post on your behalf, or collect insights for posts you have not submitted to a campaign.</p>
      </PolicySection>

      <PolicySection title="How we use the data">
        <ul className="list-disc space-y-1 pl-6">
          <li>To run your ambassador account, verify that submitted posts come from your connected account, and keep your status as pending or active.</li>
          <li>To refresh campaign metrics on a schedule and calculate scores, rankings, star ratings and awards.</li>
          <li>To send programme emails: welcome and onboarding, new campaign announcements, monthly performance reports, announcements, and password reset or security messages.</li>
          <li>To contact you about the programme and to keep the service secure, for example by rate-limiting password reset requests using keyed hashes of the email address and IP address.</li>
        </ul>
        <p>We do not sell your data or use it for advertising.</p>
      </PolicySection>

      <PolicySection title="Who can access it">
        <ul className="list-disc space-y-1 pl-6">
          <li>Programme administrators at CiPD, IIIT-Delhi can view ambassador profiles, contact details, submitted posts, metrics and scores, and can export the ambassador directory. Administrator actions are recorded in an activity log.</li>
          <li>Other ambassadors can see your name, college, rank and score in programme rankings. They cannot see your contact details or Instagram tokens.</li>
          <li>Service providers that process data for us: the college server that hosts the portal, Google Workspace for sending email, and Meta (Instagram) when we request your account and post data.</li>
        </ul>
        <p>We may disclose information where required by law or by IIIT-Delhi policy.</p>
      </PolicySection>

      <PolicySection title="Retention">
        <p>
          We keep your account, submitted posts, metric history and campaign results while you take part in the programme
          and for as long as they are needed for programme records such as awards and past campaign results. Final campaign
          results are kept fixed once a campaign closes.
        </p>
        <p>
          <strong>Disconnecting Instagram</strong> in the portal deletes the stored access token and connected account details;
          posts and metrics you already submitted remain part of campaign records. <strong>Leaving the programme</strong> under
          Profile stops programme emails and new submissions, but keeps your account and history. Neither action deletes
          your data. To have it deleted, follow the steps below.
        </p>
      </PolicySection>

      <PolicySection id="data-deletion" title="Data deletion instructions">
        <p>You can ask us to delete your personal data, including data received from Instagram, at any time:</p>
        <ol className="list-decimal space-y-1 pl-6">
          <li>Send an email to {mail} with the subject <strong>&quot;Ambassador data deletion request&quot;</strong>.</li>
          <li>Send it from the email address registered in the portal, and include your full name and the Instagram username you connected. If you cannot use that address, tell us and we will ask for other details to confirm the request is yours.</li>
          <li>We will confirm we received the request, verify it, and then delete or anonymise your account, profile, connected Instagram data, submitted posts and metrics. Where results must be kept for programme records, we anonymise them so they no longer identify you.</li>
          <li>We will email you when deletion is complete. Data in routine server backups is removed as those backups are replaced.</li>
        </ol>
        <p>
          You can also remove the portal&apos;s access at any time in Instagram under{" "}
          <strong>Settings → Apps and websites</strong>, and disconnect Instagram from the portal under{" "}
          <strong>Social Accounts</strong>. These stop further data collection; to delete what is already stored, email us as above.
        </p>
        <p>You may also ask for a copy of your data or for corrections using the same address.</p>
      </PolicySection>

      <PolicySection title="Security">
        <p>
          The portal is served over HTTPS. Passwords are hashed, Instagram access tokens are encrypted, and password reset
          links are single-use and expire after 30 minutes. No system is completely secure; please tell us promptly at {mail} if
          you believe your account has been misused.
        </p>
      </PolicySection>

      <PolicySection title="Changes and contact">
        <p>
          We will update this page and the date above if this policy changes. For any privacy question or request, contact
          the Campus Ambassador Programme team at {mail}.
        </p>
      </PolicySection>
    </PolicyLayout>
  );
}
