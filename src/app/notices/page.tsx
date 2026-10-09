import { FeedView } from "./feed-view";
import type { Search } from "./shared";
export default function MyNotices({ searchParams }: { searchParams: Search }) { return <FeedView searchParams={searchParams} personal />; }
