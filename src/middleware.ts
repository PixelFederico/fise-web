import { auth } from "./lib/auth";
import { defineMiddleware } from "astro:middleware";

export const onRequest = defineMiddleware(async (context, next) => {
   const isAuthed = await auth.api.getSession({
      headers: context.request.headers,
   });

   if (isAuthed) {
      context.locals.user = isAuthed.user;
      context.locals.session = isAuthed.session;

      if (context.url.pathname.startsWith("/admin")) {
         if (isAuthed.user.admin) {
            return next();
         } else {
            return context.redirect("/");
         }
      }
   } else {
      if (context.url.pathname == "/" || context.url.pathname == "/admin") {
         return context.redirect("/signin");
      }
   }
   return next();
});
