"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { ExternalLink, Loader2, Plus } from "lucide-react";
import { createCategory } from "@/actions/categories";
import { saveProduct } from "@/actions/products";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { priceInputValue } from "@/lib/format";
import { AVAILABILITY_LABELS, type Category, type ProductWithRelations } from "@/lib/types";
import {
  AVAILABILITY_VALUES,
  productFormSchema,
  type ProductFormInput,
  type ProductFormOutput,
} from "@/lib/validations/product";
import { cn } from "@/lib/utils";
import { ImageManager } from "./image-manager";

function toFormValues(product: ProductWithRelations | null): ProductFormInput {
  return {
    name: product?.name ?? "",
    price: product ? priceInputValue(product.price) : "",
    short_description: product?.short_description ?? "",
    description: product?.description ?? "",
    category_id: product?.category_id ?? "",
    sku: product?.sku ?? "",
    availability: product?.availability ?? "not_specified",
    is_published: product?.is_published ?? true,
    is_featured: product?.is_featured ?? false,
    images: product?.images.map((i) => ({ url: i.url, storage_path: i.storage_path })) ?? [],
  };
}

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border bg-white p-5 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold">{title}</h2>
      {description && <p className="text-ink-muted mt-1 text-sm">{description}</p>}
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="text-destructive text-sm" role="alert">
      {message}
    </p>
  );
}

