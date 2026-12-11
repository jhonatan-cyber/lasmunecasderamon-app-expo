

export function createQueueId(random: () => number = Math.random): string {
    return `${Date.now().toString(36)}-${Math.floor(random() * 0xffffffff).toString(36)}`;
}
