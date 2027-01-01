import { useNavigate, useSearchParams } from "react-router";

import { AuthLayout } from "@/components/layouts/auth-layout";
import { paths } from "@/config/paths";
import { LoginForm } from "@/features/auth/components/login-form";
import { getSafeRedirect } from "@/utils/safe-redirect";

const LoginRoute = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get("redirectTo");

  return (
    <AuthLayout title="Sign in">
      <LoginForm
        onSuccess={() =>
          navigate(getSafeRedirect(redirectTo, paths.app.dashboard.getHref()), { replace: true })
        }
      />
    </AuthLayout>
  );
};

export default LoginRoute;
