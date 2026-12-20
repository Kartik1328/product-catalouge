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
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { useState, useTransition } from "react";
import { toast } from "sonner";
import {
  ArrowDown,
  ArrowUp,
  Check,
  GripVertical,
  Loader2,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import {
  createCategory,
  deleteCategory,
  renameCategory,
  reorderCategories,
} from "@/actions/categories";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AdminCategory } from "@/lib/queries/admin";
import { cn } from "@/lib/utils";

export function CategoryManager({ categories }: { categories: AdminCategory[] }) {
  const [order, setOrder] = useState(categories);
  const [newName, setNewName] = useState("");
  const [adding, startAdding] = useTransition();
  const [, startSaving] = useTransition();

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 200, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  function saveOrder(next: AdminCategory[]) {
    const previous = order;
    setOrder(next);
    startSaving(async () => {
      const result = await reorderCategories(next.map((c) => c.id));
      if (result.ok) toast.success(result.message);
      else {
        setOrder(previous);
        toast.error(result.error);
      }
    });
  }

  function move(index: number, by: -1 | 1) {
    const to = index + by;
    if (to < 0 || to >= order.length) return;
    saveOrder(arrayMove(order, index, to));
  }

  function onDragEnd({ active, over }: DragEndEvent) {
    if (!over || active.id === over.id) return;
    const from = order.findIndex((c) => c.id === active.id);
    const to = order.findIndex((c) => c.id === over.id);
    if (from !== -1 && to !== -1) saveOrder(arrayMove(order, from, to));
  }

  function add(e: React.FormEvent) {
    e.preventDefault();
    if (!newName.trim()) return;
    startAdding(async () => {
      const result = await createCategory(newName);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setNewName("");
    });
  }

  return (
    <div className="space-y-6">
      <form
        onSubmit={add}
        className="flex flex-col gap-2 rounded-2xl border bg-white p-4 shadow-sm sm:flex-row sm:p-5"
      >
        <label htmlFor="new-category" className="sr-only">
          New category name
        </label>
        <Input
          id="new-category"
          placeholder="New category name, e.g. Kitchen Appliances"
          value={newName}
          maxLength={80}
          onChange={(e) => setNewName(e.target.value)}
        />
        <Button type="submit" disabled={adding || !newName.trim()} className="shrink-0">
          {adding ? (
            <Loader2 className="size-5 animate-spin" aria-hidden />
          ) : (
            <Plus className="size-5" aria-hidden />
          )}
          Add category
        </Button>
      </form>

      {order.length === 0 ? (
        <div className="rounded-2xl border border-dashed bg-white p-10 text-center">
          <p className="text-lg font-semibold">No categories yet</p>
          <p className="text-ink-muted mt-1">Add your first category above.</p>
        </div>
      ) : (
        <>
          <p className="text-ink-muted text-sm">
            Categories appear on the website in this order. Drag the ⋮⋮ handle to change it
            <span className="hidden sm:inline">, or use the arrows</span>.
          </p>
          <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
            <SortableContext items={order.map((c) => c.id)} strategy={verticalListSortingStrategy}>
              <ul className="divide-y overflow-hidden rounded-2xl border bg-white shadow-sm">
                {order.map((category, index) => (
                  <CategoryRow
                    key={category.id}
                    category={category}
                    isFirst={index === 0}
                    isLast={index === order.length - 1}
                    onMoveUp={() => move(index, -1)}
                    onMoveDown={() => move(index, 1)}
                  />
                ))}
              </ul>
            </SortableContext>
          </DndContext>
        </>
      )}
    </div>
  );
}

