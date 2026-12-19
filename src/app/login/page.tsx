import type { Metadata } from "next";
import { Suspense } from "react";
import { sendMagicLink } from "./actions";

export const metadata: Metadata = { title: "Sign in | MUZO" };

export default function LoginPage(props: PageProps<"/login">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-3xl font-black tracking-tight">Sign in to MUZO</h1>
      <Suspense fallback={<LoginForm />}>
        <LoginState searchParams={props.searchParams} />
      </Suspense>
    </main>
  );
}

async function LoginState({ searchParams }: { searchParams: PageProps<"/login">["searchParams"] }) {
  const { sent, error } = await searchParams;
  if (sent) {
    return <p className="rounded-xl bg-card p-4">Check your inbox. We&apos;ve sent you a sign-in link.</p>;
  }
  return <LoginForm error={typeof error === "string" ? ERRORS[error] ?? ERRORS.send : undefined} />;
}

const ERRORS: Record<string, string> = {
  send: "We couldn't send the email. Check the address and try again.",
  rate: "Too many sign-in emails were sent in the last hour. Please wait a little and try again.",
  link: "That sign-in link has expired or was opened in a different browser. Request a new one here and open it in this browser.",
  config: "Sign-in isn't available right now. Please try again shortly.",
};

function LoginForm({ error }: { error?: string }) {
  return (
    <form action={sendMagicLink} className="flex flex-col gap-3">
      <label htmlFor="email" className="text-sm font-medium">Email address</label>
      <input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
        className="rounded-full border border-muted/30 bg-background px-4 py-3"
      />
      <button type="submit" className="rounded-full bg-foreground px-4 py-3 font-semibold text-background">
        Email me a sign-in link
      </button>
      {error && <p role="alert" className="text-sm text-red-500">{error}</p>}
    </form>
  );
}
