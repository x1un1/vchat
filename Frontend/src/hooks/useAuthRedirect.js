import { useEffect } from "react";
import { useNavigate } from "react-router";

const useAuthRedirect = (user, initialized) => {
  const navigate = useNavigate();

  useEffect(() => {
    if (initialized && !user) {
      navigate("/login");
    }
  }, [initialized, navigate, user]);
};

export default useAuthRedirect;
