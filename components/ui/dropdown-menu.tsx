"use client";

import * as React from "react";
import { DropdownMenu as DropdownMenuPrimitive } from "radix-ui";
import { cn } from "@/lib/utils";

type DropdownTone = "light" | "dark";

const DropdownMenuToneContext = React.createContext<DropdownTone>("dark");

interface DropdownMenuProps
  extends React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Root> {
  tone?: DropdownTone;
}

function DropdownMenu({
  tone = "dark",
  modal = false,
  ...props
}: DropdownMenuProps) {
  return (
    <DropdownMenuToneContext.Provider value={tone}>
      <DropdownMenuPrimitive.Root modal={modal} {...props} />
    </DropdownMenuToneContext.Provider>
  );
}

const DropdownMenuTrigger = DropdownMenuPrimitive.Trigger;
const DropdownMenuGroup = DropdownMenuPrimitive.Group;
const DropdownMenuPortal = DropdownMenuPrimitive.Portal;
const DropdownMenuSub = DropdownMenuPrimitive.Sub;
const DropdownMenuRadioGroup = DropdownMenuPrimitive.RadioGroup;

const DARK_GLASS_SURFACE =
  "rounded-2xl border border-white/25 bg-[#060f28]/65 bg-gradient-to-b from-white/[0.09] via-white/[0.04] to-white/[0.02] text-white backdrop-blur-xl backdrop-saturate-150 shadow-[0_20px_50px_rgba(2,4,10,0.6),inset_0_1px_0_rgba(255,255,255,0.2)]";

const LIGHT_FIGMA_SURFACE =
  "rounded-[14px] border border-[#e2e8f0] bg-white text-[#010318] shadow-[0px_5px_14px_0px_rgba(1,3,24,0.13)]";

const POPOVER_MOTION_CLASSES =
  "origin-(--radix-dropdown-menu-content-transform-origin) data-[state=open]:animate-in data-[state=open]:fade-in-0 data-[state=open]:zoom-in-95 data-[state=open]:duration-150 data-[state=open]:ease-out data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[state=closed]:duration-100 data-[state=closed]:ease-in data-[state=closed]:fill-mode-forwards data-[side=bottom]:slide-in-from-top-1 data-[side=bottom]:slide-out-to-top-1 data-[side=top]:slide-in-from-bottom-1 data-[side=top]:slide-out-to-bottom-1 data-[side=left]:slide-in-from-right-1 data-[side=left]:slide-out-to-right-1 data-[side=right]:slide-in-from-left-1 data-[side=right]:slide-out-to-left-1 motion-reduce:animate-none";

const DropdownMenuSubTrigger = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.SubTrigger>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubTrigger> & {
    inset?: boolean;
  }
>(({ className, inset, children, ...props }, ref) => {
  const tone = React.useContext(DropdownMenuToneContext);
  return (
    <DropdownMenuPrimitive.SubTrigger
      ref={ref}
      className={cn(
        "flex cursor-pointer select-none items-center gap-2 px-[10px] py-2 text-[14px] leading-[20px] outline-none transition-colors [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
        tone === "light"
          ? "rounded-[8px] text-[#010318] focus:bg-[#e7e9fe] focus:text-[#071079] data-[state=open]:bg-[#e7e9fe] data-[state=open]:text-[#071079]"
          : "rounded-[10px] text-slate-100/90 focus:bg-white/12 focus:text-white data-[state=open]:bg-white/12 data-[state=open]:text-white",
        inset && "pl-8",
        className
      )}
      {...props}
    >
      {children}
    </DropdownMenuPrimitive.SubTrigger>
  );
});
DropdownMenuSubTrigger.displayName =
  DropdownMenuPrimitive.SubTrigger.displayName;

