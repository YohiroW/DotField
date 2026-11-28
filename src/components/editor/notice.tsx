import { Check, CircleAlert } from "lucide-react";
import { type ReactNode } from "react";
import { t, type Message } from "@/i18n";
import { Alert } from "@/components/ui/alert";

export type Notice = Message & { kind: "success" | "error" };

export function EditorNotice({
  notice,
  className,
  children,
}: {
  notice: Notice;
  className: string;
  children?: ReactNode;
}) {
  const failed = notice.kind === "error";
  const Icon = failed ? CircleAlert : Check;
  return (
    <Alert
      role={failed ? "alert" : "status"}
      className={className}
      data-kind={notice.kind}
    >
      <Icon size={16} aria-hidden="true" />
      <span>{t(notice.key, notice.values)}</span>
      {children}
    </Alert>
  );
}
