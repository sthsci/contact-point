"use client";
import { createContext, useContext } from "react";

export type ClientRuntime = {
  simulator: boolean;
  request: (path: string, options?: RequestInit) => Promise<Response>;
  path: (path: string) => string;
  reset?: () => void;
};
const hostedRuntime: ClientRuntime = {
  simulator: false,
  request: (path, options) => fetch(path, options),
  path: (path) => path,
};
export const ClientRuntimeContext = createContext<ClientRuntime>(hostedRuntime);
export const useClientRuntime = () => useContext(ClientRuntimeContext);
