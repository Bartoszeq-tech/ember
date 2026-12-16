import { UserAvatar } from "@/components/shared/user-avatar";
import { cn } from "@/lib/utils";

type MemberAvatarsProps = {
  members: { id: string; name: string; image: string | null }[];
  total?: number;
  className?: string;
  avatarClassName?: string;
};

// Overlapping avatars with a "+N" counter when there are more members than shown
export function MemberAvatars({ members, total = members.length, className, avatarClassName }: MemberAvatarsProps) {
  const extra = total - members.length;
  return (
    <div className={cn("flex items-center -space-x-1.5", className)}>
      {members.map((member) => (
        <span key={member.id} title={member.name} className="rounded-full ring-2 ring-card">
          <UserAvatar user={member} className={cn("size-7 rounded-full after:rounded-full", avatarClassName)} fallbackClassName="rounded-full text-[0.625rem]" />
        </span>
      ))}
      {extra > 0 && (
        <span className="flex size-7 items-center justify-center rounded-full bg-muted text-[0.625rem] font-medium text-muted-foreground ring-2 ring-card">
          +{extra}
        </span>
      )}
    </div>
  );
}
