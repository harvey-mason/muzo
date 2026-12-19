import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Privacy policy | MUZO" };

const CONTACT = "privacy@muzo.so";

export default function PrivacyPage() {
  return (
    <LegalPage title="Privacy policy" updated="19 December 2026">
      <p>
        MUZO (&ldquo;we&rdquo;, &ldquo;us&rdquo;) gives music artists a single page at muzo.so that brings together their
        music, gigs, videos and posts. This policy explains what personal data we collect, why, and the choices you
        have. We are based in the United Kingdom and follow the UK GDPR and the Data Protection Act 2018.
      </p>

      <h2>Who this covers</h2>
      <ul>
        <li><strong>Artists</strong> who create a MUZO page.</li>
        <li><strong>Fans</strong> who visit artist pages or sign up for gig alerts.</li>
      </ul>

      <h2>What we collect</h2>
      <p><strong>From artists</strong></p>
      <ul>
        <li>Your email address, used to sign you in with a one-time link.</li>
        <li>What you add to your page: artist name, page address, bio, images, colours and links to your profiles.</li>
        <li>
          If you connect an account (for example SoundCloud, YouTube, Instagram, Facebook or TikTok): the platform&rsquo;s
          account ID, your public profile link, and an access token that lets us read your public content. We ask for
          read-only access. Tokens are stored encrypted and are never shown in a browser.
        </li>
        <li>
          Content we read from connected or linked accounts: titles, links, artwork, publish dates and public
          counts such as plays, likes and views. If you connect Instagram, Facebook or TikTok, this may include
          insights about your own posts that you allow us to read.
        </li>
      </ul>
      <p><strong>From fans</strong></p>
      <ul>
        <li>If you sign up for gig alerts: your email address, the artist you follow, and when you confirmed.</li>
        <li>
          When you click a ticket or platform link on an artist page: the time, the page you came from, and your
          country (worked out from your IP address, which we don&rsquo;t store). This lets us show artists which links work
          and confirm ticket sales with ticket partners.
        </li>
      </ul>

      <h2>Why we use it</h2>
      <ul>
        <li>To run your account and your page (to provide the service you asked for).</li>
        <li>To show your latest content and gigs from the platforms you connect (to provide the service).</li>
        <li>To send gig alerts fans have asked for (with consent, which can be withdrawn at any time).</li>
        <li>To measure clicks and ticket sales for artist stats and affiliate revenue (our legitimate interests).</li>
        <li>To keep MUZO secure and prevent abuse (our legitimate interests).</li>
      </ul>
      <p>We do not sell personal data, and we don&rsquo;t use data from connected platforms for advertising.</p>

      <h2>Cookies</h2>
      <p>
        We use only essential cookies: one keeps artists signed in, and a short-lived one protects the account
        connection process. We don&rsquo;t use advertising or tracking cookies. If that changes, we&rsquo;ll ask first.
      </p>
      <p>
        Artist pages can play music and videos from YouTube, SoundCloud, Mixcloud and Spotify. Their players only
        load when you press play. Once loaded, that platform may set its own cookies under its own privacy policy.
        YouTube videos use its privacy-enhanced mode.
      </p>

      <h2>Who we share it with</h2>
      <p>We use these providers to run MUZO. They process data only on our instructions:</p>
      <ul>
        <li>Vercel (website hosting)</li>
        <li>Supabase (database and sign-in), with data stored in the EU (Ireland)</li>
        <li>An email delivery provider, for sign-in links and gig alerts</li>
      </ul>
      <p>
        When you click a ticket link, you go to the ticket seller&rsquo;s website, and their privacy policy applies
        there. We share information with authorities only when the law requires it.
      </p>

      <h2>How long we keep it</h2>
      <ul>
        <li>Artist accounts and page content: until you delete your account.</li>
        <li>Content from connected platforms: until you disconnect the account, then it&rsquo;s deleted straight away.</li>
        <li>Gig alert sign-ups: until you unsubscribe.</li>
        <li>Click records: up to 26 months, then deleted or made anonymous.</li>
      </ul>

      <h2 id="deletion">Deleting your data</h2>
      <p>
        <strong>Disconnect a platform:</strong> in your MUZO dashboard, under Connected accounts, click Disconnect. We
        delete the stored access token and all content we read from that platform straight away. You can also
        remove MUZO&rsquo;s access from the platform&rsquo;s own settings (for example Facebook or Instagram &rarr; Settings
        &rarr; Apps and websites).
      </p>
      <p>
        <strong>Delete your whole account:</strong> email <a href={`mailto:${CONTACT}`}>{CONTACT}</a> from the address you
        sign in with, and we&rsquo;ll delete your account, page, connections and stats within 30 days.
      </p>
      <p>
        <strong>Stop gig alerts:</strong> use the unsubscribe link in any alert email.
      </p>

      <h2>Your rights</h2>
      <p>
        You can ask to see, correct, delete or take a copy of your data, object to how we use it, or withdraw consent.
        Email <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. If you&rsquo;re unhappy with our answer, you can complain to the
        Information Commissioner&rsquo;s Office at <a href="https://ico.org.uk">ico.org.uk</a>.
      </p>

      <h2>Children</h2>
      <p>MUZO isn&rsquo;t intended for anyone under 13, and artists must be 18 or have a parent or guardian&rsquo;s permission.</p>

      <h2>Changes</h2>
      <p>If we make important changes to this policy, we&rsquo;ll tell artists by email and update the date above.</p>

      <h2>Contact</h2>
      <p>
        Questions about privacy: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
      </p>
    </LegalPage>
  );
}
