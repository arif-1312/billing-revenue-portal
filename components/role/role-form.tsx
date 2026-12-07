"use client";

import React from "react";
import { useForm, SubmitHandler } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Loader2, ArrowRight, ShieldCheck, RotateCcw, X } from "lucide-react";
import { Status } from "@prisma/client";
import { z } from "zod";

import { roleSchema } from "@/lib/validators";
import { roleDefaultValues } from "@/lib/constants";
import { createRole, updateRole } from "@/lib/actions/role";
import { Module } from "@/types";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  ThemedFormSection,
  themedCheckboxClassName,
  themedFieldClassName,
  themedInputClassName,
  themedLabelClassName,
  themedSelectTriggerClassName,
  themedSubmitButtonClassName,
  themedTextareaClassName,
} from "@/components/ui/form-theme";
import { FormHydrationFallback } from "@/components/ui/form-hydration-fallback";
import { useHydrated } from "@/hooks/use-hydrated";

type RoleModulePermission = {
  moduleId: string;
  canView: boolean;
  canCreate: boolean;
  canEdit: boolean;
  canDelete: boolean;
};

type PermissionKey = "canView" | "canCreate" | "canEdit" | "canDelete";

const PERMISSION_KEYS: PermissionKey[] = ["canView", "canCreate", "canEdit", "canDelete"];

function fullPermission(moduleId: string): RoleModulePermission {
  return {
    moduleId,
    canView: true,
    canCreate: true,
    canEdit: true,
    canDelete: true,
  };
}

function hasEveryPermission(permission?: RoleModulePermission) {
  return Boolean(
    permission?.canView &&
      permission.canCreate &&
      permission.canEdit &&
      permission.canDelete,
  );
}

type RoleFormData = {
  id?: string;
  roleModules?: RoleModulePermission[];
};

