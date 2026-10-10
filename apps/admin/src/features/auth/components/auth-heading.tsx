type AuthHeadingProps = {
  title: React.ReactNode;
  description: React.ReactNode;
  icon?: React.ReactNode;
};

export function AuthHeading({ title, description, icon }: AuthHeadingProps) {
  return (
    <div className="space-y-2">
      {icon && (
        <div className="flex size-9 items-center justify-center bg-primary/10 text-primary clip-notch [&_svg]:size-4">
          {icon}
        </div>
      )}
      <h1 className="font-heading text-2xl leading-tight font-bold tracking-wide uppercase">{title}</h1>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
