import { motion, useReducedMotion } from "motion/react"

// Match the project's Lucide icons while reflecting the sidebar's open state.
export function PanelLeft({
  animate,
  initial = false,
}: {
  animate: boolean
  initial?: false
}) {
  const reducedMotion = useReducedMotion()

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect width="18" height="18" x="3" y="3" rx="2" />
      <motion.path
        d="M9 3v18"
        initial={initial}
        animate={{ x: animate ? -2 : 0 }}
        transition={
          reducedMotion
            ? { duration: 0 }
            : { type: "spring", stiffness: 500, damping: 40 }
        }
      />
    </svg>
  )
}
