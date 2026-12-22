import type { ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { featureOff, useSettings } from "@/mocks/settings";

/** A page its module's setup turned off shows `off` (the page that says so) instead of itself. Nothing is deleted. */
export function FeatureGate({ off, children }: { off: ReactNode; children: ReactNode }) {
  const state = useSettings();
  const { pathname } = useLocation();
  return featureOff(state, pathname) ? <>{off}</> : <>{children}</>;
}
