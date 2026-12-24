export type ClipboardOp = "cut" | "copy";

export interface ClipboardItem {
    url: string;
    title: string;
    uid?: string;
}

export class ClipboardStore {
    op = $state<ClipboardOp | null>(null);
    items = $state<ClipboardItem[]>([]);

    pending = $state(false);
    private publish?: (op: ClipboardOp | null, items: ClipboardItem[]) => Promise<void>;

    constructor(
        initial?: { op: ClipboardOp | null; items: ClipboardItem[] },
        publish?: ClipboardStore["publish"]
    ) {
        this.op = initial?.op ?? null;
        this.items = initial?.items ?? [];
        this.publish = publish;
    }

    get isEmpty(): boolean {
        return this.items.length === 0;
    }

    get count(): number {
        return this.items.length;
    }

    get sources(): string[] {
        return this.items.map((it) => it.url);
    }

    cut(items: ClipboardItem[]) {
        return this.mark("cut", items);
    }

    copy(items: ClipboardItem[]) {
        return this.mark("copy", items);
    }

    clear() {
        return this.mark(null, []);
    }

    private async mark(op: ClipboardOp | null, items: ClipboardItem[]) {
        if (this.pending) return;
        const selection = [...items];
        if (this.publish) {
            this.pending = true;
            this.op = null;
            this.items = [];
            try {
                await this.publish(op, selection);
            } finally {
                this.pending = false;
            }
        }
        this.items = selection;
        this.op = op;
    }
}
