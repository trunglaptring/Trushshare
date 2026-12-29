import type { AuthChangeEvent } from "@supabase/supabase-js";
import type {
  ActionResult,
  MarketplaceSnapshot,
} from "@/lib/data/marketplace-repository";
import type { MarketplaceState } from "@/lib/data/marketplace-types";
import type { ParticipantRole } from "@/lib/supabase/enums";

interface SessionSubscription {
  unsubscribe: () => void;
  notify: () => void;
}

interface StoreOptions {
  configured: boolean;
  load: () => Promise<{ configured: boolean; state: MarketplaceState | null }>;
  persistRole: (role: ParticipantRole) => Promise<void>;
  listen: (
    onChange: (event: AuthChangeEvent, userId: string) => void,
    onSessionChange: () => void,
  ) => SessionSubscription;
}

const EMPTY_STATE: MarketplaceSnapshot = {
  status: "loading",
  account: {
    activeRole: "worker",
    id: "",
    fullName: "Khách",
    displayName: "Khách",
    privatePhone: "",
    privateEmail: "",
  },
  workerProfiles: [],
  businesses: [],
  channels: [],
  jobs: [],
  applications: [],
  transactions: [],
  feedbacks: [],
};

const UNCONFIGURED: MarketplaceSnapshot = { ...EMPTY_STATE, status: "unconfigured" };

/** One in-memory snapshot per browser session. The server always renders a guest. */
export class MarketplaceStore {
  private readonly options: StoreOptions;
  private snapshot: MarketplaceSnapshot;
  private listeners = new Set<() => void>();
  private subscription?: SessionSubscription;
  private session = 0;
  private pending?: Promise<void>;
  private invalidated = false;
  private roleChoice?: ParticipantRole;

  constructor(options: StoreOptions) {
    this.options = options;
    this.snapshot = this.getServerSnapshot();
  }

  getState() {
    return this.snapshot;
  }

  getServerSnapshot() {
    return this.options.configured ? EMPTY_STATE : UNCONFIGURED;
  }

  private publish(next: MarketplaceSnapshot) {
    if (next === this.snapshot) return;
    this.snapshot = next;
    this.listeners.forEach((listener) => listener());
  }

  subscribe(onChange: () => void) {
    this.listeners.add(onChange);
    if (this.listeners.size === 1 && this.options.configured) {
      void this.refresh();
      this.subscription = this.options.listen((event, userId) => {
        if (event === "INITIAL_SESSION") return;
        // Supabase also fires SIGNED_IN when an existing tab regains focus.
        if (event === "SIGNED_OUT" || userId !== this.snapshot.account.id) {
          void this.reloadSession();
        } else if (event === "USER_UPDATED" || this.snapshot.status === "error") {
          void this.refresh();
        }
      }, () => void this.reloadSession());
    }
    return () => {
      this.listeners.delete(onChange);
      if (this.listeners.size === 0) {
        this.subscription?.unsubscribe();
        this.subscription = undefined;
      }
    };
  }

  resetSession() {
    // A server action changes cookies without an auth event in other tabs.
    this.subscription?.notify();
    return this.reloadSession();
  }

  private reloadSession() {
    // Clear private data before waiting for the first request with the new cookies.
    this.session++;
    this.pending = undefined;
    this.roleChoice = undefined;
    this.publish(this.getServerSnapshot());
    return this.refresh();
  }

  refresh(): Promise<void> {
    if (!this.options.configured) return Promise.resolve();
    if (this.pending) return this.pending;
    if (this.snapshot.status === "error") {
      this.publish({ ...this.snapshot, status: "loading" });
    }
    this.pending = this.read(this.session);
    return this.pending;
  }

  private async read(session: number): Promise<void> {
    // A write during a read needs one fresh pass, even when several writes finish.
    while (session === this.session) {
      this.invalidated = false;
      const result = await this.options.load().catch(() => null);
      if (session !== this.session) return;
      if (this.invalidated) continue;

      this.pending = undefined;
      if (result && !result.configured) {
        this.publish(UNCONFIGURED);
      } else if (!result?.state) {
        this.publish({ ...this.snapshot, status: "error" });
      } else {
        const state = result.state;
        if (state.account.id !== this.snapshot.account.id) this.roleChoice = undefined;
        this.publish({
          ...state,
          status: "ready",
          account: {
            ...state.account,
            activeRole: this.roleChoice ?? state.account.activeRole,
          },
        });
      }
      return;
    }
  }

  switchRole(role: ParticipantRole): ActionResult {
    if (role !== this.snapshot.account.activeRole) {
      const session = this.session;
      this.roleChoice = role;
      this.publish({
        ...this.snapshot,
        account: { ...this.snapshot.account, activeRole: role },
      });
      void this.options.persistRole(role).catch(() => {
        if (session === this.session && this.roleChoice === role) {
          this.roleChoice = undefined;
          void this.refresh();
        }
      });
    }
    return { ok: true, message: "Đã chuyển vai trò làm việc." };
  }

  protected async mutate(action: () => Promise<ActionResult>): Promise<ActionResult> {
    const session = this.session;
    let result: ActionResult;
    try {
      result = await action();
    } catch {
      return {
        ok: false,
        message: "Mất kết nối. Hãy tải lại để kiểm tra kết quả trước khi thử lại.",
      };
    }
    if (result.ok && session === this.session) {
      if (this.pending) this.invalidated = true;
      await this.refresh();
    }
    return result;
  }
}
