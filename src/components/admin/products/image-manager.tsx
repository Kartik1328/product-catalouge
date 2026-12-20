"use client";

import {
  closestCenter,
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  rectSortingStrategy,
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import Image from "next/image";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { GripVertical, ImagePlus, Loader2, RefreshCw, Star, Trash2 } from "lucide-react";
import { discardUploads } from "@/actions/products";
import { ALLOWED_IMAGE_TYPES } from "@/lib/storage";
import { checkImageFile, compressAndUpload, UploadError } from "@/lib/upload-image";
import { cn } from "@/lib/utils";

export type FormImage = { url: string; storage_path: string | null };

const MAX_PHOTOS = 12;
const ACCEPT = ALLOWED_IMAGE_TYPES.join(",");

type Props = {
  value: FormImage[];
  onChange: (next: FormImage[]) => void;
  invalid?: boolean;
};

/**
 * Photos for a product. First photo = main photo. Drag to reorder (mouse, touch
 * or keyboard), or use "Make main photo". New photos are compressed and uploaded
 * straight away; the product's photo list is saved with the form.
 */
export function ImageManager({ value, onChange, invalid }: Props) {
  const [uploading, setUploading] = useState<string[]>([]);
  const [dragOver, setDragOver] = useState(false);
  const addInput = useRef<HTMLInputElement>(null);
  // Files uploaded in this session and not yet saved: safe to delete if removed.
  const sessionUploads = useRef(new Set<string>());
  // Always work with the latest list (uploads finish asynchronously).
  const latest = useRef(value);
  latest.current = value;

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function discardIfUnsaved(image: FormImage) {
    if (image.storage_path && sessionUploads.current.has(image.storage_path)) {
      sessionUploads.current.delete(image.storage_path);
      void discardUploads([image.storage_path]);
    }
  }

  async function uploadOne(file: File) {
    const uploaded = await compressAndUpload(file, "products");
    sessionUploads.current.add(uploaded.storage_path);
    return uploaded;
  }

  async function addFiles(files: File[]) {
    const room = MAX_PHOTOS - latest.current.length - uploading.length;
    if (room <= 0) {
      toast.error(`You can add up to ${MAX_PHOTOS} photos.`);
      return;
    }
    const accepted: File[] = [];
    for (const file of files.slice(0, room)) {
      const problem = checkImageFile(file);
      if (problem) toast.error(problem);
      else accepted.push(file);
    }
    if (files.length > room) toast.error(`Only ${room} more photo(s) can be added.`);

    for (const file of accepted) {
      const key = `${file.name}-${crypto.randomUUID()}`;
      setUploading((u) => [...u, key]);
      try {
        const uploaded = await uploadOne(file);
        onChange([...latest.current, uploaded]);
      } catch (e) {
        toast.error(e instanceof UploadError ? e.message : "A photo could not be uploaded.");
      } finally {
        setUploading((u) => u.filter((k) => k !== key));
      }
    }
  }

  async function replaceAt(index: number, file: File) {
    const old = latest.current[index];
    if (!old) return;
    const key = `replace-${index}`;
    setUploading((u) => [...u, key]);
    try {
      const uploaded = await uploadOne(file);
      const next = [...latest.current];
      const at = next.findIndex((i) => i.url === old.url);
      if (at === -1) return;
      next[at] = uploaded;
      onChange(next);
      discardIfUnsaved(old);
      toast.success("Photo replaced. Click Save to keep this change.");
    } catch (e) {
      toast.error(e instanceof UploadError ? e.message : "The photo could not be replaced.");
    } finally {
      setUploading((u) => u.filter((k) => k !== key));
    }
  }

  function removeAt(index: number) {
    const img = latest.current[index];
    if (!img) return;
    onChange(latest.current.filter((_, i) => i !== index));
    discardIfUnsaved(img);
  }

  function makeMain(index: number) {
    onChange(arrayMove(latest.current, index, 0));
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = value.findIndex((i) => i.url === active.id);
    const to = value.findIndex((i) => i.url === over.id);
    if (from !== -1 && to !== -1) onChange(arrayMove(value, from, to));
  }

  const busy = uploading.length > 0;

  return (
    <div className="space-y-4">
      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={value.map((i) => i.url)} strategy={rectSortingStrategy}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {value.map((img, index) => (
              <SortablePhoto
                key={img.url}
                image={img}
                index={index}
                onMakeMain={() => makeMain(index)}
                onRemove={() => removeAt(index)}
                onReplace={(file) => replaceAt(index, file)}
              />
            ))}
            {uploading.map((key) => (
              <li
                key={key}
                className="bg-subtle text-ink-muted flex aspect-[4/3] flex-col items-center justify-center gap-2 rounded-xl border border-dashed"
              >
                <Loader2 className="size-6 animate-spin" aria-hidden />
                <span className="text-sm">Uploading…</span>
              </li>
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      {value.length + uploading.length < MAX_PHOTOS && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragOver(true);
          }}
          onDragLeave={() => setDragOver(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            void addFiles(Array.from(e.dataTransfer.files));
          }}
          className={cn(
            "flex flex-col items-center gap-3 rounded-xl border-2 border-dashed p-6 text-center transition",
            dragOver
              ? "border-teal bg-teal/5"
              : invalid
                ? "border-destructive/60"
                : "border-slate-300",
          )}
        >
          <ImagePlus className="text-teal-dark size-8" aria-hidden />
          <button
            type="button"
            onClick={() => addInput.current?.click()}
            disabled={busy}
            className="bg-navy hover:bg-navy-light inline-flex min-h-11 items-center gap-2 rounded-lg px-5 font-semibold text-white disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : null}
            {value.length === 0 ? "Add photos" : "Add more photos"}
          </button>
          <p className="text-ink-muted text-sm">
            JPG, PNG or WebP, up to 5 MB each. Photos are resized automatically.
            <span className="hidden sm:inline"> You can also drag photos here.</span>
          </p>
          <input
            ref={addInput}
            type="file"
            accept={ACCEPT}
            multiple
            className="sr-only"
            tabIndex={-1}
            aria-hidden
            onChange={(e) => {
              void addFiles(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
        </div>
      )}

      {value.length > 1 && (
        <p className="text-ink-muted text-sm">
          The first photo is the main photo. Drag photos to change the order, or use “Make main”.
        </p>
      )}
    </div>
  );
}

function SortablePhoto({
  image,
  index,
  onMakeMain,
  onRemove,
  onReplace,
}: {
  image: FormImage;
  index: number;
  onMakeMain: () => void;
  onRemove: () => void;
  onReplace: (file: File) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: image.url,
  });
  const replaceInput = useRef<HTMLInputElement>(null);
  const isMain = index === 0;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "relative overflow-hidden rounded-xl border bg-white",
        isDragging && "ring-teal z-10 shadow-lg ring-2",
        isMain && "ring-navy ring-2",
      )}
    >
      <div
        className="bg-subtle relative aspect-[4/3] cursor-grab touch-manipulation active:cursor-grabbing"
        {...attributes}
        {...listeners}
        aria-label={`Photo ${index + 1}${isMain ? " (main photo)" : ""}. Press space, then arrow keys to move.`}
      >
        <Image
          src={image.url}
          alt=""
          fill
          sizes="(min-width: 1024px) 20vw, (min-width: 640px) 30vw, 50vw"
          unoptimized={image.url.endsWith(".svg") || image.url.startsWith("blob:")}
          className="pointer-events-none object-cover"
        />
        <span
          className="text-ink absolute top-2 right-2 rounded-md bg-white/90 p-1 shadow-sm"
          aria-hidden
        >
          <GripVertical className="size-4" />
        </span>
        {isMain && (
          <span className="bg-navy absolute top-2 left-2 rounded-md px-2 py-1 text-xs font-semibold text-white">
            Main photo
          </span>
        )}
      </div>

      <div className="flex items-center justify-between gap-1 p-1.5">
        {isMain ? (
          <span className="text-ink-muted px-2 text-sm">Shown first</span>
        ) : (
          <button
            type="button"
            onClick={onMakeMain}
            className="text-navy hover:bg-subtle inline-flex min-h-10 items-center gap-1 rounded-md px-2 text-sm font-medium"
          >
            <Star className="size-4" aria-hidden /> Make main
          </button>
        )}
        <div className="flex">
          <button
            type="button"
            onClick={() => replaceInput.current?.click()}
            className="text-ink-muted hover:text-navy hover:bg-subtle inline-flex size-10 items-center justify-center rounded-md"
            aria-label={`Replace photo ${index + 1}`}
            title="Replace photo"
          >
            <RefreshCw className="size-4" />
          </button>
          <button
            type="button"
            onClick={onRemove}
            className="text-ink-muted hover:text-destructive hover:bg-destructive/5 inline-flex size-10 items-center justify-center rounded-md"
            aria-label={`Remove photo ${index + 1}`}
            title="Remove photo"
          >
            <Trash2 className="size-4" />
          </button>
        </div>
      </div>
      <input
        ref={replaceInput}
        type="file"
        accept={ACCEPT}
        className="sr-only"
        tabIndex={-1}
        aria-hidden
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) onReplace(file);
          e.target.value = "";
        }}
      />
    </li>
  );
}
