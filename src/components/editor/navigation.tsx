import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  ChevronDown,
  FilePlus2,
  FolderOpen,
  Languages,
  Save,
} from "lucide-react";
import { t, useLanguagePreference, setLocale } from "@/i18n";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
} from "@/components/ui/dropdown-menu";

export function InspectorSection({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="inspector-section">
      <CollapsibleTrigger asChild>
        <Button
          variant="ghost"
          className="group w-full justify-between whitespace-normal px-[18px] py-4 text-xs"
        >
          {title}
          <ChevronDown
            size={14}
            className="transition-transform group-data-[state=open]:rotate-180"
          />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent className="px-[18px] pb-[18px]">
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

export function FileMenu({
  onNew,
  onOpen,
  onSave,
}: {
  onNew: () => void;
  onOpen: () => void;
  onSave: () => void;
}) {
  const [open, setOpen] = useState(false);
  const focusLastCommand = useRef(false);
  const saveItem = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open || !focusLastCommand.current) return;
    const frame = requestAnimationFrame(() => {
      focusLastCommand.current = false;
      saveItem.current?.focus();
    });
    return () => cancelAnimationFrame(frame);
  }, [open]);
  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="gap-1 px-2"
          onKeyDown={(event) => {
            if (event.key === "ArrowUp" && !open) {
              event.preventDefault();
              focusLastCommand.current = true;
              setOpen(true);
            }
          }}
        >
          {t("File")} <ChevronDown size={13} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="end"
        sideOffset={6}
        collisionPadding={8}
        className="w-56"
      >
        <DropdownMenuItem onSelect={onNew}>
          <FilePlus2 />
          {t("New project")}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onOpen}>
          <FolderOpen />
          {t("Open project")}
        </DropdownMenuItem>
        <DropdownMenuItem ref={saveItem} onSelect={onSave}>
          <Save />
          {t("Save project")}
        </DropdownMenuItem>
        <p className="px-2 pb-1 text-xs text-muted-foreground">
          {t("Save a portable copy to your device.")}
        </p>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function LanguageMenu() {
  const preference = useLanguagePreference();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="language-trigger"
          aria-label={t("Language")}
          title={t("Language")}
        >
          <Languages size={17} />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={6} collisionPadding={8}>
        <DropdownMenuRadioGroup
          aria-label={t("Language")}
          value={preference}
          onValueChange={(value) => {
            if (value === "auto" || value === "en" || value === "zh-CN")
              setLocale(value);
          }}
        >
          <DropdownMenuRadioItem value="auto">
            {t("Follow browser language")}
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="en" lang="en">
            English
          </DropdownMenuRadioItem>
          <DropdownMenuRadioItem value="zh-CN" lang="zh-CN">
            简体中文
          </DropdownMenuRadioItem>
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
