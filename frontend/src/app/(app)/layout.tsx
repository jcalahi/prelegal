import { AuthGuard } from "@/components/auth/AuthGuard";

/** Layout for every page that needs a signed-in user. */
export default function AppLayout({ children }: LayoutProps<"/">) {
  return <AuthGuard>{children}</AuthGuard>;
}
