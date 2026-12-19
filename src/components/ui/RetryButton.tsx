"use client";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "./Button";

/** Re-fetches the current page from the server. Shows a spinner until the new page arrives. */
export function RetryButton({ label }: { label: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button variant="primary" loading={pending} onClick={() => start(() => router.refresh())}>
      {!pending && <RotateCw className="size-4" aria-hidden />}{label}
    </Button>
  );
}
