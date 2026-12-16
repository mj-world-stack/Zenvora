export type BubbleState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'working' | 'detecting' | 'suggesting' | 'waiting-approval' | 'paused' | 'error';
export interface BubbleConfig {
    x: number;
    y: number;
    size: number;
    alwaysOnTop: boolean;
    clickThrough: boolean;
    reducedMotion: boolean;
    theme: 'light' | 'dark' | 'system';
    language: string;
    voiceEnabled: boolean;
    proactiveEnabled: boolean;
}
export interface PanelState {
    x: number;
    y: number;
    width: number;
    height: number;
    isVisible: boolean;
}
export interface Message {
    id: string;
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: Date;
    type?: 'text' | 'voice' | 'screen' | 'file' | 'code';
    metadata?: {
        screenContext?: string;
        fileContext?: string;
        voiceDuration?: number;
        model?: string;
        tokens?: number;
    };
}
export interface Conversation {
    id: string;
    title: string;
    messages: Message[];
    createdAt: Date;
    updatedAt: Date;
    model: string;
    isActive: boolean;
}
export interface AIProvider {
    id: string;
    name: string;
    models: AIModel[];
    isConfigured: boolean;
    apiKey?: string;
    baseUrl?: string;
}
export interface AIModel {
    id: string;
    name: string;
    provider: string;
    contextWindow: number;
    supportsVision: boolean;
    supportsVoice: boolean;
    supportsTools: boolean;
    pricing?: {
        input: number;
        output: number;
    };
}
export interface VoiceSettings {
    language: string;
    voice: string;
    speed: number;
    pitch: number;
    volume: number;
    autoPlay: boolean;
    interruptible: boolean;
}
export interface ScreenCaptureOptions {
    displayId?: number;
    region?: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    format?: 'png' | 'jpeg';
    quality?: number;
}
export interface ScreenAnalysisResult {
    text: string;
    elements: UIElement[];
    errors: DetectedError[];
    suggestions: Suggestion[];
    applicationContext?: ApplicationContext;
}
export interface UIElement {
    type: string;
    text: string;
    bounds: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    role?: string;
    isInteractive: boolean;
}
export interface DetectedError {
    type: 'syntax' | 'runtime' | 'logic' | 'ui' | 'spelling' | 'grammar' | 'warning';
    severity: 'low' | 'medium' | 'high' | 'critical';
    message: string;
    location?: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
    suggestion?: string;
    codeSnippet?: string;
}
export interface Suggestion {
    type: 'fix' | 'improvement' | 'next-step' | 'warning' | 'info';
    title: string;
    description: string;
    action?: {
        label: string;
        type: 'click' | 'type' | 'command' | 'navigate' | 'copy';
        payload: unknown;
    };
    confidence: number;
}
export interface ApplicationContext {
    name: string;
    bundleId?: string;
    windowTitle: string;
    url?: string;
    isActive: boolean;
}
export interface Task {
    id: string;
    title: string;
    description: string;
    status: 'pending' | 'planning' | 'awaiting-approval' | 'executing' | 'completed' | 'failed' | 'cancelled';
    steps: TaskStep[];
    createdAt: Date;
    updatedAt: Date;
    result?: TaskResult;
}
export interface TaskStep {
    id: string;
    description: string;
    type: 'observe' | 'analyze' | 'plan' | 'execute' | 'verify' | 'report';
    status: 'pending' | 'running' | 'completed' | 'failed' | 'skipped';
    requiresApproval: boolean;
    approved?: boolean;
    result?: unknown;
    error?: string;
}
export interface TaskResult {
    success: boolean;
    output?: unknown;
    error?: string;
    duration: number;
}
export interface MemoryItem {
    id: string;
    type: 'preference' | 'fact' | 'workflow' | 'project' | 'context';
    key: string;
    value: unknown;
    confidence: number;
    source: 'user' | 'inferred' | 'imported';
    createdAt: Date;
    updatedAt: Date;
    expiresAt?: Date;
    tags: string[];
}
export interface UserSettings {
    id: string;
    language: string;
    theme: 'light' | 'dark' | 'system';
    voice: VoiceSettings;
    bubble: BubbleConfig;
    proactive: {
        enabled: boolean;
        quietMode: boolean;
        frequency: 'low' | 'medium' | 'high';
        excludedApps: string[];
        doNotDisturb: {
            enabled: boolean;
            schedule?: {
                start: string;
                end: string;
            };
        };
    };
    privacy: {
        screenCapture: 'never' | 'on-demand' | 'continuous';
        dataRetention: number;
        analytics: boolean;
        crashReports: boolean;
    };
    ai: {
        defaultProvider: string;
        defaultModel: string;
        temperature: number;
        maxTokens: number;
        systemPrompt: string;
    };
    shortcuts: Record<string, string>;
    notifications: {
        enabled: boolean;
        sound: boolean;
        duration: number;
    };
}
export interface Device {
    id: string;
    name: string;
    platform: 'macos' | 'windows' | 'linux' | 'android' | 'ios' | 'web';
    lastActive: Date;
    isCurrent: boolean;
    capabilities: string[];
    pushToken?: string;
}
export interface SyncState {
    lastSync: Date;
    pendingChanges: number;
    conflicts: SyncConflict[];
    isSyncing: boolean;
}
export interface SyncConflict {
    id: string;
    type: 'conversation' | 'memory' | 'settings' | 'task';
    localVersion: unknown;
    remoteVersion: unknown;
    resolved?: boolean;
    resolution?: 'local' | 'remote' | 'merge';
}
export interface Notification {
    id: string;
    type: 'info' | 'success' | 'warning' | 'error' | 'proactive' | 'task';
    title: string;
    message: string;
    timestamp: Date;
    read: boolean;
    action?: {
        label: string;
        type: string;
        payload: unknown;
    };
    dismissible: boolean;
    duration?: number;
}
export interface ApiResponse<T = unknown> {
    success: boolean;
    data?: T;
    error?: {
        code: string;
        message: string;
        details?: unknown;
    };
    meta?: {
        timestamp: Date;
        requestId: string;
        version: string;
    };
}
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
    meta: ApiResponse['meta'] & {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}
//# sourceMappingURL=types.d.ts.map