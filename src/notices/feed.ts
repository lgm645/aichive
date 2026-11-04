import { requireAccount, type AccountClient } from "../auth/account";
import { type PersonalNoticePage } from "./public";
import { boolean, feedArgs, feedDTO, noticeRPC, row, type FeedInput } from "./read";
import { payload } from "./validation";

export async function myFeed(client: AccountClient, input: FeedInput = {}): Promise<PersonalNoticePage> {
  await requireAccount(client);
  payload(input, ["source", "category", "q", "page", "limit"]);
  const data = await noticeRPC(client, "list_my_notice_feed", feedArgs(input));
  return { ...feedDTO(data), has_subscriptions: boolean(row(data).has_subscriptions) };
}
