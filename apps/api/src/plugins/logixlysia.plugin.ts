import { logixlysia } from "logixlysia"
import { geoEnricher, traceparentEnricher } from "logixlysia/enrichers"

export const logging = logixlysia({
  config: {
    showStartupMessage: true,
    startupMessageFormat: "simple",
    enrichers: [traceparentEnricher(), geoEnricher()],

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
