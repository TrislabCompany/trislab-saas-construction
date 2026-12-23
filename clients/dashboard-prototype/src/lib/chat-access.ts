import type { Conversation } from "@/mocks/chat";
import { ME } from "@/mocks/hrm";
import { currentAccount, groupById } from "@/prototype/access";

/** True when the signed-in person is in the conversation: through a group of theirs, by name, or because they opened it. */
export function isIn(conversation: Conversation): boolean {
  const account = currentAccount();
  return (
    conversation.createdBy === account.id ||
    conversation.groupIds.some((g) => groupById(g)?.memberIds.includes(account.id)) ||
    conversation.members.some((m) => m.id === ME || m.id === account.id || (account.partyId !== null && m.id === account.partyId))
  );
}
