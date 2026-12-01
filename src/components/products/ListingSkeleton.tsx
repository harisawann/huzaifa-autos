import { Container } from "@/components/ui/Container";

export function ListingSkeleton() {
  return (
    <Container className="py-8" aria-busy="true">
      <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
        <div className="h-96 animate-pulse rounded-lg bg-line" />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="overflow-hidden rounded-lg border border-line">
              <div className="aspect-[4/3] animate-pulse bg-line" />
              <div className="space-y-2 p-4"><div className="h-3 w-1/3 animate-pulse rounded bg-line" /><div className="h-4 w-4/5 animate-pulse rounded bg-line" /><div className="h-5 w-1/2 animate-pulse rounded bg-line" /></div>
            </div>
          ))}
        </div>
      </div>
    </Container>
  );
}
