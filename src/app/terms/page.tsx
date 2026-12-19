import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Terms of service | MUZO" };

const CONTACT = "hello@muzo.so";

export default function TermsPage() {
  return (
    <LegalPage title="Terms of service" updated="19 December 2026">
      <p>
        These terms apply when you use MUZO at muzo.so, whether you&rsquo;re an artist with a page or a fan visiting one.
        By using MUZO you agree to them. Our <Link href="/privacy">privacy policy</Link> explains how we handle personal data.
      </p>

      <h2>Your MUZO page</h2>
      <ul>
        <li>MUZO is free for artists. We may offer optional paid features later, and we&rsquo;ll always tell you before anything costs money.</li>
        <li>You must be 18 or over, or have a parent or guardian&rsquo;s permission, to create a page.</li>
        <li>Your page address must represent you or an act you&rsquo;re authorised to manage. We may reclaim, rename or remove pages that impersonate someone, mislead fans, or sit unused, and we can verify well-known artists before their page goes public.</li>
        <li>Keep access to your email account secure, because it&rsquo;s how you sign in.</li>
      </ul>

      <h2>Your content</h2>
      <ul>
        <li>You keep ownership of everything you add or connect.</li>
        <li>You give MUZO permission to show that content on your page, in previews and share images, and in your stats, for as long as it&rsquo;s on MUZO.</li>
        <li>You must have the rights to anything you add, and it must not be unlawful, hateful, or harmful to others.</li>
      </ul>

      <h2>Connected platforms</h2>
      <p>
        When you connect an account such as SoundCloud, YouTube, Instagram, Facebook or TikTok, MUZO reads your public
        content with the access you approve. Each platform&rsquo;s own terms still apply to your account there. You can
        disconnect at any time from your dashboard.
      </p>

      <h2>Tickets and links</h2>
      <p>
        Ticket links on artist pages may be affiliate links, which means MUZO can earn a commission from ticket
        sellers, and we may share it with the artist. Tickets are sold by the ticket seller, not by MUZO, so any
        questions about a purchase go to them.
      </p>

      <h2>Fair use</h2>
      <p>
        Don&rsquo;t misuse MUZO. For example, don&rsquo;t try to break or overload it, scrape it, get into other accounts,
        or use it for spam. We may suspend accounts that do.
      </p>

      <h2>Availability and liability</h2>
      <p>
        We work to keep MUZO running and accurate, but we provide it &ldquo;as is&rdquo;, and content pulled from other
        platforms may sometimes be late or wrong. As far as the law allows, we&rsquo;re not liable for indirect losses or
        lost income. Nothing in these terms limits liability that can&rsquo;t be limited by law.
      </p>

      <h2>Ending your account</h2>
      <p>
        You can delete your account at any time (see <Link href="/privacy#deletion">deleting your data</Link>). We may close
        accounts that break these terms, and if we ever shut MUZO down we&rsquo;ll give reasonable notice.
      </p>

      <h2>Changes and law</h2>
      <p>
        We may update these terms. If changes are significant, we&rsquo;ll tell artists by email beforehand. These terms
        are governed by the laws of England and Wales.
      </p>

      <h2>Contact</h2>
      <p>
        <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
      </p>
    </LegalPage>
  );
}
