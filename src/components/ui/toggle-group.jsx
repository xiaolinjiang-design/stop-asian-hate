import { ToggleGroup as ToggleGroupPrimitive } from 'radix-ui'
import { cn } from '@/lib/utils'

export function ToggleGroup({className,...props}) {
  return <ToggleGroupPrimitive.Root data-slot="toggle-group" className={cn('flex flex-wrap gap-2',className)} {...props}/>
}
export function ToggleGroupItem({className,...props}) {
  return <ToggleGroupPrimitive.Item data-slot="toggle-group-item" className={cn('inline-flex min-h-9 items-center justify-center rounded-full border px-3 py-2 text-sm outline-none transition-[background-color,color,border-color] duration-150 motion-reduce:transition-none hover:bg-accent active:bg-[#d7d1c8] focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 data-[state=on]:bg-primary data-[state=on]:text-primary-foreground',className)} {...props}/>
}
