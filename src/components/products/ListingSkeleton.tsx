import { Container } from "@/components/ui/Container";

export function CardSkeleton() {
  return (
    <div className="overflow-hidden rounded-[0.875rem] border border-line bg-white">
      <div className="skeleton aspect-[4/3]" />
      <div className="space-y-2.5 p-4"><div className="skeleton h-3 w-1/3 rounded" /><div className="skeleton h-4 w-4/5 rounded" /><div className="skeleton h-3 w-2/5 rounded" /><div className="skeleton mt-4 h-6 w-1/2 rounded" /></div>
    </div>
  );
}

export function ListingSkeleton() {
  return (
    <Container className="py-8" aria-busy="true" aria-live="polite">
      <div className="grid gap-8 lg:grid-cols-[18rem_1fr]">
        <div className="skeleton h-96 rounded-xl" />
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => <CardSkeleton key={i} />)}
        </div>
      </div>
    </Container>
  );
}
