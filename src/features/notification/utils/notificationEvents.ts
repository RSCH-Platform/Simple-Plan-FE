export const NOTIFICATION_UPDATED_EVENT = "notification:updated";
export const OPEN_NOTIFICATION_DRAWER_EVENT = "notification:open-drawer";

export function notifyNotificationUpdated() {
  window.dispatchEvent(new Event(NOTIFICATION_UPDATED_EVENT));
}

export function openNotificationDrawer() {
  window.dispatchEvent(new Event(OPEN_NOTIFICATION_DRAWER_EVENT));
}
