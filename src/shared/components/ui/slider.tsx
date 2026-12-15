import * as React from "react"

import { cn } from "@/shared/utils/cn"
import { FOCUS_RING } from "@/shared/components/ui/focusRing"

/** 原生范围滑块：统一 token 强调色与焦点环单源，样式细节由消费方 className 覆盖。 */
const Slider = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, ...props }, ref) => (
    <input
      ref={ref}
      type="range"
      className={cn("h-2 w-full cursor-pointer accent-[var(--brass)] max-md:h-11 max-md:py-[18px] max-md:bg-clip-content", FOCUS_RING, className)}
      {...props}
    />
  )
)
Slider.displayName = "Slider"

export { Slider }
