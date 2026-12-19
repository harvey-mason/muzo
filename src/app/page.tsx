import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-xl flex-1 flex-col justify-center gap-6 px-6 py-16">
      <h1 className="text-5xl font-black tracking-tight">MUZO</h1>
      <p className="text-lg text-muted">
        One page for everything you release, play and post. Connect your platforms once and
        your page keeps itself up to date.
      </p>
      <Link
        href="/demo"
        className="w-fit rounded-full bg-foreground px-6 py-3 font-semibold text-background"
      >
        See a demo page
      </Link>
      <p className="text-sm text-muted">
        <Link href="/login" className="underline">Artist sign in</Link>
        {" · "}
        <Link href="/privacy" className="underline">Privacy</Link>
        {" · "}
        <Link href="/terms" className="underline">Terms</Link>
      </p>
    </main>
  );
}
