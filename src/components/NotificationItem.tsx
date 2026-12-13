"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { markRead } from "@/actions/notifications";

interface Props {
  id: string;
  title: string;
  body: string | null;
  when: string;
  unread: boolean;
}

/** One notification. Opening it marks it read and goes to the page it points to. */
export function NotificationItem({ id, title, body, when, unread }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();

  function open() {
    startTransition(async () => {
      const { href } = await markRead(id);
      router.push(href);
      router.refresh();
    });
  }

  return (
    <li>
      <button type="button" className={`notice-row${unread ? " is-unread" : ""}`} onClick={open} disabled={pending}>
        <span>
          <strong>{title}</strong>
          {body ? <span className="notice-body">{body}</span> : null}
        </span>
        <span className="muted notice-when">{when}</span>
      </button>
    </li>
  );
}