const RoleForm = ({
  data,
  update = false,
  modules,
  onSuccess,
  onCancel,
}: {
  data?: RoleFormData;
  update: boolean;
  modules: Module[];
  onSuccess?: () => void;
  onCancel?: () => void;
}) => {
  const router = useRouter();
  const id = data?.id;
  const isHydrated = useHydrated();

  const form = useForm<z.infer<typeof roleSchema>>({
    resolver: zodResolver(roleSchema),
    defaultValues: data || roleDefaultValues,
  });

  const [isPending, startTransition] = React.useTransition();
  const [selectedModules, setSelectedModules] = React.useState<RoleModulePermission[]>(
    update ? (data?.roleModules ?? []) : [],
  );
  const initialModules = React.useMemo(
    () => (update ? (data?.roleModules ?? []).map((permission) => ({ ...permission })) : []),
    [data?.roleModules, update],
  );

  if (!isHydrated) {
    return <FormHydrationFallback fields={3} sections={3} submitWidthClassName="w-36" />;
  }

  const onSubmit: SubmitHandler<z.infer<typeof roleSchema>> = (values) => {
    startTransition(async () => {
      const payload = {
        ...values,
        modules: selectedModules,
      };

      const res = update && id
        ? await updateRole(payload, id)
        : await createRole(payload);

      if (!res?.success) {
        toast.error("Error", {
          description: res?.message,
        });
      } else {
        toast.success(update ? "Role updated successfully" : "Role created successfully");
        if (onSuccess) onSuccess();
        else router.push("/admin/roles");
      }
    });
  };

  const resetChanges = () => {
    form.reset(data || roleDefaultValues);
    setSelectedModules(initialModules.map((permission) => ({ ...permission })));
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5">
        <ThemedFormSection
          title="Role Details"
          
        >
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <FormField
              control={form.control}
              name="name"
              render={({ field }) => (
                <FormItem className={themedFieldClassName}>
                  <FormLabel className={themedLabelClassName}>Role Name</FormLabel>
                  <FormControl>
                    <Input className={themedInputClassName} placeholder="Enter role name" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem className={themedFieldClassName}>
                  <FormLabel className={themedLabelClassName}>Status</FormLabel>
                  <FormControl>
                    <Select value={field.value} onValueChange={(value) => field.onChange(value as Status)}>
                      <SelectTrigger className={themedSelectTriggerClassName}>
                        <SelectValue placeholder="Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value={Status.ACTIVE}>Active</SelectItem>
                          <SelectItem value={Status.INACTIVE}>Inactive</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>
        </ThemedFormSection>

        <ThemedFormSection title="Role Notes">
          <FormField
            control={form.control}
            name="remark"
            render={({ field }) => (
              <FormItem className={themedFieldClassName}>
                <FormLabel className={themedLabelClassName}>Remark</FormLabel>
                <FormControl>
                  <Textarea
                    className={themedTextareaClassName}
                    placeholder="Enter Notes"
                    {...field}
                    value={field.value ?? ""}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </ThemedFormSection>

        <ThemedFormSection
          title="Permissions Matrix"
          description="Choose which modules this role can view, create, edit, and delete."
        >
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs font-medium text-muted-foreground">{modules.length} modules available</p>
            <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              className="border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground"
              onClick={() =>
                setSelectedModules(
                  modules.flatMap((module) =>
                    module.id ? [fullPermission(module.id)] : [],
                  ),
                )
              }
            >
              Select all
            </Button>
            <Button
              type="button"
              variant="outline"
              className="border-border bg-background text-foreground hover:bg-accent hover:text-accent-foreground"
              onClick={() => setSelectedModules([])}
            >
              Clear all
            </Button>
            </div>
          </div>
          <div className="max-h-[min(48vh,34rem)] overflow-y-auto overscroll-contain pr-1">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {modules.map((module) => {
              const moduleId = module.id ?? "";
              const selected = selectedModules.find(
                (selectedModule) => selectedModule.moduleId === moduleId,
              );

              return (
                <div
                  key={moduleId || module.name}
                  className="rounded-xl border border-border bg-gradient-to-br from-card to-muted/30 p-4 shadow-sm transition-colors hover:border-primary/40"
                >
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <div className="flex min-w-0 items-start gap-3">
                      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary">
                        <ShieldCheck className="size-[18px]" aria-hidden="true" />
                      </span>
                      <div className="min-w-0">
                        <h3 className="truncate text-sm font-semibold text-foreground sm:text-base">{module.name}</h3>
                        <p className="mt-1 line-clamp-2 text-xs leading-5 text-muted-foreground">{module.description || "Manage access for this module."}</p>
                      </div>
                    </div>
                    <label className="flex shrink-0 cursor-pointer items-center gap-2 rounded-full border border-border bg-background/70 px-2.5 py-1.5 text-xs font-semibold text-foreground transition-colors hover:border-primary/40">
                      <input
                        type="checkbox"
                        className={themedCheckboxClassName}
                        checked={hasEveryPermission(selected)}
                        aria-label={`All permissions for ${module.name}`}
                        onChange={() => {
                          setSelectedModules((prev) => {
                            const current = prev.find((item) => item.moduleId === moduleId);
                            const rest = prev.filter((item) => item.moduleId !== moduleId);
                            return hasEveryPermission(current)
                              ? rest
                              : [...rest, fullPermission(moduleId)];
                          });
                        }}
                      />
                      All
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-sm text-foreground">
                    {PERMISSION_KEYS.map((key) => {
                      const permission = key.slice(3).toLowerCase();

                      return (
                        <label
                          key={permission}
                          className="flex min-h-10 cursor-pointer items-center gap-2.5 rounded-lg border border-border bg-muted/40 px-3 py-2 font-medium capitalize transition-colors hover:border-primary/40 hover:bg-accent has-[:checked]:border-primary/50 has-[:checked]:bg-primary/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring"
                        >
                          <input
                            type="checkbox"
                            className={themedCheckboxClassName}
                            aria-label={`${permission} ${module.name}`}
                            checked={selected?.[key] || false}
                            onChange={() => {
                              setSelectedModules((prev) => {
                                const exists = prev.find(
                                  (item) => item.moduleId === moduleId,
                                );

                                if (!exists) {
                                  return [
                                    ...prev,
                                    {
                                      moduleId,
                                      canView: permission === "view",
                                      canCreate: permission === "create",
                                      canEdit: permission === "edit",
                                      canDelete: permission === "delete",
                                    },
                                  ];
                                }

                                return prev.map((item) =>
                                  item.moduleId === moduleId
                                    ? { ...item, [key]: !item[key] }
                                    : item,
                                );
                              });
                            }}
                          />
                          {permission}
                        </label>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
          </div>
        </ThemedFormSection>

        <div className="sticky bottom-0 -mx-5 flex flex-col-reverse gap-2 border-t border-border bg-card/95 px-5 py-4 backdrop-blur sm:-mx-6 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex gap-2">
            <Button type="button" variant="outline" onClick={resetChanges} disabled={isPending}>
              <RotateCcw className="size-4" /> Reset
            </Button>
            {onCancel && <Button type="button" variant="ghost" onClick={onCancel} disabled={isPending}><X className="size-4" /> Cancel</Button>}
          </div>
          <Button type="submit" disabled={isPending} className={themedSubmitButtonClassName}>
            {isPending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ArrowRight className="h-4 w-4" />
            )}
            {update ? "Save Changes" : "Create Role"}
          </Button>
        </div>
      </form>
    </Form>
  );
};

export default RoleForm;
