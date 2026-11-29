// The old Work page is now the Projects section of the home page: old links and search results land there.
export default defineEventHandler((event) => sendRedirect(event, "/#work", 301));
