import { useEffect, useState } from "react";

export function useCompactLayout() {
  const [compact, setCompact] = useState(
    () => matchMedia("(max-width: 1100px)").matches,
  );
  useEffect(() => {
    const query = matchMedia("(max-width: 1100px)");
    const update = () => setCompact(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return compact;
}
