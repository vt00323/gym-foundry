import { getRouteApi } from "@tanstack/react-router";

const authApi = getRouteApi("/_authenticated");

/** Usuário logado, fornecido pelo portão de login para todas as páginas abaixo dele. */
export const useAuthUser = () => authApi.useRouteContext().user;
