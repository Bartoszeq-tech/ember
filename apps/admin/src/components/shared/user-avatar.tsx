import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

function getInitials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
}

type UserAvatarProps = {
  user: { name: string; image?: string | null };
  className?: string;
  fallbackClassName?: string;
};

export function UserAvatar({ user, className, fallbackClassName }: UserAvatarProps) {
  return (
    <Avatar className={cn("rounded-2xl after:rounded-2xl", className)}>
      {user.image && <AvatarImage src={user.image} alt={user.name} className="rounded-[inherit]" />}
      <AvatarFallback className={cn("rounded-2xl", fallbackClassName)}>{getInitials(user.name) || "?"}</AvatarFallback>
    </Avatar>
  );
}
