"use client";

import * as React from "react";
import { Check, ChevronsUpDown, Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";

export type SearchableOption = {
  value: string;
  label: string;
  code?: string | null;
  searchText?: string | null;
};

type SearchableCreateSelectProps = {
  options: SearchableOption[];
  value?: string | null;
  onValueChange: (value: string) => void;
  placeholder: string;
  ariaLabel: string;
  canCreate?: boolean;
  addMoreLabel?: string;
  createTitle?: string;
  createDescription?: string;
  className?: string;
  renderCreateForm?: (
    initialName: string,
    onCreated: (option: SearchableOption) => void,
  ) => React.ReactNode;
};

export function SearchableCreateSelect({
  options,
  value,
  onValueChange,
  placeholder,
  ariaLabel,
  canCreate = false,
  addMoreLabel = "Add More",
  createTitle = addMoreLabel,
  createDescription = "Enter the details for this new option.",
  className,
  renderCreateForm,
}: SearchableCreateSelectProps) {
  const [open, setOpen] = React.useState(false);
  const [createOpen, setCreateOpen] = React.useState(false);
  const [createName, setCreateName] = React.useState("");
  const [query, setQuery] = React.useState("");
  const [activeIndex, setActiveIndex] = React.useState(0);
  const triggerRef = React.useRef<HTMLButtonElement>(null);
  const createDialogWasOpen = React.useRef(false);
  const listId = React.useId();
  const searchInputId = `${listId}-search`;

  const selected = options.find((option) => option.value === value);
  const normalizedQuery = query.trim().toLocaleLowerCase();
  const filtered = options.filter((option) => {
    const searchableValues = [option.label, option.code, option.searchText];
    return searchableValues.some((part) =>
      part?.toLocaleLowerCase().includes(normalizedQuery),
    );
  });
  const exactDuplicate = normalizedQuery.length > 0 && options.some((option) => {
    const uniqueValues = [option.label, option.code];
    return uniqueValues.some(
      (part) => part?.trim().toLocaleLowerCase() === normalizedQuery,
    );
  });
  const activeOption = filtered[Math.min(activeIndex, Math.max(filtered.length - 1, 0))];

  const handleSearchKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
      triggerRef.current?.focus();
      return;
    }

    if (event.key === "ArrowDown" && filtered.length > 0) {
      event.preventDefault();
      setActiveIndex((index) => (index + 1) % filtered.length);
      return;
    }

    if (event.key === "ArrowUp" && filtered.length > 0) {
      event.preventDefault();
      setActiveIndex((index) => (index - 1 + filtered.length) % filtered.length);
      return;
    }

    if (event.key === "Enter" && activeOption) {
      event.preventDefault();
      onValueChange(activeOption.value);
      setOpen(false);
    }
  };

  const openCreateDialog = () => {
    const initialName = filtered.length === 0 ? query.trim() : "";
    setOpen(false);
    setCreateName(initialName);
    setCreateOpen(true);
  };

  const handleCreated = (option: SearchableOption) => {
    onValueChange(option.value);
    setCreateOpen(false);
  };

  React.useEffect(() => {
    if (createOpen) {
      createDialogWasOpen.current = true;
    } else if (createDialogWasOpen.current) {
      createDialogWasOpen.current = false;
      triggerRef.current?.focus();
    }
  }, [createOpen]);

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            ref={triggerRef}
            onClick={() => {
              setQuery("");
              setActiveIndex(0);
            }}
            type="button"
            variant="outline"
            role="combobox"
            aria-label={ariaLabel}
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            className={cn("h-10 w-full justify-between rounded-lg border-border bg-card text-left font-normal text-foreground hover:bg-accent", className)}
          >
            <span className={cn("truncate", !selected && "text-muted-foreground")}>
              {selected?.label ?? placeholder}
            </span>
            <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" aria-hidden="true" />
          </Button>
        </PopoverTrigger>
        <PopoverContent
          align="start"
          className="w-[var(--radix-popover-trigger-width)] min-w-56 overflow-hidden p-0"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            document.getElementById(searchInputId)?.focus();
          }}
        >
          <div className="flex items-center gap-2 border-b border-border px-3">
            <Search className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            <Input
              id={searchInputId}
              role="combobox"
              aria-label={`Search ${ariaLabel}`}
              aria-autocomplete="list"
              aria-expanded="true"
              aria-controls={listId}
              aria-activedescendant={activeOption ? `${listId}-option-${activeIndex}` : undefined}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setActiveIndex(0);
              }}
              onKeyDown={handleSearchKeyDown}
              placeholder={`Search ${ariaLabel.toLocaleLowerCase()}...`}
              className="h-11 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
            />
          </div>

          <div
            id={listId}
            role="listbox"
            aria-label={`${ariaLabel} options`}
            className="max-h-56 overflow-y-auto p-1"
          >
            {filtered.length > 0 ? filtered.map((option, index) => (
              <button
                id={`${listId}-option-${index}`}
                key={option.value}
                type="button"
                role="option"
                aria-selected={option.value === value}
                className={cn(
                  "flex min-h-9 w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-sm text-foreground outline-none transition-colors hover:bg-accent focus-visible:bg-accent",
                  index === activeIndex && "bg-accent",
                )}
                onMouseMove={() => setActiveIndex(index)}
                onClick={() => {
                  onValueChange(option.value);
                  setOpen(false);
                }}
              >
                <Check className={cn("size-4 shrink-0 text-primary", option.value === value ? "opacity-100" : "opacity-0")} aria-hidden="true" />
                <span className="min-w-0 flex-1 truncate">{option.label}</span>
                {option.code ? (
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {option.code}
                  </span>
                ) : null}
              </button>
            )) : (
              <p className="px-3 py-6 text-center text-sm text-muted-foreground">No matching options.</p>
            )}
          </div>

          {canCreate && renderCreateForm ? (
            <div className="sticky bottom-0 border-t border-border bg-popover p-2">
              <Button
                type="button"
                variant="ghost"
                disabled={exactDuplicate}
                className="h-9 w-full justify-start gap-2 text-primary hover:bg-accent disabled:text-muted-foreground"
                onClick={openCreateDialog}
              >
                <Plus className="size-4" aria-hidden="true" />
                {exactDuplicate ? "Already in the list" : addMoreLabel}
              </Button>
            </div>
          ) : null}
        </PopoverContent>
      </Popover>

      {canCreate && renderCreateForm ? (
        <Dialog open={createOpen} onOpenChange={setCreateOpen}>
          <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>{createTitle}</DialogTitle>
              <DialogDescription>{createDescription}</DialogDescription>
            </DialogHeader>
            {createOpen ? renderCreateForm(createName, handleCreated) : null}
          </DialogContent>
        </Dialog>
      ) : null}
    </>
  );
}
