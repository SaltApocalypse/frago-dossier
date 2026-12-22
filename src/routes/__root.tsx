import { Theme } from "@salta/theme-blue-mars/dist";
import { createRootRoute, Outlet } from "@tanstack/react-router";

export const Route = createRootRoute({
  component: RootComponent,
});

function RootComponent() {
  return (
    <Theme className="dossier-app">
      <Outlet />
    </Theme>
  );
}
