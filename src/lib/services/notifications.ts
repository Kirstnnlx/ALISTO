import { supabase } from "../supabase";

export type NotificationCategory =
  | "report_status"
  | "expert_assigned"
  | "revisit"
  | "resource"
  | "bulletin";

export type FarmerNotification = {
  id: string;
  user_id: string;
  category: NotificationCategory;
  title: string;
  body: string;
  barangay: string | null;
  report_id: string | null;
  bulletin_id: string | null;
  metadata: Record<string, unknown>;
  read_at: string | null;
  created_at: string;
};

export async function fetchFarmerNotifications(
  userId: string,
  limit = 25,
): Promise<{ data: FarmerNotification[]; error: string | null }> {
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return { data: [], error: error.message };
  }

  return { data: (data ?? []) as FarmerNotification[], error: null };
}

export async function markNotificationRead(
  notificationId: string,
): Promise<{ error: string | null }> {
  const { error } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", notificationId)
    .is("read_at", null);

  return { error: error ? error.message : null };
}

export async function markAllFarmerNotificationsRead(): Promise<{
  error: string | null;
}> {
  const { error } = await supabase.rpc("mark_all_notifications_read");
  return { error: error ? error.message : null };
}

export function subscribeToFarmerNotifications(
  userId: string,
  handlers: {
    onInsert?: (notification: FarmerNotification) => void;
    onUpdate?: (notification: FarmerNotification) => void;
  },
) {
  const channel = supabase
    .channel(`farmer-notifications:${userId}`)
    .on(
      "postgres_changes",
      {
        event: "INSERT",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        handlers.onInsert?.(payload.new as FarmerNotification);
      },
    )
    .on(
      "postgres_changes",
      {
        event: "UPDATE",
        schema: "public",
        table: "notifications",
        filter: `user_id=eq.${userId}`,
      },
      (payload) => {
        handlers.onUpdate?.(payload.new as FarmerNotification);
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}