export function ProductForm({
  product,
  categories: initialCategories,
}: {
  product: ProductWithRelations | null;
  categories: Category[];
}) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const [categories, setCategories] = useState(initialCategories);
  const [newCategory, setNewCategory] = useState<string | null>(null);
  const [addingCategory, startAddingCategory] = useTransition();

  const form = useForm<ProductFormInput, unknown, ProductFormOutput>({
    resolver: zodResolver(productFormSchema),
    defaultValues: toFormValues(product),
    mode: "onTouched",
  });
  const { errors, isDirty } = form.formState;
  const shortLength = form.watch("short_description").length;

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    if (!isDirty || saving) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty, saving]);

  const onSubmit = form.handleSubmit(
    (values) => {
      startSaving(async () => {
        const result = await saveProduct(values, product?.id ?? null);
        if (!result.ok) {
          toast.error(result.error);
          for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
            if (messages?.[0]) {
              form.setError(field as keyof ProductFormInput, { message: messages[0] });
            }
          }
          return;
        }
        toast.success(result.message ?? "Product saved");
        form.reset(values);
        router.push("/admin/products");
      });
    },
    () => toast.error("Please fix the highlighted fields."),
  );

  function addCategory() {
    const name = newCategory?.trim() ?? "";
    if (!name) return;
    startAddingCategory(async () => {
      const result = await createCategory(name);
      if (!result.ok || !result.data) {
        toast.error(result.ok ? "Could not add category." : result.error);
        return;
      }
      const created = result.data;
      setCategories((c) => [
        ...c,
        { ...created, slug: "", sort_order: 0, created_at: "", updated_at: "" },
      ]);
      form.setValue("category_id", created.id, { shouldDirty: true });
      setNewCategory(null);
      toast.success(result.message);
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6 pb-28">
      <Section
        title="Photos *"
        description="Add at least one photo. The first photo is the main photo."
      >
        <Controller
          control={form.control}
          name="images"
          render={({ field }) => (
            <ImageManager
              value={field.value}
              onChange={(next) => {
                field.onChange(next);
                form.clearErrors("images");
              }}
              invalid={!!errors.images}
            />
          )}
        />
        <FieldError
          id="images-error"
          message={errors.images?.message ?? errors.images?.root?.message}
        />
      </Section>

      <Section title="Details">
        <div className="space-y-2">
          <Label htmlFor="name" className="text-base">
            Product name *
          </Label>
          <Input
            id="name"
            autoComplete="off"
            maxLength={120}
            aria-invalid={!!errors.name}
            aria-describedby={errors.name ? "name-error" : undefined}
            {...form.register("name")}
          />
          <FieldError id="name-error" message={errors.name?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="price" className="text-base">
            Price (₹) *
          </Label>
          <div className="relative max-w-xs">
            <span className="text-ink-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-lg">
              ₹
            </span>
            <Input
              id="price"
              inputMode="decimal"
              autoComplete="off"
              placeholder="e.g. 2450"
              className="pl-8 text-lg font-semibold"
              aria-invalid={!!errors.price}
              aria-describedby={errors.price ? "price-error" : "price-help"}
              {...form.register("price")}
            />
          </div>
          <p id="price-help" className="text-ink-muted text-sm">
            Numbers only. Paise are optional (e.g. 899.50).
          </p>
          <FieldError id="price-error" message={errors.price?.message} />
        </div>

        <div className="space-y-2">
          <div className="flex items-end justify-between gap-2">
            <Label htmlFor="short_description" className="text-base">
              Short description
            </Label>
            <span
              className={cn("text-sm", shortLength > 300 ? "text-destructive" : "text-ink-muted")}
            >
              {shortLength}/300
            </span>
          </div>
          <Textarea
            id="short_description"
            rows={2}
            placeholder="One or two lines shown on the product card"
            aria-invalid={!!errors.short_description}
            {...form.register("short_description")}
          />
          <FieldError id="short-error" message={errors.short_description?.message} />
        </div>

        <div className="space-y-2">
          <Label htmlFor="description" className="text-base">
            Full description
          </Label>
          <Textarea
            id="description"
            rows={6}
            placeholder="Size, material, features, warranty…"
            className="min-h-36"
            aria-invalid={!!errors.description}
            {...form.register("description")}
          />
          <FieldError id="description-error" message={errors.description?.message} />
        </div>
      </Section>

      <Section title="Category and stock">
        <div className="space-y-2">
          <Label htmlFor="category_id" className="text-base">
            Category
          </Label>
          <div className="flex flex-col gap-2 sm:flex-row">
            <select
              id="category_id"
              className="border-input focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full rounded-lg border bg-white px-3 text-base outline-none focus-visible:ring-3 sm:max-w-sm"
              {...form.register("category_id")}
            >
              <option value="">No category</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {newCategory === null && (
              <Button type="button" variant="outline" onClick={() => setNewCategory("")}>
                <Plus className="size-4" aria-hidden /> New category
              </Button>
            )}
          </div>
          {newCategory !== null && (
            <div className="bg-subtle flex flex-col gap-2 rounded-lg border p-3 sm:flex-row sm:items-center">
              <Label htmlFor="new-category" className="sr-only">
                New category name
              </Label>
              <Input
                id="new-category"
                autoFocus
                placeholder="New category name"
                value={newCategory}
                maxLength={80}
                onChange={(e) => setNewCategory(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    addCategory();
                  }
                  if (e.key === "Escape") setNewCategory(null);
                }}
                className="sm:max-w-xs"
              />
              <div className="flex gap-2">
                <Button type="button" onClick={addCategory} disabled={addingCategory}>
                  {addingCategory && <Loader2 className="size-4 animate-spin" aria-hidden />}
                  Add
                </Button>
                <Button type="button" variant="ghost" onClick={() => setNewCategory(null)}>
                  Cancel
                </Button>
              </div>
            </div>
          )}
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="sku" className="text-base">
              Product code (SKU)
            </Label>
            <Input
              id="sku"
              autoComplete="off"
              maxLength={60}
              placeholder="Optional"
              aria-invalid={!!errors.sku}
              {...form.register("sku")}
            />
            <FieldError id="sku-error" message={errors.sku?.message} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="availability" className="text-base">
              Availability
            </Label>
            <select
              id="availability"
              className="border-input focus-visible:border-ring focus-visible:ring-ring/50 h-11 w-full rounded-lg border bg-white px-3 text-base outline-none focus-visible:ring-3"
              {...form.register("availability")}
            >
              {AVAILABILITY_VALUES.map((v) => (
                <option key={v} value={v}>
                  {v === "not_specified" ? "Don't show" : AVAILABILITY_LABELS[v]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </Section>

      <Section title="Visibility">
        <Controller
          control={form.control}
          name="is_published"
          render={({ field }) => (
            <label className="flex cursor-pointer items-start justify-between gap-4">
              <span>
                <span className="block font-medium">Show on website</span>
                <span className="text-ink-muted text-sm">
                  {field.value ? "Visitors can see this product." : "Hidden: only you can see it."}
                </span>
              </span>
              <Switch size="lg" checked={field.value} onCheckedChange={field.onChange} />
            </label>
          )}
        />
        <Controller
          control={form.control}
          name="is_featured"
          render={({ field }) => (
            <label className="flex cursor-pointer items-start justify-between gap-4 border-t pt-5">
              <span>
                <span className="block font-medium">Featured</span>
                <span className="text-ink-muted text-sm">
                  Featured products appear on the home page.
                </span>
              </span>
              <Switch size="lg" checked={field.value} onCheckedChange={field.onChange} />
            </label>
          )}
        />
      </Section>

      {/* Sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-end gap-2 px-4 py-3 sm:px-6">
          {isDirty && (
            <span className="text-ink-muted mr-auto hidden text-sm sm:inline">Unsaved changes</span>
          )}
          <Link
            href="/admin/products"
            className="text-ink hover:bg-subtle inline-flex min-h-11 items-center rounded-lg px-4 font-medium"
          >
            Cancel
          </Link>
          {product && (
            <a
              href={`/admin/preview/${product.id}`}
              target="_blank"
              rel="noopener"
              className="text-navy hover:bg-subtle inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 font-medium"
              title={isDirty ? "Shows the last saved version" : undefined}
            >
              Preview <ExternalLink className="size-4" aria-hidden />
            </a>
          )}
          <Button type="submit" size="lg" disabled={saving} className="min-w-36">
            {saving ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden /> Saving…
              </>
            ) : product ? (
              "Save changes"
            ) : (
              "Add product"
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
