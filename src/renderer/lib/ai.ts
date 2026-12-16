export type ChatMsg = { role: 'system' | 'user' | 'assistant'; content: string };

export async function askAI(history: ChatMsg[]): Promise<string> {
  if (!window.electronAPI?.aiChat) return 'AI bridge ledu. App restart cheyyandi.';
  return window.electronAPI.aiChat(history);
}
