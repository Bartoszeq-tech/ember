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
};

export function UserAvatar({ user, className }: UserAvatarProps) {
  return (
    <Avatar className={cn("rounded-lg after:rounded-lg", className)}>
      {user.image && <AvatarImage src={user.image} alt={user.name} className="rounded-lg" />}
      <AvatarFallback className="rounded-lg">{getInitials(user.name) || "?"}</AvatarFallback>
    </Avatar>
  );
}
