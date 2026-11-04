import Link from "next/link";

export default function NotFound() {
  return (
    <main className="wrap notfound">
      <h1>Page not found</h1>
      <p>This page does not exist. Everything about UltraAI is on the home page.</p>
      <Link href="/">Go to the home page</Link>
    </main>
  );
}
