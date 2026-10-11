"use client";

import { useId } from "react";
import { type Control, Controller, type FieldPath, type FieldValues } from "react-hook-form";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";

type FormInputProps<TValues extends FieldValues> = Omit<
  React.ComponentProps<typeof Input>,
  "name" | "value" | "defaultValue" | "onChange" | "onBlur"
> & {
  control: Control<TValues>;
  name: FieldPath<TValues>;
  label: React.ReactNode;
  description?: React.ReactNode;
  // Rendered on the right of the label, e.g. a "Forgot password?" link
  labelAddon?: React.ReactNode;
};

// A labelled text input wired to react-hook-form, with validation errors shown under it
export function FormInput<TValues extends FieldValues>({
  control,
  name,
  label,
  description,
  labelAddon,
  id,
  ...inputProps
}: FormInputProps<TValues>) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  return (
    <Controller
      control={control}
      name={name}
      render={({ field, fieldState }) => (
        <Field data-invalid={fieldState.invalid}>
          <div className="flex items-center justify-between gap-2">
            <FieldLabel htmlFor={inputId}>{label}</FieldLabel>
            {labelAddon}
          </div>
          <Input {...inputProps} {...field} id={inputId} aria-invalid={fieldState.invalid} />
          {description && <FieldDescription className="text-xs text-muted-foreground/80">{description}</FieldDescription>}
          {fieldState.invalid && <FieldError errors={[fieldState.error]} />}
        </Field>
      )}
    />
  );
}
