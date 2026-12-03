import { toast as sonnerToast } from "sonner"

// Keep Sonner's API; only error/warning lifetimes differ from its defaults.
export const toast = Object.assign(
  (...args: Parameters<typeof sonnerToast>) => sonnerToast(...args),
  sonnerToast,
  {
    success: (...[title, options]: Parameters<typeof sonnerToast.success>) =>
      sonnerToast.success(title, { duration: 4000, ...options }),
    info: (...[title, options]: Parameters<typeof sonnerToast.info>) =>
      sonnerToast.info(title, { duration: 4000, ...options }),
    error: (...[title, options]: Parameters<typeof sonnerToast.error>) =>
      sonnerToast.error(title, { duration: Infinity, ...options }),
    warning: (...[title, options]: Parameters<typeof sonnerToast.warning>) =>
      sonnerToast.warning(title, { duration: Infinity, ...options }),
    promise: ((operation, options) =>
      sonnerToast.promise(operation, {
        ...options,
        error: async (error) => {
          const message =
            typeof options?.error === "function"
              ? await options.error(error)
              : options?.error
          if (message && typeof message === "object" && "message" in message)
            return { duration: options?.duration ?? Infinity, ...message }
          return {
            message: message ?? "Unable to complete the operation.",
            duration: options?.duration ?? Infinity,
          }
        },
      })) as typeof sonnerToast.promise,
  },
)

// API domain errors are useful; internal diagnostic details must stay out of toasts.
export function notificationError(
  error: unknown,
  fallback = "Please try again.",
) {
  if (!(error instanceof Error)) return fallback
  const message = error.message.trim()
  if (
    !message ||
    message.length > 240 ||
    /\b(select|insert|update|delete)\b[\s\S]*\b(from|into|where|set)\b|postgres|sqlstate|stack|password|token|secret|https?:\/\/|[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}|\n\s*at\s/i.test(
      message,
    )
  )
    return fallback
  return message
}
