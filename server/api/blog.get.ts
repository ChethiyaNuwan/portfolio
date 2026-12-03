import { latestPosts } from "../lib/blog";

// The latest posts for the blog section (set up in the admin, under Blog). Empty when there is no feed.
export default defineEventHandler(async (event) => {
  const { blog } = useStore().getContent();
  setHeader(event, "Cache-Control", "public, max-age=600");
  return latestPosts(blog.medium, blog.count);
});
