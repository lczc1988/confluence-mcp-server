export interface SplunkSearchJob {
    sid: string;
    dispatchState: 'QUEUED' | 'PARSING' | 'RUNNING' | 'PAUSED' | 'FINALIZING' | 'DONE' | 'FAILED';
    eventCount: number;
    resultCount: number;
    scanCount: number;
    isDone: boolean;
    isFailed: boolean;
    isFinalized: boolean;
    isPaused: boolean;
    isPreviewEnabled: boolean;
    isRealTimeSearch: boolean;
    isSaved: boolean;
    isZombie: boolean;
    keywords: string[];
    label: string;
    numPreviews: number;
    priority: number;
    remoteSearch: string;
    reportSearch: string;
    runDuration: number;
    searchProviders: string[];
    statusBuckets: number;
    ttl: number;
}
export interface SplunkSearchResult {
    _time?: string;
    _raw?: string;
    host?: string;
    source?: string;
    sourcetype?: string;
    index?: string;
    [key: string]: any;
}
export interface SplunkIndex {
    name: string;
    totalEventCount: string;
    currentDBSizeMB: string;
    maxDataSize: string;
    maxHotBuckets: string;
    maxWarmDBCount: string;
    homePath: string;
    coldPath: string;
    thawedPath: string;
    disabled: boolean;
    isInternal: boolean;
    datatype: string;
    bucketRebuildMemoryHint: string;
    maxMemMB: string;
    maxMetaEntries: string;
    minRawFileSyncSecs: string;
    quarantineFutureSecs: string;
    quarantinePastSecs: string;
    rawChunkSizeBytes: string;
    repFactor: string;
    rotatePeriodInSecs: string;
    serviceMetaPeriod: string;
    suppressBannerList: string;
    syncMeta: boolean;
    throttleCheckPeriod: string;
    maxConcurrentOptimizes: string;
    maxHotIdleSecs: string;
    maxHotSpanSecs: string;
    maxRunningProcessGroups: string;
    maxRunningProcessGroupsLowPriority: string;
    partialServiceMetaPeriod: string;
    processTrackerServiceInterval: string;
    summary: {
        buckets: {
            hot: {
                count: number;
                sizeBytes: number;
            };
            warm: {
                count: number;
                sizeBytes: number;
            };
            cold: {
                count: number;
                sizeBytes: number;
            };
            frozen: {
                count: number;
                sizeBytes: number;
            };
        };
    };
}
export interface SplunkSavedSearch {
    name: string;
    author: string;
    search: string;
    description: string;
    updated: string;
    qualifiedSearch: string;
    'eai:acl': {
        app: string;
        can_change_perms: boolean;
        can_list: boolean;
        can_share_app: boolean;
        can_share_global: boolean;
        can_share_user: boolean;
        can_write: boolean;
        modifiable: boolean;
        owner: string;
        perms: {
            read: string[];
            write: string[];
        };
        removable: boolean;
        sharing: string;
    };
    disabled: boolean;
    is_scheduled: boolean;
    cron_schedule?: string;
    dispatch: {
        earliest_time: string;
        latest_time: string;
        index_earliest?: string;
        index_latest?: string;
        max_count: number;
        max_time: number;
        reduce_freq: number;
        rt_blocking: boolean;
        rt_indexfilter: boolean;
        rt_maxblocksecs: number;
        rt_queue_size: number;
        spawn_process: boolean;
        time_format: string;
        ttl: string;
    };
    next_scheduled_time?: string;
    alert?: {
        condition: string;
        digest_mode: boolean;
        expires: string;
        severity: number;
        suppress: {
            suppress_fields: string;
            suppress_period: string;
        };
        track: boolean;
    };
    actions?: {
        email?: {
            auth_password: string;
            auth_username: string;
            bcc: string;
            cc: string;
            command: string;
            format: string;
            from: string;
            hostname: string;
            inline: boolean;
            mailserver: string;
            maxresults: number;
            maxtime: string;
            pdfview: string;
            preprocess_results: string;
            reportCIDFontList: string;
            reportIncludeSplunkLogo: boolean;
            reportPaperOrientation: string;
            reportPaperSize: string;
            sendcsv: boolean;
            sendpdf: boolean;
            sendresults: boolean;
            subject: string;
            to: string;
            track_alert: boolean;
            ttl: string;
            use_ssl: boolean;
            use_tls: boolean;
            width_sort_columns: boolean;
        };
    };
}
export interface SplunkApiResponse<T> {
    links: {
        [key: string]: string;
    };
    origin: string;
    updated: string;
    generator: {
        build: string;
        version: string;
    };
    entry: Array<{
        name: string;
        id: string;
        updated: string;
        links: {
            alternate: string;
            list: string;
            edit: string;
            remove?: string;
        };
        author: string;
        acl: {
            app: string;
            can_list: boolean;
            can_write: boolean;
            modifiable: boolean;
            owner: string;
            perms: {
                read: string[];
                write: string[];
            };
            removable: boolean;
            sharing: string;
        };
        content: T;
    }>;
    paging: {
        total: number;
        perPage: number;
        offset: number;
    };
    messages: Array<{
        type: 'INFO' | 'WARN' | 'ERROR';
        text: string;
    }>;
}
export interface SplunkSearchJobResponse {
    sid: string;
    searchProviders?: string[];
}
export interface SplunkConfig {
    baseUrl: string;
    username: string;
    password: string;
    searchIndex?: string;
    defaultTimeRange?: string;
    maxSearchResults?: number;
    searchTimeout?: number;
}
export interface SplunkSearchOptions {
    earliest_time?: string;
    latest_time?: string;
    index?: string;
    max_results?: number;
    timeout?: number;
    output_mode?: 'json' | 'xml' | 'csv';
}
export interface SplunkAlertConfig {
    name: string;
    search: string;
    cron_schedule: string;
    description?: string;
    email_to?: string;
    email_subject?: string;
    email_format?: 'plain' | 'html' | 'csv' | 'pdf';
    alert_condition?: string;
    alert_threshold?: number;
    alert_severity?: 'info' | 'low' | 'medium' | 'high' | 'critical';
    suppress_period?: string;
    suppress_fields?: string[];
    enabled?: boolean;
}
export declare class SplunkError extends Error {
    statusCode: number;
    splunkMessage: string;
    originalError?: any | undefined;
    constructor(statusCode: number, splunkMessage: string, originalError?: any | undefined);
}
export declare class SplunkSearchTimeoutError extends SplunkError {
    constructor(sid: string, timeout: number);
}
export declare class SplunkAuthenticationError extends SplunkError {
    constructor(message: string);
}
export type SplunkLogLevel = 'DEBUG' | 'INFO' | 'WARN' | 'ERROR' | 'FATAL';
export interface SplunkLogEntry {
    timestamp: string;
    level: SplunkLogLevel;
    message: string;
    host: string;
    source: string;
    sourcetype: string;
    index: string;
    [key: string]: any;
}
