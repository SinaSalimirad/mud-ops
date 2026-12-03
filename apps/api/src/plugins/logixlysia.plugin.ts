import { logixlysia } from "logixlysia"

export const logging = logixlysia({
  config: {
    showStartupMessage: true,
    startupMessageFormat: 'simple',

    logFilePath: "./logs/production.log",
    logRotation: {
      maxSize: "100m",
      interval: "1d",
      maxFiles: "30d",
      compress: true,
    },
    requestId: true,
  },
})
