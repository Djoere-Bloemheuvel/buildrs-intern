/**
 * Production-Ready Logger
 * 
 * Centralized logging utility that respects environment settings and provides
 * structured logging for development and production environments.
 */

export interface LogEntry {
  level: 'debug' | 'info' | 'warn' | 'error';
  message: string;
  context?: string;
  data?: Record<string, any>;
  timestamp: string;
}

export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

class Logger {
  private minLevel: LogLevel;
  private isDevelopment: boolean;

  constructor() {
    // Universal environment detection
    const isViteDev = typeof import.meta !== 'undefined' && (import.meta as any).env?.DEV;
    const isNodeDev = typeof process !== 'undefined' && process.env?.NODE_ENV === 'development';
    this.isDevelopment = isViteDev || isNodeDev || false;
    
    // In production, only log warnings and errors
    // In development, log everything
    this.minLevel = this.isDevelopment ? 'debug' : 'warn';
  }

  private shouldLog(level: LogLevel): boolean {
    return LOG_LEVELS[level] >= LOG_LEVELS[this.minLevel];
  }

  private formatMessage(entry: LogEntry): string {
    const { level, message, context, data, timestamp } = entry;
    
    if (this.isDevelopment) {
      // Development: Human-readable format
      const contextStr = context ? `[${context}]` : '';
      const dataStr = data ? `\n${JSON.stringify(data, null, 2)}` : '';
      return `${timestamp} ${level.toUpperCase()} ${contextStr} ${message}${dataStr}`;
    } else {
      // Production: Structured JSON logging
      return JSON.stringify(entry);
    }
  }

  private createLogEntry(level: LogLevel, message: string, context?: string, data?: Record<string, any>): LogEntry {
    return {
      level,
      message,
      context,
      data,
      timestamp: new Date().toISOString(),
    };
  }

  private log(level: LogLevel, message: string, context?: string, data?: Record<string, any>): void {
    if (!this.shouldLog(level)) return;

    const entry = this.createLogEntry(level, message, context, data);
    const formatted = this.formatMessage(entry);

    switch (level) {
      case 'debug':
        console.debug(formatted);
        break;
      case 'info':
        console.info(formatted);
        break;
      case 'warn':
        console.warn(formatted);
        break;
      case 'error':
        console.error(formatted);
        break;
    }
  }

  debug(message: string, context?: string, data?: Record<string, any>): void {
    this.log('debug', message, context, data);
  }

  info(message: string, context?: string, data?: Record<string, any>): void {
    this.log('info', message, context, data);
  }

  warn(message: string, context?: string, data?: Record<string, any>): void {
    this.log('warn', message, context, data);
  }

  error(message: string, context?: string, data?: Record<string, any>): void {
    this.log('error', message, context, data);
  }

  // Convenience methods for common patterns
  apiError(message: string, error: Error, context?: string): void {
    this.error(message, context, {
      error: error.message,
      stack: error.stack,
    });
  }

  apiRequest(method: string, url: string, context?: string): void {
    this.debug(`${method} ${url}`, context);
  }

  apiResponse(method: string, url: string, status: number, duration?: number, context?: string): void {
    this.debug(`${method} ${url} - ${status}`, context, { duration });
  }

  componentMount(componentName: string): void {
    this.debug(`Component mounted: ${componentName}`, 'React');
  }

  componentUnmount(componentName: string): void {
    this.debug(`Component unmounted: ${componentName}`, 'React');
  }

  stateUpdate(stateName: string, oldValue: any, newValue: any, context?: string): void {
    if (this.isDevelopment) {
      this.debug(`State update: ${stateName}`, context, { oldValue, newValue });
    }
  }
}

// Export singleton instance
export const logger = new Logger();

// Export convenience functions for cleaner imports
export const { debug, info, warn, error, apiError, apiRequest, apiResponse } = logger;

export default logger;