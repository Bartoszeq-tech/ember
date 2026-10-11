type AuthHeadingProps = {
  title: React.ReactNode;
  description: React.ReactNode;
  icon?: React.ReactNode;
};

export function AuthHeading({ title, description, icon }: AuthHeadingProps) {
  return (
    <div className="space-y-2">
      <h1 className="flex items-center gap-2.5 font-heading text-2xl leading-tight font-bold tracking-wide uppercase">
        <span className="text-primary [&_svg]:size-6">{icon}</span>
        {title}
      </h1>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}
