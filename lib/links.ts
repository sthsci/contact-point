/** Links identify a resource, never authorise access to it. */
export function recordPath(id: string) {
  return `/?record=${encodeURIComponent(id)}`;
}
export function monthPath(id: string) {
  return `/?month=${encodeURIComponent(id)}`;
}
export function signInPath(path: string, search: string) {
  const target =
    path.startsWith("/") && !path.startsWith("//") ? path + search : "/";
  return `/signin-with-chatgpt?return_to=${encodeURIComponent(target)}`;
}

export function absencePath(id: string) {
  return `/?absence=${encodeURIComponent(id)}`;
}
