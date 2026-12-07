import { useEffect, useRef } from "react"

// CSS sticky alone sticks to the horizontal overflow wrapper, which has no
// vertical scroll range. Follow the page scroll while keeping one real header
// in that wrapper, so it remains aligned when the user scrolls horizontally.
export function useSurveyTableHeader() {
  const ref = useRef<HTMLTableElement>(null)
  useEffect(() => {
    const table = ref.current
    const head = table?.tHead
    if (!table || !head) return
    let frame = 0
    function update() {
      frame = 0
      if (!table || !head) return
      const bounds = table.getBoundingClientRect()
      const offset = Math.max(
        0,
        Math.min(-bounds.top, bounds.height - head.offsetHeight),
      )
      head.style.transform = `translateY(${offset}px)`
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(table)
    observer.observe(head)
    window.addEventListener("scroll", schedule, { passive: true })
    window.addEventListener("resize", schedule)
    update()
    return () => {
      cancelAnimationFrame(frame)
      observer.disconnect()
      window.removeEventListener("scroll", schedule)
      window.removeEventListener("resize", schedule)
      head.style.transform = ""
    }
  }, [])
  return ref
}
