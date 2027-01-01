import { zodResolver } from "@hookform/resolvers/zod";
import { Alert, Button, CircularProgress, Stack } from "@mui/material";
import { useForm } from "react-hook-form";

import { FormTextField } from "@/components/ui/form";
import { loginInputSchema, useLogin, type LoginInput } from "@/lib/auth";
import { applyProblemToForm, toApiError } from "@/lib/problem-details";

type LoginFormProps = {
  onSuccess: () => void;
};

const getLoginErrorMessage = (error: Error | null) => {
  if (!error) {
    return null;
  }
  const apiError = toApiError(error);
  if (apiError.status === 401) {
    return "Incorrect email or password.";
  }
  if (apiError.status === 429) {
    return "Too many attempts. Please wait a moment and try again.";
  }
  if (apiError.status === 400) {
    return null;
  }
  return apiError.message;
};

export const LoginForm = ({ onSuccess }: LoginFormProps) => {
  const { control, handleSubmit, setError } = useForm<LoginInput>({
    resolver: zodResolver(loginInputSchema),
    defaultValues: { email: "", password: "" },
  });
  const login = useLogin({ onSuccess });

  const onSubmit = handleSubmit((values) =>
    login.mutate(values, {
      onError: (error) => applyProblemToForm(error, setError, ["email", "password"]),
    }),
  );

  const errorMessage = getLoginErrorMessage(login.error);

  return (
    <Stack component="form" spacing={2} onSubmit={onSubmit} noValidate>
      {errorMessage && <Alert severity="error">{errorMessage}</Alert>}
      <FormTextField
        control={control}
        name="email"
        label="Email"
        type="email"
        autoComplete="username"
        autoFocus
      />
      <FormTextField
        control={control}
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
      />
      <Button
        type="submit"
        variant="contained"
        size="large"
        disabled={login.isPending}
        startIcon={login.isPending ? <CircularProgress size={18} color="inherit" /> : undefined}
      >
        Sign in
      </Button>
    </Stack>
  );
};
