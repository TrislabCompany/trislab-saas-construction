// The one place to add something from anywhere. The app has nothing to add this way yet, so the top bar and the bottom
// bar show no Add button. The first feature step with a "new" page fills these in (the dashboard prototype's quick-add.tsx
// is the approved design).

/** The actions the signed-in person may do. */
// eslint-disable-next-line react-refresh/only-export-components -- the bars show their button only when there is one
export function useQuickActions(): readonly string[] {
  return [];
}

type QuickAddProps = { open: boolean; onOpenChange: (open: boolean) => void };

export const QuickAdd: (props: QuickAddProps) => null = () => null;
