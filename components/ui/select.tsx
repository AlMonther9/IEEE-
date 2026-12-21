"use client";

import * as React from "react";
import { Select as SelectPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

export type SelectTone = "light" | "dark";
export type SelectSize = "xs" | "sm" | "md" | "lg";
export type SelectVariant = "default" | "accent";

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  description?: string;
}

const EMPTY_VALUE_SENTINEL = "__ieee_select_empty__";

interface SelectContextValue {
  tone: SelectTone;
  size: SelectSize;
  variant: SelectVariant;
  portalContainer: HTMLElement | null;
  registerTriggerNode: (node: HTMLButtonElement | null) => void;
}

const SelectDesignContext = React.createContext<SelectContextValue>({
  tone: "light",
  size: "md",
  variant: "default",
  portalContainer: null,
  registerTriggerNode: () => {},
});

const TRIGGER_SIZE_CLASSES: Record<SelectSize, string> = {
  xs: "h-[30px] px-2.5 rounded-[7px] text-[12px] leading-[16px] gap-1.5",
  sm: "h-[34px] px-3 rounded-[8px] text-[13px] leading-[18px] gap-2",
  md: "h-[40px] px-3.5 rounded-[10px] text-[13px] leading-[20px] gap-2",
  lg: "h-[48px] px-4 rounded-[14px] text-[16px] leading-[22px] gap-3",
};

const ITEM_SIZE_CLASSES: Record<SelectSize, string> = {
  xs: "min-h-[34px] px-2.5 py-1.5 text-[12px] leading-[18px]",
  sm: "min-h-[36px] px-2.5 py-1.5 text-[13px] leading-[18px]",
  md: "min-h-[40px] px-[10px] py-2 text-[14px] leading-[20px]",
  lg: "min-h-[40px] px-[10px] py-2 text-[14px] leading-[20px]",
};

function mergeRefs<T>(
  ...refs: Array<React.Ref<T> | undefined>
): React.RefCallback<T> {
  return (node) => {
    for (const ref of refs) {
      if (!ref) continue;
      if (typeof ref === "function") {
        ref(node);
      } else {
        (ref as React.MutableRefObject<T | null>).current = node;
      }
    }
  };
}

export interface SelectProps
  extends React.ComponentPropsWithoutRef<typeof SelectPrimitive.Root> {
  tone?: SelectTone;
  size?: SelectSize;
  variant?: SelectVariant;
}

function Select({
  tone = "light",
  size = "md",
  variant = "default",
  children,
  ...props
}: SelectProps) {
  const [portalContainer, setPortalContainer] =
    React.useState<HTMLElement | null>(null);

  const registerTriggerNode = React.useCallback(
    (node: HTMLButtonElement | null) => {
      if (!node) return;
      // When rendered inside a native `<dialog>` opened with `showModal()`,
      // portal into that dialog so the menu sits in the top layer and stays interactive.
      const parentDialog = node.closest("dialog");
      setPortalContainer(
        parentDialog instanceof HTMLElement ? parentDialog : null
      );
    },
    []
  );

  const ctx = React.useMemo<SelectContextValue>(
    () => ({
      tone,
      size,
      variant,
      portalContainer,
      registerTriggerNode,
    }),
    [tone, size, variant, portalContainer, registerTriggerNode]
  );

  return (
    <SelectDesignContext.Provider value={ctx}>
      <SelectPrimitive.Root {...props}>{children}</SelectPrimitive.Root>
    </SelectDesignContext.Provider>
  );
}

const SelectGroup = SelectPrimitive.Group;
const SelectValue = SelectPrimitive.Value;

