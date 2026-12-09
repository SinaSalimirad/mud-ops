import { logixlysia } from "logixlysia"

export const logging = logixlysia({
  config: {
    showStartupMessage: true,
    startupMessageFormat: "simple",

    /**
     * todo: create a custom logger for the project
     * customLogFormat: "{now}"
     */

    logFilter: {
      level:
        process.env.NODE_ENV === "production"
          ? ["ERROR", "WARNING"]
          : ["DEBUG", "INFO", "WARNING", "ERROR"],
    },

    // File logging
    fileFormat: "json",
    logFilePath: "./logs/app.log",
    logRotation: {
      maxSize: "10m", // Rotate when file reaches 10MB
      interval: "1d", // Rotate when the live file is a day old
      maxFiles: "7d", // Keep logs for 7 days
      compress: true, // Compress (gzip) rotated logs
    },
  },
})
