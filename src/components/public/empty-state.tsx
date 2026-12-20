import type { LucideIcon } from "lucide-react";
import { PackageSearch } from "lucide-react";

export function EmptyState({
  title,
  message,
  icon: Icon = PackageSearch,
  children,
}: {
  title: string;
  message?: string;
  icon?: LucideIcon;
  children?: React.ReactNode;
}) {
  return (
    <div className="bg-subtle flex flex-col items-center rounded-2xl border border-dashed px-6 py-14 text-center">
      <Icon className="text-ink-muted mb-4 size-10" aria-hidden />
      <p className="text-ink font-heading text-lg font-semibold">{title}</p>
      {message && <p className="text-ink-muted mt-1 max-w-md">{message}</p>}
      {children && <div className="mt-6">{children}</div>}
    </div>
  );
}
