import { CircleAlertIcon, LockIcon } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { cn } from "@/lib/utils";
import { getErrorMessage, hasErrorCode } from "@/trpc/errors";

type ErrorAlertProps = {
  title?: string;
  // Either a raw error (e.g. from a tRPC query) or a ready-made message
  error?: unknown;
  message?: string;
  className?: string;
};

export function ErrorAlert({ title, error, message, className }: ErrorAlertProps) {
  const forbidden = hasErrorCode(error, "FORBIDDEN");
  const Icon = forbidden ? LockIcon : CircleAlertIcon;

  return (
    <Alert variant="destructive" className={cn("grid-cols-[auto_1fr] items-center gap-x-3 py-2.5 pl-2.5", className)}>
      <div className="row-span-2 flex size-8 items-center justify-center self-center bg-destructive/15 clip-notch [--notch:0.375rem] [&_svg]:size-4">
        <Icon />
      </div>
      <AlertTitle className="font-heading text-xs font-semibold tracking-wider uppercase">
        {title ?? (forbidden ? "Access denied" : "Something went wrong")}
      </AlertTitle>
      <AlertDescription>
        {forbidden
          ? "You don't have permission to view this. Ask an administrator for access."
          : (message ?? getErrorMessage(error))}
      </AlertDescription>
    </Alert>
  );
}