const DropdownMenuSubContent = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.SubContent>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.SubContent>
>(({ className, ...props }, ref) => {
  const tone = React.useContext(DropdownMenuToneContext);
  return (
    <DropdownMenuPrimitive.SubContent
      ref={ref}
      className={cn(
        "z-[60] min-w-44 overflow-hidden p-[6px]",
        POPOVER_MOTION_CLASSES,
        tone === "light" ? LIGHT_FIGMA_SURFACE : DARK_GLASS_SURFACE,
        className
      )}
      {...props}
    />
  );
});
DropdownMenuSubContent.displayName =
  DropdownMenuPrimitive.SubContent.displayName;

const DropdownMenuContent = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Content>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Content>
>(({ className, sideOffset = 8, collisionPadding = 8, ...props }, ref) => {
  const tone = React.useContext(DropdownMenuToneContext);
  return (
    <DropdownMenuPrimitive.Portal>
      <DropdownMenuPrimitive.Content
        ref={ref}
        sideOffset={sideOffset}
        collisionPadding={collisionPadding}
        className={cn(
          "z-[60] min-w-44 overflow-hidden p-[6px]",
          POPOVER_MOTION_CLASSES,
          tone === "light" ? LIGHT_FIGMA_SURFACE : DARK_GLASS_SURFACE,
          className
        )}
        {...props}
      />
    </DropdownMenuPrimitive.Portal>
  );
});
DropdownMenuContent.displayName = DropdownMenuPrimitive.Content.displayName;

const DropdownMenuItem = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Item>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Item> & {
    inset?: boolean;
    destructive?: boolean;
  }
>(({ className, inset, destructive = false, ...props }, ref) => {
  const tone = React.useContext(DropdownMenuToneContext);
  return (
    <DropdownMenuPrimitive.Item
      ref={ref}
      className={cn(
        "relative flex min-h-[38px] cursor-pointer select-none items-center gap-2.5 px-[10px] py-2 text-[14px] leading-[20px] font-normal outline-none transition-colors data-disabled:pointer-events-none data-disabled:opacity-45 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
        tone === "light" ? "rounded-[8px]" : "rounded-[10px]",
        destructive
          ? tone === "light"
            ? "text-[#991b1b] focus:bg-[#fef2f2] focus:text-[#991b1b]"
            : "text-red-300 focus:bg-red-500/20 focus:text-red-100"
          : tone === "light"
            ? "text-[#010318] focus:bg-[#e7e9fe] focus:font-semibold focus:text-[#071079]"
            : "text-slate-100/90 focus:bg-white/12 focus:text-white",
        inset && "pl-8",
        className
      )}
      {...props}
    />
  );
});
DropdownMenuItem.displayName = DropdownMenuPrimitive.Item.displayName;

const DropdownMenuLabel = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Label>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Label> & {
    inset?: boolean;
  }
>(({ className, inset, ...props }, ref) => {
  const tone = React.useContext(DropdownMenuToneContext);
  return (
    <DropdownMenuPrimitive.Label
      ref={ref}
      className={cn(
        "px-[10px] py-1.5 text-[11px] font-semibold tracking-wider uppercase",
        tone === "light" ? "text-[#595959]" : "text-slate-300/70",
        inset && "pl-8",
        className
      )}
      {...props}
    />
  );
});
DropdownMenuLabel.displayName = DropdownMenuPrimitive.Label.displayName;

const DropdownMenuSeparator = React.forwardRef<
  React.ComponentRef<typeof DropdownMenuPrimitive.Separator>,
  React.ComponentPropsWithoutRef<typeof DropdownMenuPrimitive.Separator>
>(({ className, ...props }, ref) => {
  const tone = React.useContext(DropdownMenuToneContext);
  return (
    <DropdownMenuPrimitive.Separator
      ref={ref}
      className={cn(
        "-mx-1 my-1.5 h-px",
        tone === "light" ? "bg-[#e2e8f0]" : "bg-white/15",
        className
      )}
      {...props}
    />
  );
});
DropdownMenuSeparator.displayName = DropdownMenuPrimitive.Separator.displayName;

export {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuGroup,
  DropdownMenuPortal,
  DropdownMenuSub,
  DropdownMenuSubContent,
  DropdownMenuSubTrigger,
  DropdownMenuRadioGroup,
};
