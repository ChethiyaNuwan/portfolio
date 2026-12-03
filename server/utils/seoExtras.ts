import { latestPosts } from "../lib/blog";
import type { SeoExtras } from "../lib/seo";

/** what the AI files say besides the content: whether the JSON résumé is out, and the latest blog posts */
export async function seoExtras(): Promise<SeoExtras> {
  const { blog } = useStore().getContent();
  return { resume: !!storedResume(), posts: await latestPosts(blog.medium, blog.count) };
}
