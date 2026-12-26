import { formatRelative } from "@/lib/format";
import { fullFormat, type ActivityEvent } from "../format";
import { actionIcons } from "../icons";
import { actionPhrases, describeCardPart } from "../labels";
import { ChangeLine } from "./activity-event";

// One thing that happened to a card, for the timeline in its window. Kept quiet, so comments stand out between them
export function CardActivityEntry({ event }: { event: ActivityEvent }) {
  const name = event.actor.name ?? (event.actor.type === "system" ? "System" : "Someone");
  const part = describeCardPart(event.meta.part);
  const Icon = actionIcons[event.action]?.icon;
  const at = new Date(event.at);
  return (
    <li className="flex gap-2.5 text-xs leading-5 text-muted-foreground">
      <span aria-hidden className="flex h-5 w-7 shrink-0 items-center justify-center">
        {Icon && <Icon className="size-3.5" />}
      </span>
      <div className="min-w-0 flex-1 wrap-anywhere">
        <p>
          <span className="font-medium text-foreground">{name}</span> {actionPhrases[event.action] ?? event.action}
          {part && ` · ${part}`}
          <span aria-hidden> · </span>
          <time dateTime={event.at} title={fullFormat.format(at)} className="whitespace-nowrap">
            {formatRelative(at)}
          </time>
        </p>
        {event.changes.length > 0 && (
          <ul>
            {event.changes.map((change) => (
              <ChangeLine key={change.field} change={change} />
            ))}
          </ul>
        )}
      </div>
    </li>
  );
}
