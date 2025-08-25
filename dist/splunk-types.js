// Splunk API type definitions
// Error types
export class SplunkError extends Error {
    statusCode;
    splunkMessage;
    originalError;
    constructor(statusCode, splunkMessage, originalError) {
        super(`Splunk API Error (${statusCode}): ${splunkMessage}`);
        this.statusCode = statusCode;
        this.splunkMessage = splunkMessage;
        this.originalError = originalError;
        this.name = 'SplunkError';
    }
}
export class SplunkSearchTimeoutError extends SplunkError {
    constructor(sid, timeout) {
        super(408, `Search job ${sid} timed out after ${timeout} seconds`);
        this.name = 'SplunkSearchTimeoutError';
    }
}
export class SplunkAuthenticationError extends SplunkError {
    constructor(message) {
        super(401, `Authentication failed: ${message}`);
        this.name = 'SplunkAuthenticationError';
    }
}
//# sourceMappingURL=splunk-types.js.map