/** Gentle fade-up on every page change, done in CSS so the page is visible even before JavaScript loads. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <div className="page-in">{children}</div>;
}
