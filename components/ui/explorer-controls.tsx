'use client';
import {useState, type ReactElement} from 'react';
import {Select, Tooltip} from 'radix-ui';
import {Check, ChevronDown, ChevronUp, SlidersHorizontal} from 'lucide-react';

// Local wrappers using the existing Radix primitives; no second UI provider.
export function CategorySelect({value, onChange, options}: {value: string; onChange: (value: string) => void; options: readonly string[]}) {
  const [keyboard, setKeyboard] = useState(false);
  return <Select.Root value={value} onValueChange={onChange}>
    <Select.Trigger className="category-select" aria-label="Kategori kamera" onPointerDown={() => setKeyboard(false)} onKeyDown={() => setKeyboard(true)}><SlidersHorizontal size={15}/><span>Kategori</span><Select.Value/><Select.Icon><ChevronDown size={15}/></Select.Icon></Select.Trigger>
    <Select.Portal><Select.Content className="explorer-select-content" data-keyboard={keyboard || undefined} position="popper" sideOffset={6} collisionPadding={12}>
      <Select.ScrollUpButton className="select-scroll"><ChevronUp size={16}/></Select.ScrollUpButton>
      <Select.Viewport>{options.map(option => <Select.Item className="explorer-select-item" value={option} key={option}><Select.ItemText>{option}</Select.ItemText><Select.ItemIndicator><Check size={15}/></Select.ItemIndicator></Select.Item>)}</Select.Viewport>
      <Select.ScrollDownButton className="select-scroll"><ChevronDown size={16}/></Select.ScrollDownButton>
    </Select.Content></Select.Portal>
  </Select.Root>;
}
export function ExplorerTip({label, children}: {label: string; children: ReactElement}) {
  const [keyboard, setKeyboard] = useState(false);
  return <Tooltip.Root><Tooltip.Trigger asChild onFocus={() => setKeyboard(true)} onPointerEnter={() => setKeyboard(false)}>{children}</Tooltip.Trigger><Tooltip.Portal><Tooltip.Content className="explorer-tooltip" data-keyboard={keyboard || undefined} sideOffset={7} collisionPadding={12}>{label}<Tooltip.Arrow/></Tooltip.Content></Tooltip.Portal></Tooltip.Root>;
}
export {Tooltip as ExplorerTooltip};
