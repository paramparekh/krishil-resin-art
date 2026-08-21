import { useCallback, useState } from "react";
import { clampElement, createInitialDesign } from "./designEngine";
import type { DesignElement, DesignState, ProductType } from "./types";

interface HistoryState {
  past: DesignState[];
  present: DesignState;
  future: DesignState[];
}

const clone = (state: DesignState): DesignState => ({
  ...state,
  elements: state.elements.map((item) => ({ ...item })),
});

export function useDesignHistory(productType: ProductType) {
  const [history, setHistory] = useState<HistoryState>(() => ({
    past: [],
    present: createInitialDesign(productType),
    future: [],
  }));

  const commit = useCallback((next: DesignState | ((current: DesignState) => DesignState)) => {
    setHistory((current) => {
      const resolved = typeof next === "function" ? next(clone(current.present)) : next;
      return { past: [...current.past, clone(current.present)].slice(-30), present: clone(resolved), future: [] };
    });
  }, []);

  const changeProduct = useCallback((type: ProductType) => {
    setHistory({ past: [], present: createInitialDesign(type), future: [] });
  }, []);

  const setTemplate = useCallback((templateId: string) => {
    commit((state) => createInitialDesign(state.productType, templateId));
  }, [commit]);

  const updateElement = useCallback((id: string, patch: Partial<DesignElement>) => {
    commit((state) => ({
      ...state,
      elements: state.elements.map((element) =>
        element.id === id && !element.locked ? clampElement({ ...element, ...patch }, state) : element,
      ),
      selectedElementId: id,
    }));
  }, [commit]);

  const undo = useCallback(() => setHistory((current) => {
    const previous = current.past.at(-1);
    if (!previous) return current;
    return {
      past: current.past.slice(0, -1),
      present: clone(previous),
      future: [clone(current.present), ...current.future].slice(0, 30),
    };
  }), []);

  const redo = useCallback(() => setHistory((current) => {
    const next = current.future[0];
    if (!next) return current;
    return {
      past: [...current.past, clone(current.present)].slice(-30),
      present: clone(next),
      future: current.future.slice(1),
    };
  }), []);

  const reset = useCallback(() => {
    commit((state) => createInitialDesign(state.productType, state.templateId));
  }, [commit]);

  return {
    state: history.present,
    commit,
    changeProduct,
    setTemplate,
    updateElement,
    undo,
    redo,
    reset,
    canUndo: history.past.length > 0,
    canRedo: history.future.length > 0,
  };
}

