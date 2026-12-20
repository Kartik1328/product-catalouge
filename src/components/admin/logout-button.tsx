import { LogOut } from "lucide-react";
import { signOut } from "@/actions/auth";
import { cn } from "@/lib/utils";

/** A plain form so logging out works even before JavaScript loads. */
export function LogoutButton({ className }: { className?: string }) {
  return (
    <form action={signOut}>
      <button
        type="submit"
        className={cn(
          "text-navy hover:bg-subtle inline-flex min-h-11 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 font-medium",
          className,
        )}
      >
        <LogOut className="size-5" aria-hidden />
        <span>Log out</span>
      </button>
    </form>
  );
}
