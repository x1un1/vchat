import { Link } from "react-router";

import {
  Card,
  CardHeader,
  CardContent,
  CardFooter,
} from "../ui/card";

const AuthLayout = ({
  title,
  footerText,
  footerLink,
  footerTo,
  children,
}) => (
  <main className="flex min-h-dvh items-center justify-center bg-background p-4">
    <Card className="w-full max-w-md">
      <CardHeader>
        <h1 className="text-center text-2xl font-semibold tracking-tight">
          {title}
        </h1>
      </CardHeader>

      <CardContent>
        {children}
      </CardContent>

      <CardFooter className="justify-center gap-1 text-sm text-muted-foreground">
        <span>{footerText}</span>

        <Link
          to={footerTo}
          className="rounded-sm font-medium text-primary hover:underline focus-visible:outline-2 focus-visible:outline-ring"
        >
          {footerLink}
        </Link>
      </CardFooter>
    </Card>
  </main>
);

export default AuthLayout;
