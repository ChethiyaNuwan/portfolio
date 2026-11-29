// The old Services page is now the Services section of the home page: old links and search results land there.
export default defineEventHandler((event) => sendRedirect(event, "/#services", 301));
