export function ProjectFileList({ groups }) {
  if (!groups.length) {
    return (
      <p className="rounded-xl border border-dashed border-border/70 px-4 py-8 text-center text-[12px] text-muted-foreground">
        No files match that search.
      </p>
    );
  }

  return (
    <div className="max-h-[380px] space-y-2 overflow-y-auto pr-1">
      {groups.map((group) => (
        <div
          key={group.name}
          className="rounded-xl border border-border/50 bg-background/40 p-3 transition-colors hover:border-primary/30"
        >
          <p className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <span className="truncate">{group.name}</span>
            <span className="num shrink-0">{group.items.length}</span>
          </p>
          <ul className="mt-1 space-y-0.5">
            {group.items.map((file) => (
              <li key={file.path} className="truncate font-mono text-[11px] text-muted-foreground">
                {file.path}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}