import { FeedView } from "../feed-view";
import type { Search } from "../shared";
export const metadata = { title: "전체 공지 · AICHIVE" };
export default function AllNotices({ searchParams }: { searchParams: Search }) { return <FeedView searchParams={searchParams} personal={false} />; }
