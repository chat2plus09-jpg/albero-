import { create } from 'zustand'
export type Tool = 'pallina' | 'stella' | 'regalo'
export type V3 = [number, number, number]
export type Item = { id: number; tool: Tool; color: string; pos: V3 }
export const vibra = (ms = 15) => { navigator.vibrate?.(ms) }
type S = {
  parts: number; opened: boolean[]; hint: string; tool: Tool; color: string; items: Item[]
  attach: (i: number) => boolean; openBranch: (i: number) => void; say: (hint: string) => void; setTool: (t: Tool) => void; setColor: (c: string) => void
  add: (pos: V3) => void; remove: (id: number) => void; undo: () => void; reset: () => void; finish: () => void
}
export const PIECES = ['base', 'palo 1', 'palo 2', 'palo 3', 'rami 1 (grandi)', 'rami 2', 'rami 3', 'rami 4 (cima)']
let id = 0
export const useStore = create<S>((set, get) => ({
  parts: 0, opened: [false, false, false, false], hint: '', tool: 'pallina', color: '#c8102e', items: [],
  attach: i => {
    const { parts } = get()
    if (i !== parts) { vibra(100); set({ hint: 'Prima serve: ' + PIECES[parts] }); return false }
    vibra(10); set({ parts: parts + 1, hint: '' }); return true
  },
  openBranch: i => { vibra(10); set({ opened: get().opened.map((o, j) => o || i === j), hint: '' }) },
  say: hint => set({ hint }),
  setTool: tool => { vibra(); set({ tool }) },
  setColor: color => { vibra(); set({ color }) },
  add: pos => { const { tool, color, items } = get(); vibra(); set({ items: [...items, { id: ++id, tool, color, pos }] }) },
  remove: i => { vibra(60); set({ items: get().items.filter(x => x.id !== i) }) },
  undo: () => { vibra(); set({ items: get().items.slice(0, -1) }) },
  finish: () => set({ parts: 8, opened: [true, true, true, true], hint: '' }),
  reset: () => set({ parts: 0, opened: [false, false, false, false], hint: '', items: [] }),
}))
