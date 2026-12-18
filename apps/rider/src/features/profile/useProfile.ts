import useAuth from "@/src/hooks/useAuth";

const useProfile = () => {
  const auth = useAuth();

  return {
    rider: auth.rider,
  };
};

export default useProfile;
