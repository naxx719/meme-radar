"use client";
import { ErrorState } from "@/components/states";
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="panel">
      <ErrorState error={error} retry={reset} />
    </div>
  );
}
