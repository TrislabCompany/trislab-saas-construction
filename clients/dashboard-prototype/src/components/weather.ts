import { Cloud, CloudRain, CloudSnow, Sun, type LucideIcon } from "lucide-react";
import type { Weather } from "@/mocks/construction";

/** The icon of each kind of weather, for the diary's list and its form. */
export const WEATHER: Record<Weather, LucideIcon> = { sunny: Sun, cloudy: Cloud, rain: CloudRain, snow: CloudSnow };
