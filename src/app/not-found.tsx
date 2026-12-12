import Link from "next/link";
export default function NotFound() {
  return (
    <div className="panel mx-auto mt-10 max-w-md p-8 text-center">
      <div className="text-sm font-medium">Page not found</div>
      <p className="mt-1 text-xs text-muted-foreground">The page or token you were looking for doesn&apos;t exist here.</p>
      <Link href="/" className="mt-4 inline-block text-xs text-primary hover:underline">Back to dashboard</Link>
    </div>
  );
}
