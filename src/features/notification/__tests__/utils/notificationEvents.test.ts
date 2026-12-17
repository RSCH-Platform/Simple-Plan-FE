import { describe, expect, it, vi } from "vitest";
import {
  NOTIFICATION_UPDATED_EVENT,
  OPEN_NOTIFICATION_DRAWER_EVENT,
  notifyNotificationUpdated,
  openNotificationDrawer,
} from "../../utils/notificationEvents";
describe("notification events", () => {
  it("dispatches the update and drawer events to listeners", () => {
    const update = vi.fn();
    const open = vi.fn();
    window.addEventListener(NOTIFICATION_UPDATED_EVENT, update);
    window.addEventListener(OPEN_NOTIFICATION_DRAWER_EVENT, open);
    try {
      notifyNotificationUpdated();
      openNotificationDrawer();
      expect(update).toHaveBeenCalledOnce();
      expect(open).toHaveBeenCalledOnce();
    } finally {
      window.removeEventListener(NOTIFICATION_UPDATED_EVENT, update);
      window.removeEventListener(OPEN_NOTIFICATION_DRAWER_EVENT, open);
    }
    notifyNotificationUpdated();
    expect(update).toHaveBeenCalledOnce();
  });
});