const SelectTrigger = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Trigger>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Trigger>
>(({ className, children, ...props }, ref) => {
  const { tone, size, variant, registerTriggerNode } =
    React.useContext(SelectDesignContext);

  const toneClasses =
    tone === "dark"
      ? "border border-white/20 bg-white/[0.05] text-white backdrop-blur-xl shadow-[inset_0_1px_0_rgba(255,255,255,0.1)] data-[placeholder]:text-slate-300/75 hover:bg-white/[0.09] hover:border-white/30 focus-visible:border-primary-blue/70 focus-visible:bg-white/[0.08] focus-visible:ring-2 focus-visible:ring-primary-blue/35 data-[state=open]:bg-white/[0.1] data-[state=open]:border-white/35 data-[state=open]:ring-2 data-[state=open]:ring-primary-blue/35"
      : variant === "accent"
        ? "bg-white border border-[#e2e8f0] font-medium text-[#0917a9] data-[placeholder]:text-[#0917a9] hover:border-[#cbd5e1] hover:bg-[#f8fafc] focus-visible:border-[#0c1dda] focus-visible:bg-[#f8fafc] focus-visible:ring-2 focus-visible:ring-[#0c1dda]/15 data-[state=open]:border-[#0c1dda] data-[state=open]:bg-[#f8fafc] data-[state=open]:ring-2 data-[state=open]:ring-[#0c1dda]/15"
        : "bg-white border border-[#e2e8f0] font-normal text-[#010318] data-[placeholder]:text-[#94a3b8] hover:border-[#cbd5e1] hover:bg-[#f8fafc] focus-visible:border-[#0c1dda] focus-visible:bg-[#f8fafc] focus-visible:ring-2 focus-visible:ring-[#0c1dda]/15 data-[state=open]:border-[#0c1dda] data-[state=open]:bg-[#f8fafc] data-[state=open]:ring-2 data-[state=open]:ring-[#0c1dda]/15";

  const iconSize = size === "lg" ? 20 : size === "xs" ? 14 : 16;

  return (
    <SelectPrimitive.Trigger
      ref={mergeRefs(ref, registerTriggerNode)}
      className={cn(
        "group inline-flex w-full cursor-pointer items-center justify-between text-left transition-[border-color,background-color,box-shadow] duration-150 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-55 [&>span:first-child]:min-w-0 [&>span:first-child]:truncate",
        TRIGGER_SIZE_CLASSES[size],
        toneClasses,
        className
      )}
      {...props}
    >
      {children}
      <SelectPrimitive.Icon asChild>
        <span
          aria-hidden="true"
          className="flex shrink-0 items-center justify-center transition-transform duration-200 ease-out group-data-[state=open]:rotate-180 motion-reduce:transition-none"
        >
          {/* Exact Figma chevron-down asset (node 11:6121) */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/admin/icons/chevron-down.svg"
            alt=""
            width={iconSize}
            height={iconSize}
            style={{ width: iconSize, height: iconSize }}
            className={cn(
              "block shrink-0 select-none",
              tone === "dark" && "brightness-0 invert opacity-85"
            )}
          />
        </span>
      </SelectPrimitive.Icon>
    </SelectPrimitive.Trigger>
  );
});
SelectTrigger.displayName = SelectPrimitive.Trigger.displayName;

const SelectContent = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Content>
>(
  (
    {
      className,
      children,
      position = "popper",
      sideOffset = 6,
      collisionPadding = 8,
      align = "start",
      ...props
    },
    ref
  ) => {
    const { tone, portalContainer } = React.useContext(SelectDesignContext);

    const surfaceClasses =
      tone === "dark"
        ? "rounded-2xl border border-white/25 bg-[#060f28]/65 bg-gradient-to-b from-white/[0.09] via-white/[0.04] to-white/[0.02] text-white backdrop-blur-xl backdrop-saturate-150 shadow-[0_20px_50px_rgba(2,4,10,0.6),inset_0_1px_0_rgba(255,255,255,0.2)]"
        : "rounded-[14px] border border-[#e2e8f0] bg-white text-[#010318] shadow-[0px_5px_14px_0px_rgba(1,3,24,0.13)]";

    return (
      <SelectPrimitive.Portal container={portalContainer ?? undefined}>
        <SelectPrimitive.Content
          ref={ref}
          position={position}
          sideOffset={sideOffset}
          collisionPadding={collisionPadding}
          align={align}
          className={cn(
            "relative z-[60] max-h-[min(280px,var(--radix-select-content-available-height))] min-w-[var(--radix-select-trigger-width)] max-w-[min(92vw,420px)] overflow-hidden p-[6px]",
            "origin-(--radix-select-content-transform-origin) data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:duration-150 data-[state=open]:ease-out data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:duration-100 data-[state=closed]:ease-in data-[state=closed]:fill-mode-forwards data-[side=bottom]:slide-in-from-top-1 data-[side=bottom]:slide-out-to-top-1 data-[side=top]:slide-in-from-bottom-1 data-[side=top]:slide-out-to-bottom-1 motion-reduce:animate-none",
            surfaceClasses,
            className
          )}
          {...props}
        >
          <SelectPrimitive.Viewport className="max-h-[268px] w-full overflow-y-auto">
            {children}
          </SelectPrimitive.Viewport>
        </SelectPrimitive.Content>
      </SelectPrimitive.Portal>
    );
  }
);
SelectContent.displayName = SelectPrimitive.Content.displayName;

const SelectLabel = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Label>
>(({ className, ...props }, ref) => {
  const { tone } = React.useContext(SelectDesignContext);
  return (
    <SelectPrimitive.Label
      ref={ref}
      className={cn(
        "px-[10px] py-1.5 text-[11px] font-semibold tracking-wider uppercase",
        tone === "dark" ? "text-white/55" : "text-[#595959]",
        className
      )}
      {...props}
    />
  );
});
SelectLabel.displayName = SelectPrimitive.Label.displayName;

const SelectItem = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Item>
>(({ className, children, ...props }, ref) => {
  const { tone, size } = React.useContext(SelectDesignContext);

  const itemToneClasses =
    tone === "dark"
      ? "rounded-[10px] text-slate-100/90 data-[highlighted]:bg-white/12 data-[highlighted]:text-white data-[state=checked]:bg-primary-blue/35 data-[state=checked]:font-semibold data-[state=checked]:text-white data-[state=checked]:shadow-[inset_0_0_0_1px_rgba(96,165,250,0.35)] data-[state=checked]:data-[highlighted]:bg-primary-blue/45"
      : "rounded-[8px] text-[#010318] data-[highlighted]:bg-[#f8fafc] data-[highlighted]:text-[#010318] data-[state=checked]:bg-[#e7e9fe] data-[state=checked]:font-semibold data-[state=checked]:text-[#071079] data-[state=checked]:data-[highlighted]:bg-[#dfe3fd]";

  const checkSize = size === "xs" ? 15 : size === "sm" ? 17 : 20;

  return (
    <SelectPrimitive.Item
      ref={ref}
      className={cn(
        "relative flex w-full cursor-pointer select-none items-center justify-between gap-2 font-normal outline-none transition-colors data-[disabled]:pointer-events-none data-[disabled]:opacity-45",
        ITEM_SIZE_CLASSES[size],
        itemToneClasses,
        className
      )}
      {...props}
    >
      <SelectPrimitive.ItemText className="min-w-0 flex-1 truncate">
        {children}
      </SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator className="flex shrink-0 items-center justify-center">
        {/* Exact Figma selected-check asset (node 11:6129) */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/admin/icons/selected-check.svg"
          alt=""
          aria-hidden="true"
          width={checkSize}
          height={checkSize}
          style={{ width: checkSize, height: checkSize }}
          className={cn(
            "block shrink-0 select-none",
            tone === "dark" && "brightness-0 invert"
          )}
        />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
});
SelectItem.displayName = SelectPrimitive.Item.displayName;

const SelectSeparator = React.forwardRef<
  React.ComponentRef<typeof SelectPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof SelectPrimitive.Separator>
>(({ className, ...props }, ref) => {
  const { tone } = React.useContext(SelectDesignContext);
  return (
    <SelectPrimitive.Separator
      ref={ref}
      className={cn(
        "-mx-1 my-1.5 h-px",
        tone === "dark" ? "bg-white/15" : "bg-[#e2e8f0]",
        className
      )}
      {...props}
    />
  );
});
SelectSeparator.displayName = SelectPrimitive.Separator.displayName;

export interface SelectDropdownProps {
  id?: string;
  name?: string;
  label?: string;
  required?: boolean;
  helperText?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  disabled?: boolean;
  tone?: SelectTone;
  size?: SelectSize;
  variant?: SelectVariant;
  ariaLabel?: string;
  className?: string;
  triggerClassName?: string;
  contentClassName?: string;
  align?: "start" | "center" | "end";
}

/**
 * Reusable IEEE SVU SB Dropdown Select component matching Figma node `11:6116`.
 *
 * - Light theme (`tone="light"`): `#f8fafc` + `#0c1dda` active border, `#ffffff`
 *   `14px` popover with `#01031821` elevation, `#e7e9fe` selected highlight,
 *   `#071079` semibold text, and Figma chevron + checkmark SVGs.
 * - Dark theme (`tone="dark"`): matched geometry & animations for public dark pages.
 * - Safely supports `value=""` options and native `<dialog>` modal top-layer portals.
 */
function SelectDropdown({
  id,
  name,
  label,
  required,
  helperText,
  value,
  onValueChange,
  options,
  placeholder = "Select an option",
  disabled = false,
  tone = "light",
  size = "md",
  variant = "default",
  ariaLabel,
  className,
  triggerClassName,
  contentClassName,
  align = "start",
}: SelectDropdownProps) {
  const generatedId = React.useId();
  const triggerId = id ?? generatedId;

  const hasEmptyOption = React.useMemo(
    () => options.some((opt) => opt.value === ""),
    [options]
  );

  const internalValue =
    value === "" && hasEmptyOption ? EMPTY_VALUE_SENTINEL : value;

  const handleChange = (next: string) => {
    onValueChange(next === EMPTY_VALUE_SENTINEL ? "" : next);
  };

  const control = (
    <Select
      value={internalValue}
      onValueChange={handleChange}
      disabled={disabled}
      name={name}
      required={required}
      tone={tone}
      size={size}
      variant={variant}
    >
      <SelectTrigger
        id={triggerId}
        aria-label={ariaLabel}
        className={triggerClassName}
      >
        <SelectValue placeholder={placeholder} />
      </SelectTrigger>
      <SelectContent align={align} className={contentClassName}>
        {options.map((opt) => {
          const itemValue =
            opt.value === "" ? EMPTY_VALUE_SENTINEL : opt.value;
          return (
            <SelectItem
              key={itemValue}
              value={itemValue}
              disabled={opt.disabled}
            >
              {opt.label}
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );

  if (!label && !helperText) {
    return className ? <div className={className}>{control}</div> : control;
  }

  return (
    <div className={cn("flex flex-col gap-[6px]", className)}>
      {label && (
        <label
          htmlFor={triggerId}
          className={cn(
            "text-[14px] font-semibold leading-[20px]",
            tone === "dark" ? "text-white" : "text-[#010318]"
          )}
        >
          {label}
          {required && <span className="ml-0.5">*</span>}
        </label>
      )}
      {control}
      {helperText && (
        <p
          className={cn(
            "text-[11px] font-medium",
            tone === "dark" ? "text-white/60" : "text-[#595959]"
          )}
        >
          {helperText}
        </p>
      )}
    </div>
  );
}

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
  SelectDropdown,
};

