import { useState } from "react";
import { AlertCircle, Lock, Mail } from "lucide-react";
import { useNavigate } from "react-router";

import { Alert, AlertDescription } from "../components/ui/alert";
import { Button } from "../components/ui/button";
import AuthLayout from "../components/auth/AuthLayout";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { useLogin } from "../stores/authStore";

const Login = () => {
  const login = useLogin();
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });

  const [error, setError] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
    }));

    if (error) {
      setError(null);
    }
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (isSubmitting) {
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      const response = await login({
        email: formData.email,
        password: formData.password,
      });

      if (response.success) {
        navigate("/chat", {
          replace: true,
        });

        return;
      }

      setFormData((current) => ({
        ...current,
        password: "",
      }));

      setError(response.message || "Invalid email or password");
    } catch {
      setFormData((current) => ({
        ...current,
        password: "",
      }));

      setError("Unable to sign in. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Welcome Back"
      footerText="Don't have an account?"
      footerLink="Create one"
      footerTo="/register"
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label
              htmlFor="email"
              className="text-sm font-medium text-foreground"
            >
              Email
            </Label>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-muted-foreground">
                <Mail className="h-4 w-4" />
              </div>

              <Input
                id="email"
                name="email"
                type="email"
                value={formData.email}
                placeholder="Enter your email address"
                autoComplete="email"
                onChange={handleChange}
                required
                className="pl-10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label
              htmlFor="password"
              className="text-sm font-medium text-foreground"
            >
              Password
            </Label>

            <div className="relative">
              <div className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-muted-foreground">
                <Lock className="h-4 w-4" />
              </div>

              <Input
                id="password"
                name="password"
                type="password"
                value={formData.password}
                placeholder="Enter your password"
                autoComplete="current-password"
                onChange={handleChange}
                required
                className="pl-10"
              />
            </div>
          </div>
        </div>

        <div className="pt-2">
          <Button
            type="submit"
            disabled={isSubmitting}
            size="lg" className="w-full"
          >
            Log In
          </Button>
        </div>
      </form>

      {error && (
        <div className="mt-5">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4 text-destructive" />

            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      )}
    </AuthLayout>
  );
};

export default Login;
