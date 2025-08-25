export interface ConfluenceSpace {
    id: string;
    key: string;
    name: string;
    type: string;
    status: string;
    _links: {
        webui: string;
        self: string;
    };
    description?: {
        plain: {
            value: string;
        };
    };
    homepage?: ConfluencePage;
}
export interface ConfluencePage {
    id: string;
    type: string;
    status: string;
    title: string;
    space?: ConfluenceSpace;
    body?: {
        storage?: {
            value: string;
            representation: string;
        };
        view?: {
            value: string;
            representation: string;
        };
    };
    version?: {
        by: {
            type: string;
            displayName: string;
            userKey: string;
            username?: string;
        };
        when: string;
        number: number;
        message?: string;
    };
    ancestors?: ConfluencePage[];
    descendants?: ConfluencePage[];
    _links: {
        webui: string;
        self: string;
        base?: string;
        context?: string;
    };
    _expandable?: {
        [key: string]: string;
    };
}
export interface ConfluenceSearchResult {
    results: ConfluencePage[];
    start: number;
    limit: number;
    size: number;
    totalSize: number;
    _links: {
        base: string;
        context: string;
        self: string;
    };
}
export interface ConfluenceUser {
    type: string;
    username?: string;
    userKey: string;
    displayName: string;
    profilePicture?: {
        path: string;
        width: number;
        height: number;
        isDefault: boolean;
    };
    _links?: {
        self: string;
    };
}
export interface ConfluenceVersion {
    by: ConfluenceUser;
    when: string;
    number: number;
    message?: string;
    minorEdit: boolean;
    content: {
        id: string;
        type: string;
        title: string;
    };
}
