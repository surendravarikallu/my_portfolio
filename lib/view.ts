import { useSyncExternalStore } from "react";

const KEY = "simple-view";
const listeners = new Set<() => void>();
let memory = false;

/** Whether the visitor turned the 3D off. Remembered on their device where the browser allows it. */
export function isSimple() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return memory;
  }
}

export function setSimple(value: boolean) {
  memory = value;
  try {
    if (value) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // Private browsing: it lasts until the page closes.
  }
  listeners.forEach((listener) => listener());
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useSimple = () => useSyncExternalStore(subscribe, isSimple, () => false);
