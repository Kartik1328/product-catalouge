"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useTransition } from "react";
import { Controller, useForm, type FieldPath } from "react-hook-form";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";
import { updateSettings } from "@/actions/settings";
import { SingleImageField } from "@/components/admin/single-image-field";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import type { SiteSettings } from "@/lib/types";
import {
  settingsFormSchema,
  type SettingsFormInput,
  type SettingsFormOutput,
} from "@/lib/validations/settings";

type Input = SettingsFormInput;

function toFormValues(s: SiteSettings): Input {
  return {
    business_name: s.business_name,
    tagline: s.tagline ?? "",
    welcome_message: s.welcome_message ?? "",
    about_text: s.about_text ?? "",
    logo_url: s.logo_url ?? "",
    phone: s.phone ?? "",
    email: s.email ?? "",
    address: s.address ?? "",
    map_embed_url: s.map_embed_url ?? "",
    show_phone: s.show_phone,
    show_email: s.show_email,
    show_address: s.show_address,
    show_map: s.show_map,
    seo_title: s.seo_title ?? "",
    seo_description: s.seo_description ?? "",
    share_image_url: s.share_image_url ?? "",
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
      <div className="mt-5 space-y-6">{children}</div>
    </section>
  );
}

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const router = useRouter();
  const [saving, startSaving] = useTransition();
  const form = useForm<Input, unknown, SettingsFormOutput>({
    resolver: zodResolver(settingsFormSchema),
    defaultValues: toFormValues(settings),
    mode: "onTouched",
  });
  const { errors, isDirty } = form.formState;

  useEffect(() => {
    if (!isDirty || saving) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [isDirty, saving]);

  const onSubmit = form.handleSubmit(
    (values) =>
      startSaving(async () => {
        const result = await updateSettings(values);
        if (!result.ok) {
          toast.error(result.error);
          for (const [field, messages] of Object.entries(result.fieldErrors ?? {})) {
            if (messages?.[0]) form.setError(field as FieldPath<Input>, { message: messages[0] });
          }
          return;
        }
        toast.success(result.message ?? "Settings saved");
        form.reset(values);
        router.refresh();
      }),
    () => toast.error("Please fix the highlighted fields."),
  );

  /** A labelled text input or textarea with its error message. */
  function Field({
    name,
    label,
    help,
    multiline,
    rows,
    type,
    inputMode,
    placeholder,
  }: {
    name: FieldPath<Input>;
    label: string;
    help?: string;
    multiline?: boolean;
    rows?: number;
    type?: string;
    inputMode?: React.HTMLAttributes<HTMLInputElement>["inputMode"];
    placeholder?: string;
  }) {
    const error = errors[name as keyof typeof errors]?.message;
    const describedBy =
      [help && `${name}-help`, error && `${name}-error`].filter(Boolean).join(" ") || undefined;
    const common = {
      id: name,
      placeholder,
      "aria-invalid": !!error,
      "aria-describedby": describedBy,
      ...form.register(name),
    };
    return (
      <div className="space-y-2">
        <Label htmlFor={name} className="text-base">
          {label}
        </Label>
        {multiline ? (
          <Textarea rows={rows ?? 3} {...common} />
        ) : (
          <Input type={type} inputMode={inputMode} {...common} />
        )}
        {help && (
          <p id={`${name}-help`} className="text-ink-muted text-sm">
            {help}
          </p>
        )}
        {error && (
          <p id={`${name}-error`} className="text-destructive text-sm" role="alert">
            {String(error)}
          </p>
        )}
      </div>
    );
  }

  function ShowToggle({
    name,
    label,
  }: {
    name: "show_phone" | "show_email" | "show_address" | "show_map";
    label: string;
  }) {
    return (
      <Controller
        control={form.control}
        name={name}
        render={({ field }) => (
          <label className="flex cursor-pointer items-center justify-between gap-4 rounded-lg bg-slate-50 px-3 py-2">
            <span className="text-sm font-medium">
              {label}:{" "}
              <span className={field.value ? "text-teal-dark" : "text-ink-muted"}>
                {field.value ? "shown" : "hidden"}
              </span>
            </span>
            <Switch size="lg" checked={field.value} onCheckedChange={field.onChange} />
          </label>
        )}
      />
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6 pb-28">
      <Section title="Business">
        {Field({ name: "business_name", label: "Business name *" })}
        <div className="space-y-2">
          <Label htmlFor="logo" className="text-base">
            Logo
          </Label>
          <Controller
            control={form.control}
            name="logo_url"
            render={({ field }) => (
              <SingleImageField
                id="logo"
                value={field.value}
                onChange={(url) => field.onChange(url)}
                emptyLabel="No logo: your business name is shown instead"
              />
            )}
          />
          <p className="text-ink-muted text-sm">
            A wide logo with a transparent or white background works best.
          </p>
        </div>
        {Field({
          name: "tagline",
          label: "Tagline",
          help: "A short line shown above your name on the home page.",
        })}
        {Field({ name: "welcome_message", label: "Welcome message", multiline: true, rows: 2 })}
        {Field({
          name: "about_text",
          label: "About us",
          multiline: true,
          rows: 7,
          help: "Shown on the About page. Press Enter for a new paragraph.",
        })}
      </Section>

      <Section
        title="Contact details"
        description="Each detail appears on the website only if it is filled in and switched on."
      >
        <div className="space-y-3">
          {Field({
            name: "phone",
            label: "Phone",
            type: "tel",
            inputMode: "tel",
            placeholder: "+91 98765 43210",
          })}
          {ShowToggle({ name: "show_phone", label: "Phone on website" })}
        </div>
        <div className="space-y-3">
          {Field({ name: "email", label: "Email", type: "email", inputMode: "email" })}
          {ShowToggle({ name: "show_email", label: "Email on website" })}
        </div>
        <div className="space-y-3">
          {Field({ name: "address", label: "Address", multiline: true, rows: 3 })}
          {ShowToggle({ name: "show_address", label: "Address on website" })}
        </div>
        <div className="space-y-3">
          {Field({
            name: "map_embed_url",
            label: "Google Map",
            multiline: true,
            rows: 3,
            help: "In Google Maps, open your shop, click Share → Embed a map → Copy HTML, and paste it here.",
          })}
          {ShowToggle({ name: "show_map", label: "Map on website" })}
        </div>
      </Section>

      <Section
        title="Search engines and sharing"
        description="How your site appears on Google and when shared on WhatsApp or Facebook. Optional."
      >
        {Field({
          name: "seo_title",
          label: "Search title",
          help: "Up to 70 characters. Leave empty to use your business name.",
        })}
        {Field({
          name: "seo_description",
          label: "Search description",
          multiline: true,
          rows: 2,
          help: "Up to 160 characters.",
        })}
        <div className="space-y-2">
          <Label htmlFor="share-image" className="text-base">
            Share image
          </Label>
          <Controller
            control={form.control}
            name="share_image_url"
            render={({ field }) => (
              <SingleImageField
                id="share-image"
                value={field.value}
                onChange={(url) => field.onChange(url)}
                emptyLabel="No share image"
                previewClassName="h-28 w-52"
              />
            )}
          />
          <p className="text-ink-muted text-sm">
            Shown when your website link is shared. A wide photo (about 1200 × 630) works best.
          </p>
        </div>
      </Section>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-end gap-3 px-4 py-3 sm:px-6">
          {isDirty && <span className="text-ink-muted mr-auto text-sm">Unsaved changes</span>}
          <Button type="submit" size="lg" disabled={saving} className="min-w-36">
            {saving ? (
              <>
                <Loader2 className="size-5 animate-spin" aria-hidden /> Saving…
              </>
            ) : (
              "Save settings"
            )}
          </Button>
        </div>
      </div>
    </form>
  );
}
