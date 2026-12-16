import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { BubbleState } from '../shared/types';

interface BubbleStore {
  bubbleState: BubbleState;
  setBubbleState: (state: BubbleState) => void;
  isExpanded: boolean;
  setIsExpanded: (expanded: boolean) => void;
  isDragging: boolean;
  setIsDragging: (dragging: boolean) => void;
  position: { x: number; y: number };
  setPosition: (position: { x: number; y: number }) => void;
}

export const useBubbleStore = create<BubbleStore>()(
  persist(
    (set) => ({
      bubbleState: 'idle',
      setBubbleState: (state) => set({ bubbleState: state }),
      isExpanded: false,
      setIsExpanded: (expanded) => set({ isExpanded: expanded }),
      isDragging: false,
      setIsDragging: (dragging) => set({ isDragging: dragging }),
      position: { x: 100, y: 100 },
      setPosition: (position) => set({ position }),
    }),
    {
      name: 'bubble-store',
      partialize: (state) => ({
        position: state.position,
      }),
    }
  )
);