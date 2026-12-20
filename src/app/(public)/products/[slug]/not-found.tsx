import { PackageX } from "lucide-react";
import { EmptyState } from "@/components/public/empty-state";
import { LinkButton } from "@/components/public/link-button";

export default function ProductNotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16 sm:px-6">
      <EmptyState
        icon={PackageX}
        title="This product isn't available"
        message="It may have been removed or is no longer listed. Have a look at the rest of our catalogue."
      >
        <LinkButton href="/products">Browse Catalogue</LinkButton>
      </EmptyState>
    </div>
  );
}
