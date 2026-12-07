"use client";

import * as React from "react";
import { Status } from "@prisma/client";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { createCustomer } from "@/lib/actions/customer";
import { createVendor } from "@/lib/actions/vendor";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { SearchableOption } from "@/components/ui/searchable-create-select";
import { themedInputClassName } from "@/components/ui/form-theme";

type QuickCreatePartyFormProps = {
  kind: "customer" | "vendor";
  initialName: string;
  existingOptions: SearchableOption[];
  onCreated: (option: SearchableOption) => void;
};

type FieldErrors = Partial<Record<"name" | "code" | "phone", string>>;

export function QuickCreatePartyForm({
  kind,
  initialName,
  existingOptions,
  onCreated,
}: QuickCreatePartyFormProps) {
  const [name, setName] = React.useState(initialName);
  const [code, setCode] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [errors, setErrors] = React.useState<FieldErrors>({});
  const [isPending, startTransition] = React.useTransition();
  const isCustomer = kind === "customer";
  const noun = isCustomer ? "Customer" : "Vendor";

  const submit = () => {
    const nextErrors: FieldErrors = {};
    const cleanName = name.trim();
    const cleanCode = code.trim();
    const cleanPhone = phone.trim();

    if (!cleanName) nextErrors.name = `${noun} name is required.`;
    if (!cleanCode) nextErrors.code = `${noun} code is required.`;
    if (!cleanPhone) nextErrors.phone = "Phone is required.";

    const normalizedName = cleanName.toLocaleLowerCase();
    const normalizedCode = cleanCode.toLocaleLowerCase();
    const duplicateName = existingOptions.some(
      (option) => option.label.trim().toLocaleLowerCase() === normalizedName,
    );
    const duplicateCode = existingOptions.some(
      (option) => option.code?.trim().toLocaleLowerCase() === normalizedCode,
    );

    if (duplicateName) {
      nextErrors.name = `A ${noun.toLocaleLowerCase()} with this name already exists.`;
    }
    if (duplicateCode) {
      nextErrors.code = `This ${noun.toLocaleLowerCase()} code is already in use.`;
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      return;
    }

    startTransition(async () => {
      const result = isCustomer
        ? await createCustomer({
            customerCode: cleanCode,
            firstName: cleanName,
            phone: cleanPhone,
            status: Status.ACTIVE,
          }, { revalidate: false })
        : await createVendor({
            vendorCode: cleanCode,
            firstName: cleanName,
            phone: cleanPhone,
            status: Status.ACTIVE,
          });

      if (!result.success) {
        toast.error(`${noun} could not be added`, { description: result.message });
        return;
      }

      const id = isCustomer
        ? "customerId" in result
          ? result.customerId
          : undefined
        : "vendorId" in result
          ? result.vendorId
          : undefined;
      if (!id) {
        toast.error(`${noun} was saved but could not be selected. Refresh the page and try again.`);
        return;
      }

      toast.success(`${noun} added successfully.`);
      onCreated({ value: id, label: cleanName, code: cleanCode });
    });
  };

  return (
    <div
      role="group"
      aria-label={`Add ${noun.toLocaleLowerCase()}`}
      className="space-y-4"
      onKeyDown={(event) => {
        const isInputEnter =
          event.key === "Enter" && event.target instanceof HTMLInputElement;
        if (!isInputEnter) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();
        submit();
      }}
    >
      <Field
        label={`${noun} name`}
        value={name}
        error={errors.name}
        autoFocus
        onChange={(value) => {
          setName(value);
          setErrors((current) => ({ ...current, name: undefined }));
        }}
      />
      <Field
        label={`${noun} code`}
        value={code}
        error={errors.code}
        onChange={(value) => {
          setCode(value);
          setErrors((current) => ({ ...current, code: undefined }));
        }}
      />
      <Field
        label="Phone"
        value={phone}
        error={errors.phone}
        onChange={(value) => {
          setPhone(value);
          setErrors((current) => ({ ...current, phone: undefined }));
        }}
      />
      <div className="flex justify-end pt-1">
        <Button type="button" onClick={submit} disabled={isPending}>
          {isPending ? <Loader2 className="size-4 animate-spin" /> : null}
          Add {noun}
        </Button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  error,
  autoFocus,
  onChange,
}: {
  label: string;
  value: string;
  error?: string;
  autoFocus?: boolean;
  onChange: (value: string) => void;
}) {
  const id = React.useId();
  const errorId = `${id}-error`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {label} <span aria-hidden="true">*</span>
      </label>
      <Input
        id={id}
        autoFocus={autoFocus}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={themedInputClassName}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
      />
      {error ? (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
