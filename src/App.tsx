// Placeholder page for build step 2.
// It proves three things work together: React, Tailwind styling, and our API.
// Step 3 replaces this with the real dashboard design.
import { useEffect, useState } from "react";

type Health = "checking" | "ok" | "error";

function App() {
  const [health, setHealth] = useState<Health>("checking");

  // When the page first loads, ask our API if it's running.
  useEffect(() => {
    fetch("/api/health")
      .then((res) => res.json())
      .then((data: { ok?: boolean }) => setHealth(data.ok ? "ok" : "error"))
      .catch(() => setHealth("error"));
  }, []);

  return (
    <main className="mx-auto max-w-2xl px-4 py-16">
      <h1 className="text-4xl font-extrabold tracking-tight">Portfolio Tracker</h1>
      <p className="mt-3 text-lg text-neutral-500 dark:text-neutral-400">
        Step 2 done: the page and the API are running. The dashboard arrives in step 3.
      </p>

      <div className="mt-8 flex items-center gap-3 rounded-xl border border-neutral-200 p-4 dark:border-neutral-800">
        <span
          className={
            "h-3 w-3 rounded-full " +
            (health === "ok" ? "bg-gain" : health === "error" ? "bg-loss" : "bg-neutral-400")
          }
        />
        <span>
          API health:{" "}
          <strong>
            {health === "ok" ? "OK" : health === "error" ? "Not responding" : "Checking…"}
          </strong>
        </span>
        <code className="ml-auto text-sm text-neutral-500">/api/health</code>
      </div>
    </main>
  );
}

export default App;
