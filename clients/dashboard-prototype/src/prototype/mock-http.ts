// The small parts every mocked route is made of: the answer shapes and the type of a route, from framework-ui-prototype.

export { idAt, json, noContent, paged, problem, type Handler, type Route } from "@trislabcompany/framework-ui-prototype";

/** The language on screen, so the texts a server would send arrive in it. */
export const sl = () => document.documentElement.lang.toLowerCase().startsWith("sl");