function CategoryRow({
  category,
  isFirst,
  isLast,
  onMoveUp,
  onMoveDown,
}: {
  category: AdminCategory;
  isFirst: boolean;
  isLast: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: category.id,
  });
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [pending, startTransition] = useTransition();

  function rename() {
    if (name.trim() === category.name) {
      setEditing(false);
      return;
    }
    startTransition(async () => {
      const result = await renameCategory(category.id, name);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      toast.success(result.message);
      setEditing(false);
    });
  }

  function remove() {
    startTransition(async () => {
      const result = await deleteCategory(category.id);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      setConfirmDelete(false);
      toast.success(result.message);
    });
  }

  const count = category.productCount;
  const countText = `${count} ${count === 1 ? "product" : "products"}`;

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "flex items-center gap-2 bg-white px-2 py-2 sm:px-3",
        isDragging && "ring-teal relative z-10 shadow-lg ring-2",
      )}
    >
      <button
        type="button"
        className="text-ink-muted hover:bg-subtle inline-flex size-11 shrink-0 cursor-grab touch-manipulation items-center justify-center rounded-lg active:cursor-grabbing"
        aria-label={`Reorder ${category.name}. Press space, then arrow keys to move.`}
        {...attributes}
        {...listeners}
      >
        <GripVertical className="size-5" aria-hidden />
      </button>

      {editing ? (
        <form
          className="flex flex-1 flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            rename();
          }}
        >
          <label htmlFor={`rename-${category.id}`} className="sr-only">
            Category name
          </label>
          <Input
            id={`rename-${category.id}`}
            autoFocus
            value={name}
            maxLength={80}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Escape") {
                setName(category.name);
                setEditing(false);
              }
            }}
            className="min-w-0 flex-1"
          />
          <Button type="submit" size="icon" disabled={pending} aria-label="Save name">
            {pending ? <Loader2 className="size-5 animate-spin" /> : <Check className="size-5" />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Cancel"
            onClick={() => {
              setName(category.name);
              setEditing(false);
            }}
          >
            <X className="size-5" />
          </Button>
        </form>
      ) : (
        <>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{category.name}</p>
            <p className="text-ink-muted text-sm">{countText}</p>
          </div>
          <div className="flex shrink-0 items-center">
            <button
              type="button"
              onClick={onMoveUp}
              disabled={isFirst}
              className="text-ink-muted hover:bg-subtle hidden size-11 items-center justify-center rounded-lg disabled:opacity-30 sm:inline-flex"
              aria-label={`Move ${category.name} up`}
            >
              <ArrowUp className="size-5" />
            </button>
            <button
              type="button"
              onClick={onMoveDown}
              disabled={isLast}
              className="text-ink-muted hover:bg-subtle hidden size-11 items-center justify-center rounded-lg disabled:opacity-30 sm:inline-flex"
              aria-label={`Move ${category.name} down`}
            >
              <ArrowDown className="size-5" />
            </button>
            <button
              type="button"
              onClick={() => setEditing(true)}
              className="text-navy hover:bg-subtle inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-lg px-3 font-medium"
              aria-label={`Rename ${category.name}`}
            >
              <Pencil className="size-4" aria-hidden />
              <span className="hidden sm:inline">Rename</span>
            </button>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="text-ink-muted hover:text-destructive hover:bg-destructive/5 inline-flex size-11 items-center justify-center rounded-lg"
              aria-label={`Delete ${category.name}`}
            >
              <Trash2 className="size-5" aria-hidden />
            </button>
          </div>
        </>
      )}

      <AlertDialog open={confirmDelete} onOpenChange={setConfirmDelete}>
        <AlertDialogContent className="data-[size=default]:max-w-md data-[size=default]:sm:max-w-md">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-lg font-semibold">
              Delete the category <em>{category.name}</em>?
            </AlertDialogTitle>
            <AlertDialogDescription className="text-ink text-base">
              {count > 0
                ? `${countText} will become uncategorised. The products themselves are not deleted.`
                : "No products are in this category."}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={pending}>Cancel</AlertDialogCancel>
            <Button
              onClick={remove}
              disabled={pending}
              className="bg-destructive hover:bg-destructive/90 text-white"
            >
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Delete category
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </li>
  );
}
