"use client";

import { create } from "zustand";
import type { ParsedSpec } from "./types";

interface SpecState {
  spec: ParsedSpec | null;
  selectedTemplate: string;
  setSpec: (s: ParsedSpec | null) => void;
  setSelectedTemplate: (id: string) => void;
  reset: () => void;
}

export const useSpecStore = create<SpecState>((set) => ({
  spec: null,
  selectedTemplate: "standard",
  setSpec: (s) => set({ spec: s }),
  setSelectedTemplate: (id) => set({ selectedTemplate: id }),
  reset: () => set({ spec: null, selectedTemplate: "standard" }),
}));
