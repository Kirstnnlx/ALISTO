
import AuthLoadingScreen from "../auth/AuthLoadingScreen";

type AlistoLoadingScreenProps = {
  message?: string;
};

export default function AlistoLoadingScreen({
  message = "Sandali lang, inihahanda na ang lahat...",
}: AlistoLoadingScreenProps) {
  return (
    <AuthLoadingScreen message={message} />
  );
}
